from sqlalchemy import select

from app.models import (
    EvidenceLink,
    Material,
    MaterialCategory,
    Process,
    Source,
    TransformationRoute,
)


def test_seeded_categories_and_materials_count(db_session):
    categories = db_session.scalars(select(MaterialCategory)).all()
    materials = db_session.scalars(select(Material)).all()
    assert len(categories) == 11
    assert len(materials) >= 30


def test_distinction_across_all_six_process_categories(db_session):
    processes = db_session.scalars(select(Process)).all()
    cats = {p.process_category for p in processes}
    expected = {"dissolution", "degradation", "decomposition", "separation", "recycling", "transformation"}
    assert expected.issubset(cats)


def test_material_uncertainty_and_multiple_sources_preserved(db_session):
    pet = db_session.scalar(select(Material).where(Material.slug == "pet"))
    assert pet is not None
    assert pet.uncertainty_notes
    assert len(pet.properties) >= 3
    for prop in pet.properties:
        assert prop.confidence_level in {"high", "moderate", "low", "estimated"}

    links = db_session.scalars(
        select(EvidenceLink).where(EvidenceLink.entity_type == "material", EvidenceLink.entity_id == pet.id)
    ).all()
    assert len(links) >= 2


def test_routes_track_illustrative_vs_documented_and_safety(db_session):
    illustrative = db_session.scalar(select(TransformationRoute).where(TransformationRoute.slug == "cfrp-mild-solvolysis-illustrative"))
    assert illustrative is not None
    assert illustrative.evidence_basis == "illustrative_pathway"

    pvc_hazard = db_session.scalar(select(TransformationRoute).where(TransformationRoute.slug == "pvc-thermal-dehydrochlorination-hazard"))
    assert pvc_hazard is not None
    assert pvc_hazard.safety_classification == "hazardous_restricted"

    sources = db_session.scalars(select(Source)).all()
    assert len(sources) >= 10
