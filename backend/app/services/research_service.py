import httpx
from sqlalchemy import or_, select
from sqlalchemy.orm import Session, selectinload

from app.core.config import get_settings
from app.core.logging import logger
from app.models import EvidenceLink, KnowledgeChunk, Material, Source, TransformationRoute
from app.services.adapters.open_literature import OpenLiteratureAdapter
from app.services.embedding_service import cosine_similarity, embed_text
from app.services.material_service import list_materials
from app.services.safety_service import build_safety_notice, is_hazardous_operational_request


async def _retrieve_chunks(db: Session, query: str, material_slug: str | None = None, top_k: int = 5) -> list[tuple[KnowledgeChunk, float]]:
    """Retrieve top scientific chunks using embedding cosine similarity + keyword boost."""
    query_vec, _ = await embed_text(query)
    terms = [t.lower() for t in query.split() if len(t) >= 3]

    target_mat_id: str | None = None
    if material_slug:
        mat = db.scalar(select(Material).where(or_(Material.slug == material_slug, Material.id == material_slug)))
        if mat:
            target_mat_id = mat.id

    chunks = list(db.scalars(select(KnowledgeChunk)).all())
    scored: list[tuple[KnowledgeChunk, float]] = []
    for ch in chunks:
        sim = cosine_similarity(query_vec, ch.embedding_json or [])
        lower_blob = f"{ch.title} {ch.content}".lower()
        keyword_hits = sum(1 for t in terms if t in lower_blob)
        boost = min(0.45, keyword_hits * 0.08)
        if target_mat_id and ch.entity_id == target_mat_id:
            boost += 0.35
        total_score = sim + boost
        if total_score > 0.12 or (target_mat_id and ch.entity_id == target_mat_id):
            scored.append((ch, total_score))

    scored.sort(key=lambda item: item[1], reverse=True)
    return scored[:top_k]


def _collect_related_materials_and_sources(
    db: Session,
    ranked_chunks: list[tuple[KnowledgeChunk, float]],
    query: str,
    material_slug: str | None,
) -> tuple[list[dict], list[dict], list[str]]:
    material_ids: list[str] = []
    route_ids: list[str] = []
    source_ids: list[str] = []

    if material_slug:
        mat = db.scalar(select(Material).where(or_(Material.slug == material_slug, Material.id == material_slug)))
        if mat:
            material_ids.append(mat.id)

    for ch, _ in ranked_chunks:
        if ch.entity_type == "material" and ch.entity_id not in material_ids:
            material_ids.append(ch.entity_id)
        elif ch.entity_type == "transformation_route" and ch.entity_id not in route_ids:
            route_ids.append(ch.entity_id)
        if ch.source_id and ch.source_id not in source_ids:
            source_ids.append(ch.source_id)

    if route_ids:
        routes = list(db.scalars(select(TransformationRoute).where(TransformationRoute.id.in_(route_ids))).all())
        for r in routes:
            if r.primary_material_id not in material_ids:
                material_ids.append(r.primary_material_id)

    # Pull all evidence links for matched materials/routes
    ev_filters = []
    if material_ids:
        ev_filters.append((EvidenceLink.entity_type == "material") & (EvidenceLink.entity_id.in_(material_ids)))
    if route_ids:
        ev_filters.append((EvidenceLink.entity_type == "transformation_route") & (EvidenceLink.entity_id.in_(route_ids)))

    citations: list[dict] = []
    seen_src: set[str] = set()
    if ev_filters:
        ev_rows = list(
            db.scalars(select(EvidenceLink).options(selectinload(EvidenceLink.source)).where(or_(*ev_filters))).all()
        )
        for ev in ev_rows:
            if ev.source and ev.source.id not in seen_src:
                seen_src.add(ev.source.id)
                citations.append({"source": ev.source, "relevance_note": ev.claim_summary})

    for sid in source_ids:
        if sid not in seen_src:
            src = db.get(Source, sid)
            if src:
                seen_src.add(src.id)
                citations.append({"source": src, "relevance_note": "Primary indexed record citation."})

    # Convert matched material IDs into MaterialSummaryOut dicts
    all_matched_summaries: list[dict] = []
    if material_ids:
        items, _ = list_materials(db, limit=100, offset=0)
        by_id = {m["id"]: m for m in items}
        for mid in material_ids[:5]:
            if mid in by_id:
                all_matched_summaries.append(by_id[mid])
    elif query:
        items, _ = list_materials(db, q=query, limit=4, offset=0)
        all_matched_summaries.extend(items)

    safety_classes = [m["safety_classification"] for m in all_matched_summaries]
    return all_matched_summaries, citations[:8], safety_classes


