"""Idempotent database seed loader for MATTERX."""

import asyncio

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import SessionLocal
from app.core.logging import logger
from app.core.security import hash_password
from app.db.seed_data import CATEGORIES_SEED, PROCESSES_SEED, PRODUCTS_SEED, SOURCES_SEED
from app.db.seed_materials import MATERIALS_SEED
from app.db.seed_routes import ROUTES_SEED
from app.models import (
    EnvironmentalMetric,
    EvidenceLink,
    Hazard,
    KnowledgeChunk,
    Material,
    MaterialAlias,
    MaterialCategory,
    MaterialComposition,
    MaterialProperty,
    Process,
    Product,
    RouteInput,
    RouteOutput,
    RouteProduct,
    SafetyControl,
    Source,
    TransformationRoute,
    User,
)
from app.services.embedding_service import VECTOR_DIM, embed_text, fit_vector_dim


async def _seed_knowledge_chunk(
    db: Session,
    entity_type: str,
    entity_id: str,
    title: str,
    content: str,
    source_id: str | None = None,
) -> None:
    vec, model_name = await embed_text(f"{title}\n{content}")
    fitted = fit_vector_dim(vec, VECTOR_DIM)
    chunk = KnowledgeChunk(
        entity_type=entity_type,
        entity_id=entity_id,
        source_id=source_id,
        title=title,
        content=content,
        embedding_json=fitted,
        embedding=fitted,
        embedding_model=model_name,
    )
    db.add(chunk)


async def backfill_knowledge_chunk_vectors(db: Session) -> int:
    """Ensure every KnowledgeChunk populates fixed-dim vector storage without losing existing data."""
    updated = 0
    chunks = list(db.scalars(select(KnowledgeChunk)).all())
    for chunk in chunks:
        if chunk.embedding is None or len(chunk.embedding) != VECTOR_DIM:
            if chunk.embedding_json and len(chunk.embedding_json) > 0:
                chunk.embedding = fit_vector_dim([float(x) for x in chunk.embedding_json], VECTOR_DIM)
            else:
                vec, model_name = await embed_text(f"{chunk.title}\n{chunk.content}")
                fitted = fit_vector_dim(vec, VECTOR_DIM)
                chunk.embedding_json = fitted
                chunk.embedding = fitted
                chunk.embedding_model = model_name
            updated += 1
    if updated > 0:
        db.commit()
    return updated


