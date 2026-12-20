import sqlalchemy as sa
from sqlalchemy import select

import app.models  # noqa: F401 - register all ORM models on Base.metadata
from app.core.database import Base
from app.db.seed_data import CATEGORIES_SEED, PROCESSES_SEED, PRODUCTS_SEED, SOURCES_SEED
from app.db.seed_materials import MATERIALS_SEED
from app.db.seed_routes import ROUTES_SEED
from app.models import (
    EvidenceLink,
    Material,
    MaterialCategory,
    Process,
    Source,
    TransformationRoute,
)


def _assert_rows_fit_varchar_limits(table_name: str, rows: list[dict]) -> None:
    cols = Base.metadata.tables[table_name].columns
    for idx, row in enumerate(rows):
        for field, val in row.items():
            if field in cols and isinstance(val, str) and isinstance(cols[field].type, sa.String):
                max_len = cols[field].type.length
                if max_len is not None:
                    assert len(val) <= max_len, (
                        f"{table_name}[{idx}].{field} exceeds VARCHAR({max_len}): "
                        f"got {len(val)} chars ({val!r})"
                    )


def test_seeded_string_values_fit_orm_varchar_limits():
    """Ensure all seed values fit declared PostgreSQL VARCHAR(N) bounds without needing a DB."""
    _assert_rows_fit_varchar_limits("material_categories", CATEGORIES_SEED)
    _assert_rows_fit_varchar_limits("sources", [{k: v for k, v in s.items() if k != "key"} for s in SOURCES_SEED])
    _assert_rows_fit_varchar_limits("processes", PROCESSES_SEED)
    _assert_rows_fit_varchar_limits("products", PRODUCTS_SEED)
    _assert_rows_fit_varchar_limits("materials", MATERIALS_SEED)
    _assert_rows_fit_varchar_limits("transformation_routes", ROUTES_SEED)

    for mat in MATERIALS_SEED:
        _assert_rows_fit_varchar_limits(
            "material_aliases",
            [{"alias": alias, "alias_type": alias_type} for alias, alias_type in mat["aliases"]],
        )
        _assert_rows_fit_varchar_limits("material_compositions", mat["compositions"])
        _assert_rows_fit_varchar_limits("material_properties", mat["properties"])
        _assert_rows_fit_varchar_limits("hazards", mat["hazards"])
        _assert_rows_fit_varchar_limits("safety_controls", mat["safety_controls"])
        _assert_rows_fit_varchar_limits("environmental_metrics", mat["environmental_metrics"])

    for route in ROUTES_SEED:
        _assert_rows_fit_varchar_limits("route_inputs", route["inputs"])
        _assert_rows_fit_varchar_limits("route_outputs", route["outputs"])
        _assert_rows_fit_varchar_limits(
            "route_products",
            [{"substitution_potential": sub_pot} for _, sub_pot in route["product_slugs"]],
        )
        _assert_rows_fit_varchar_limits("hazards", route["hazards"])
        _assert_rows_fit_varchar_limits("safety_controls", route["safety_controls"])
        _assert_rows_fit_varchar_limits("environmental_metrics", route["env_metrics"])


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