async def _call_configured_llm(question: str, context_blocks: list[str], operational_blocked: bool) -> str | None:
    settings = get_settings()
    if not settings.is_llm_configured:
        return None

    system_prompt = (
        "You are MATTERX Research Assistant, a strict scientific material transformation assistant. "
        "Answer ONLY using the provided verified context records. "
        "Distinguish clearly between dissolution, degradation, decomposition, separation, recycling, and transformation. "
        "Never fabricate DOIs, URLs, chemical properties, or process yields. "
        "Never provide actionable recipes, temperatures/reagent ratios, or DIY instructions for hazardous chemical dissolution, "
        "burning, acid leaching, or battery disassembly. Clearly note uncertainty and missing data."
    )
    if operational_blocked:
        system_prompt += " The user prompt appears to ask for operational/hazardous steps; refuse operational instructions and explain safety constraints at a high educational level."

    user_content = f"Question: {question}\n\nVerified Context:\n" + "\n---\n".join(context_blocks)
    provider = settings.llm_provider.strip().lower()
    base_url = settings.llm_base_url.rstrip("/")

    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            if provider == "ollama":
                resp = await client.post(
                    f"{base_url}/api/chat",
                    json={
                        "model": settings.llm_model,
                        "stream": False,
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_content},
                        ],
                    },
                )
                resp.raise_for_status()
                return resp.json().get("message", {}).get("content")
            resp = await client.post(
                f"{base_url}/chat/completions",
                headers={"Authorization": f"Bearer {settings.llm_api_key}"},
                json={
                    "model": settings.llm_model,
                    "temperature": 0.1,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_content},
                    ],
                },
            )
            resp.raise_for_status()
            return resp.json()["choices"][0]["message"]["content"]
    except Exception as exc:
        logger.warning("Configured LLM call failed; falling back to deterministic synthesis: %s", exc)
        return None


def _build_deterministic_answer(
    question: str,
    ranked_chunks: list[tuple[KnowledgeChunk, float]],
    matched_materials: list[dict],
    operational_blocked: bool,
) -> tuple[str, str, str, list[str]]:
    """Produce a transparent, honest, non-fabricated deterministic retrieval answer."""
    missing: list[str] = []

    if operational_blocked:
        answer = (
            "MATTERX cannot provide operational laboratory/industrial recipes, solvent or acid formulations, "
            "or instructions for hazardous processes.\n\n"
            "From the verified knowledge base, relevant scientific context indicates:\n"
        )
        if ranked_chunks:
            for ch, _ in ranked_chunks[:2]:
                answer += f"- **{ch.title}**: {ch.content[:380]}...\n"
        else:
            answer += "- No safe operational data exists; consult certified hazardous-waste engineering standards.\n"
        return (
            answer,
            "moderate" if ranked_chunks else "low",
            "Operational parameters are intentionally withheld per MATTERX Safety Policy.",
            ["Permitted facility engineering specifications", "Analytical feedstock assay"],
        )

    if not ranked_chunks and not matched_materials:
        return (
            f"No curated material profiles or documented transformation pathways in MATTERX directly matched '{question}'.\n\n"
            "Please refine your query using a material name (e.g., PET, HDPE, Aluminium, Vulcanized rubber, "
            "Lithium-ion battery), chemical formula, or process category (dissolution, degradation, decomposition, "
            "separation, recycling, transformation).",
            "insufficient",
            "No matching curated records were retrieved from the local database.",
            [
                "Verified material profile for the queried substance",
                "Experimental literature or LCA data covering this query",
            ],
        )

    lines = [
        "Retrieved directly from MATTERX curated scientific records (deterministic retrieval mode — no external LLM active):",
        "",
    ]
    for ch, score in ranked_chunks[:3]:
        lines.append(f"**{ch.title}** (retrieval match {score:.2f})")
        lines.append(ch.content)
        lines.append("")

    if matched_materials:
        top = matched_materials[0]
        if top["composition_completeness"] in ("complex_mixture", "variable_waste_stream", "unknown"):
            missing.append(
                f"Feedstock composition for '{top['name']}' is classified as {top['composition_completeness']}; "
                "contaminants or additives require analytical screening (FTIR/XRF/DSC)."
            )
    missing.append("Site-specific quantitative recovery yields and regional LCA energy boundaries are not interpolated by MATTERX.")

    top_score = ranked_chunks[0][1] if ranked_chunks else 0.25
    confidence = "high" if top_score >= 0.45 else "moderate" if top_score >= 0.22 else "low"
    uncertainty = (
        "Response reflects curated database entries and linked citations without generative synthesis. "
        "Quantitative yields and operating parameters depend on verified feedstock purity."
    )
    return "\n".join(lines).strip(), confidence, uncertainty, missing