async def seed_database(db: Session, *, enable_demo_account: bool | None = None) -> dict[str, int]:
    """Idempotently seed/sync categories, sources, processes, products, materials, routes, and vectors."""
    settings = get_settings()
    seed_demo = settings.is_demo_account_enabled if enable_demo_account is None else enable_demo_account

    # 1. Optional Demo researcher account (disabled by default in production)
    if seed_demo:
        demo_email = settings.demo_account_email.lower().strip()
        demo_user = db.scalar(select(User).where(User.email == demo_email))
        if not demo_user:
            demo_user = User(
                email=demo_email,
                full_name="Dr. Elena Vance (Demo Researcher)",
                password_hash=hash_password(settings.demo_account_password),
                role="researcher",
                organization="MATTERX Materials Lab",
                email_verified=True,
            )
            db.add(demo_user)
            db.flush()

    # 2. Categories
    for cat in CATEGORIES_SEED:
        if not db.get(MaterialCategory, cat["slug"]):
            db.add(MaterialCategory(**cat))
    db.flush()

    # 3. Sources
    source_map: dict[str, Source] = {}
    for src_data in SOURCES_SEED:
        key = src_data["key"]
        payload = {k: v for k, v in src_data.items() if k != "key"}
        existing_src = db.scalar(select(Source).where(Source.title == payload["title"]))
        if existing_src:
            source_map[key] = existing_src
        else:
            src = Source(**payload)
            db.add(src)
            db.flush()
            source_map[key] = src

    # 4. Processes
    process_map: dict[str, Process] = {}
    for proc_data in PROCESSES_SEED:
        existing_proc = db.scalar(select(Process).where(Process.slug == proc_data["slug"]))
        if existing_proc:
            process_map[proc_data["slug"]] = existing_proc
        else:
            proc = Process(**proc_data)
            db.add(proc)
            db.flush()
            process_map[proc_data["slug"]] = proc

    # 5. Products
    product_map: dict[str, Product] = {}
    for prod_data in PRODUCTS_SEED:
        existing_prod = db.scalar(select(Product).where(Product.slug == prod_data["slug"]))
        if existing_prod:
            product_map[prod_data["slug"]] = existing_prod
        else:
            prod = Product(**prod_data)
            db.add(prod)
            db.flush()
            product_map[prod_data["slug"]] = prod

    # 6. Materials (idempotent create or incremental metric/evidence sync)
    material_map: dict[str, Material] = {}
    for m in MATERIALS_SEED:
        existing_mat = db.scalar(select(Material).where(Material.slug == m["slug"]))
        if existing_mat:
            material_map[m["slug"]] = existing_mat
            existing_metric_names = {
                em.metric_name
                for em in db.scalars(
                    select(EnvironmentalMetric).where(EnvironmentalMetric.material_id == existing_mat.id)
                ).all()
            }
            for env in m["environmental_metrics"]:
                if env["metric_name"] not in existing_metric_names:
                    db.add(EnvironmentalMetric(material_id=existing_mat.id, **env))

            existing_src_ids = {
                ev.source_id
                for ev in db.scalars(
                    select(EvidenceLink).where(
                        EvidenceLink.entity_type == "material",
                        EvidenceLink.entity_id == existing_mat.id,
                    )
                ).all()
            }
            for skey in m["source_keys"]:
                src = source_map.get(skey)
                if src and src.id not in existing_src_ids:
                    db.add(
                        EvidenceLink(
                            source_id=src.id,
                            entity_type="material",
                            entity_id=existing_mat.id,
                            claim_summary=f"Scientific identity, properties, and end-of-life considerations for {existing_mat.name}.",
                            evidence_strength="authoritative_database" if src.source_type in ("chemical_database", "government_agency", "standards_body") else "systematic_review",
                            confidence=existing_mat.evidence_quality if existing_mat.evidence_quality in ("high", "moderate", "low") else "moderate",
                        )
                    )
            continue

        mat = Material(
            slug=m["slug"],
            name=m["name"],
            category=m["category"],
            chemical_name=m["chemical_name"],
            chemical_formula=m["chemical_formula"],
            cas_number=m["cas_number"],
            pubchem_cid=m["pubchem_cid"],
            iupac_name=m["iupac_name"],
            resin_identification_code=m["resin_identification_code"],
            composition_completeness=m["composition_completeness"],
            contamination_notes=m["contamination_notes"],
            summary=m["summary"],
            applications=m["applications"],
            identification_limitations=m["identification_limitations"],
            breakdown_overview=m["breakdown_overview"],
            dissolution_separation_overview=m["dissolution_separation_overview"],
            recycling_overview=m["recycling_overview"],
            transformation_overview=m["transformation_overview"],
            safety_classification=m["safety_classification"],
            evidence_quality=m["evidence_quality"],
            uncertainty_notes=m["uncertainty_notes"],
            data_origin="curated",
            is_featured=m["is_featured"],
        )
        db.add(mat)
        db.flush()
        material_map[m["slug"]] = mat

        for alias_val, alias_type in m["aliases"]:
            db.add(MaterialAlias(material_id=mat.id, alias=alias_val, alias_type=alias_type))

        for comp in m["compositions"]:
            db.add(MaterialComposition(material_id=mat.id, **comp))

        for prop in m["properties"]:
            db.add(MaterialProperty(material_id=mat.id, **prop))

        for haz in m["hazards"]:
            db.add(Hazard(material_id=mat.id, **haz))

        for ctrl in m["safety_controls"]:
            db.add(SafetyControl(material_id=mat.id, **ctrl))

        for env in m["environmental_metrics"]:
            db.add(EnvironmentalMetric(material_id=mat.id, **env))

        primary_src_id: str | None = None
        for skey in m["source_keys"]:
            src = source_map.get(skey)
            if src:
                if primary_src_id is None:
                    primary_src_id = src.id
                db.add(
                    EvidenceLink(
                        source_id=src.id,
                        entity_type="material",
                        entity_id=mat.id,
                        claim_summary=f"Scientific identity, properties, and end-of-life considerations for {mat.name}.",
                        evidence_strength="authoritative_database" if src.source_type in ("chemical_database", "government_agency", "standards_body") else "systematic_review",
                        confidence=mat.evidence_quality if mat.evidence_quality in ("high", "moderate", "low") else "moderate",
                    )
                )

        chunk_text = (
            f"Material: {mat.name} ({mat.chemical_formula or 'formula variable'}). Category: {mat.category}. "
            f"Summary: {mat.summary} "
            f"Breakdown/Degradation: {mat.breakdown_overview} "
            f"Dissolution/Separation: {mat.dissolution_separation_overview} "
            f"Recycling: {mat.recycling_overview} "
            f"Transformation: {mat.transformation_overview} "
            f"Limitations & Uncertainty: {mat.identification_limitations} {mat.uncertainty_notes}"
        )
        await _seed_knowledge_chunk(
            db,
            entity_type="material",
            entity_id=mat.id,
            title=mat.name,
            content=chunk_text,
            source_id=primary_src_id,
        )

    # 7. Transformation Routes
    for r in ROUTES_SEED:
        existing_route = db.scalar(select(TransformationRoute).where(TransformationRoute.slug == r["slug"]))
        if existing_route:
            continue

        primary_mat = material_map[r["material_slug"]]
        process = process_map[r["process_slug"]]
        route = TransformationRoute(
            slug=r["slug"],
            title=r["title"],
            primary_material_id=primary_mat.id,
            process_id=process.id,
            process_category=r["process_category"],
            summary=r["summary"],
            mechanism_overview=r["mechanism_overview"],
            maturity_level=r["maturity_level"],
            scale_suitability=r["scale_suitability"],
            safety_classification=r["safety_classification"],
            evidence_basis=r["evidence_basis"],
            evidence_quality=r["evidence_quality"],
            uncertainty_notes=r["uncertainty_notes"],
            geographic_applicability=r["geographic_applicability"],
            regulatory_notes=r["regulatory_notes"],
            limitations=r["limitations"],
            energy_considerations=r["energy_considerations"],
            graph_metadata=r["graph_metadata"],
        )
        db.add(route)
        db.flush()

        for inp in r["inputs"]:
            mat_ref = material_map.get(inp.get("material_slug", "")) if inp.get("material_slug") else None
            db.add(
                RouteInput(
                    route_id=route.id,
                    material_id=mat_ref.id if mat_ref else None,
                    input_name=inp["input_name"],
                    role=inp["role"],
                    purity_requirement=inp["purity_requirement"],
                    contamination_tolerance=inp["contamination_tolerance"],
                )
            )

        for outp in r["outputs"]:
            out_mat_ref = material_map.get(outp.get("output_material_slug", "")) if outp.get("output_material_slug") else None
            db.add(
                RouteOutput(
                    route_id=route.id,
                    output_material_id=out_mat_ref.id if out_mat_ref else None,
                    output_name=outp["output_name"],
                    output_type=outp["output_type"],
                    expected_applications=outp["expected_applications"],
                    yield_status=outp["yield_status"],
                    quality_grade=outp["quality_grade"],
                )
            )

        for prod_slug, sub_pot in r["product_slugs"]:
            prod = product_map.get(prod_slug)
            if prod:
                db.add(RouteProduct(route_id=route.id, product_id=prod.id, substitution_potential=sub_pot))

        for haz in r["hazards"]:
            db.add(Hazard(route_id=route.id, **haz))

        for ctrl in r["safety_controls"]:
            db.add(SafetyControl(route_id=route.id, **ctrl))

        for env in r["env_metrics"]:
            db.add(EnvironmentalMetric(route_id=route.id, **env))

        primary_src_id = None
        for skey in r["source_keys"]:
            src = source_map.get(skey)
            if src:
                if primary_src_id is None:
                    primary_src_id = src.id
                db.add(
                    EvidenceLink(
                        source_id=src.id,
                        entity_type="transformation_route",
                        entity_id=route.id,
                        claim_summary=f"Pathway classification ({route.process_category}, {route.evidence_basis}) for {route.title}.",
                        evidence_strength="primary_experimental" if route.evidence_basis == "experimentally_documented" else "illustrative_reference",
                        confidence=route.evidence_quality if route.evidence_quality in ("high", "moderate", "low") else "moderate",
                    )
                )

        route_chunk = (
            f"Transformation Route: {route.title}. Primary Material: {primary_mat.name}. "
            f"Process Category: {route.process_category}. Maturity: {route.maturity_level}. "
            f"Safety: {route.safety_classification}. Evidence Basis: {route.evidence_basis}. "
            f"Summary: {route.summary} Mechanism: {route.mechanism_overview} "
            f"Limitations: {route.limitations} Regulatory: {route.regulatory_notes}"
        )
        await _seed_knowledge_chunk(
            db,
            entity_type="transformation_route",
            entity_id=route.id,
            title=route.title,
            content=route_chunk,
            source_id=primary_src_id,
        )

    db.commit()
    await backfill_knowledge_chunk_vectors(db)
    mats_n = db.query(Material).count()
    routes_n = db.query(TransformationRoute).count()
    sources_n = db.query(Source).count()
    logger.info("Seeded MATTERX successfully: %d materials, %d routes, %d sources.", mats_n, routes_n, sources_n)
    return {"materials": mats_n, "routes": routes_n, "sources": sources_n}


def main() -> None:
    db = SessionLocal()
    try:
        asyncio.run(seed_database(db))
    finally:
        db.close()


if __name__ == "__main__":
    main()