async def run_research_query(
    db: Session,
    *,
    question: str,
    material_slug: str | None = None,
    include_external_literature: bool = False,
) -> dict:
    settings = get_settings()
    operational_blocked = is_hazardous_operational_request(question)
    ranked_chunks = await _retrieve_chunks(db, question, material_slug=material_slug, top_k=5)
    matched_materials, citations, safety_classes = _collect_related_materials_and_sources(
        db, ranked_chunks, question, material_slug
    )

    extra_lit_notes: list[str] = []
    if include_external_literature and not operational_blocked:
        lit = await OpenLiteratureAdapter().search(question, limit=2)
        if lit.ok and lit.records:
            for rec in lit.records:
                if rec.get("title"):
                    extra_lit_notes.append(f"{rec.get('title')} ({rec.get('doi') or rec.get('url')})")

    llm_answer = None
    if settings.is_llm_configured and ranked_chunks:
        context_blocks = [f"[{ch.title}]\n{ch.content}" for ch, _ in ranked_chunks[:4]]
        llm_answer = await _call_configured_llm(question, context_blocks, operational_blocked)

    if llm_answer:
        mode = "rag_llm"
        provider_configured = True
        provider_name = f"{settings.llm_provider}:{settings.llm_model}"
        answer = llm_answer
        confidence = "moderate"
        uncertainty = "Generated via configured LLM strictly grounded in retrieved MATTERX scientific chunks; verify critical details against primary citations."
        missing = ["Quantitative site-specific process yields require experimental validation."]
    else:
        mode = "deterministic_retrieval"
        provider_configured = settings.is_llm_configured
        provider_name = settings.llm_provider if settings.is_llm_configured else "none (deterministic retrieval)"
        answer, confidence, uncertainty, missing = _build_deterministic_answer(
            question, ranked_chunks, matched_materials, operational_blocked
        )

    if extra_lit_notes:
        answer += "\n\nOpen literature index matches (external metadata):\n" + "\n".join(f"- {n}" for n in extra_lit_notes)

    unknown_comp = any(
        m["composition_completeness"] in ("unknown", "variable_waste_stream")
        for m in matched_materials
    ) or ("unknown" in question.lower())

    safety_notice = build_safety_notice(
        safety_classifications=safety_classes,
        operational_blocked=operational_blocked,
        unknown_composition=unknown_comp,
    )

    return {
        "mode": mode,
        "provider_configured": provider_configured,
        "provider_name": provider_name,
        "answer": answer,
        "safety_notice": safety_notice,
        "confidence": confidence,
        "uncertainty_summary": uncertainty,
        "missing_information": missing,
        "relevant_materials": matched_materials,
        "supporting_references": citations,
    }
