"""Initial MATTERX normalized scientific schema.

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-12-18 13:55:00
"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "0001_initial_schema"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("full_name", sa.String(length=160), nullable=False),
        sa.Column("password_hash", sa.String(length=255), nullable=False),
        sa.Column("role", sa.String(length=48), nullable=False),
        sa.Column("organization", sa.String(length=160), nullable=True),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_users_email", "users", ["email"], unique=True)

    op.create_table(
        "material_categories",
        sa.Column("slug", sa.String(length=64), primary_key=True),
        sa.Column("name", sa.String(length=120), nullable=False, unique=True),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("icon_name", sa.String(length=64), nullable=False),
        sa.Column("display_order", sa.Integer(), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
    )

    op.create_table(
        "materials",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("slug", sa.String(length=120), nullable=False),
        sa.Column("name", sa.String(length=200), nullable=False),
        sa.Column(
            "category",
            sa.String(length=64),
            sa.ForeignKey("material_categories.slug", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column("chemical_name", sa.String(length=255), nullable=True),
        sa.Column("chemical_formula", sa.String(length=120), nullable=True),
        sa.Column("cas_number", sa.String(length=64), nullable=True),
        sa.Column("pubchem_cid", sa.Integer(), nullable=True),
        sa.Column("iupac_name", sa.String(length=300), nullable=True),
        sa.Column("resin_identification_code", sa.String(length=32), nullable=True),
        sa.Column("composition_completeness", sa.String(length=48), nullable=False),
        sa.Column("contamination_notes", sa.Text(), nullable=True),
        sa.Column("summary", sa.Text(), nullable=False),
        sa.Column("applications", sa.JSON(), nullable=False),
        sa.Column("identification_limitations", sa.Text(), nullable=False),
        sa.Column("breakdown_overview", sa.Text(), nullable=False),
        sa.Column("dissolution_separation_overview", sa.Text(), nullable=False),
        sa.Column("recycling_overview", sa.Text(), nullable=False),
        sa.Column("transformation_overview", sa.Text(), nullable=False),
        sa.Column("safety_classification", sa.String(length=48), nullable=False),
        sa.Column("evidence_quality", sa.String(length=32), nullable=False),
        sa.Column("uncertainty_notes", sa.Text(), nullable=False),
        sa.Column("data_origin", sa.String(length=48), nullable=False),
        sa.Column("is_featured", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_materials_slug", "materials", ["slug"], unique=True)
    op.create_index("ix_materials_name", "materials", ["name"])
    op.create_index("ix_materials_category", "materials", ["category"])
    op.create_index("ix_materials_chemical_name", "materials", ["chemical_name"])
    op.create_index("ix_materials_chemical_formula", "materials", ["chemical_formula"])
    op.create_index("ix_materials_cas_number", "materials", ["cas_number"])
    op.create_index("ix_materials_safety_classification", "materials", ["safety_classification"])
    op.create_index("ix_materials_is_featured", "materials", ["is_featured"])

    op.create_table(
        "material_aliases",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("material_id", sa.String(length=36), sa.ForeignKey("materials.id", ondelete="CASCADE"), nullable=False),
        sa.Column("alias", sa.String(length=200), nullable=False),
        sa.Column("alias_type", sa.String(length=48), nullable=False),
    )
    op.create_index("ix_material_aliases_material_id", "material_aliases", ["material_id"])
    op.create_index("ix_material_aliases_alias", "material_aliases", ["alias"])

    op.create_table(
        "material_compositions",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("material_id", sa.String(length=36), sa.ForeignKey("materials.id", ondelete="CASCADE"), nullable=False),
        sa.Column("component_name", sa.String(length=200), nullable=False),
        sa.Column("chemical_formula", sa.String(length=120), nullable=True),
        sa.Column("component_role", sa.String(length=64), nullable=False),
        sa.Column("percentage_min", sa.Float(), nullable=True),
        sa.Column("percentage_max", sa.Float(), nullable=True),
        sa.Column("unit", sa.String(length=32), nullable=False),
        sa.Column("is_known", sa.Boolean(), nullable=False),
        sa.Column("uncertainty_note", sa.Text(), nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
    )
    op.create_index("ix_material_compositions_material_id", "material_compositions", ["material_id"])

    op.create_table(
        "material_properties",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("material_id", sa.String(length=36), sa.ForeignKey("materials.id", ondelete="CASCADE"), nullable=False),
        sa.Column("property_group", sa.String(length=48), nullable=False),
        sa.Column("property_name", sa.String(length=160), nullable=False),
        sa.Column("value_numeric", sa.Float(), nullable=True),
        sa.Column("value_min", sa.Float(), nullable=True),
        sa.Column("value_max", sa.Float(), nullable=True),
        sa.Column("value_text", sa.Text(), nullable=True),
        sa.Column("unit", sa.String(length=64), nullable=True),
        sa.Column("test_condition", sa.String(length=160), nullable=True),
        sa.Column("uncertainty", sa.String(length=160), nullable=True),
        sa.Column("confidence_level", sa.String(length=32), nullable=False),
        sa.Column("data_origin", sa.String(length=48), nullable=False),
    )
    op.create_index("ix_material_properties_material_id", "material_properties", ["material_id"])
    op.create_index("ix_material_properties_property_group", "material_properties", ["property_group"])

    op.create_table(
        "processes",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("slug", sa.String(length=120), nullable=False),
        sa.Column("name", sa.String(length=200), nullable=False),
        sa.Column("process_category", sa.String(length=32), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("maturity_level", sa.String(length=32), nullable=False),
        sa.Column("safety_classification", sa.String(length=48), nullable=False),
        sa.Column("requires_controlled_facility", sa.Boolean(), nullable=False),
        sa.Column("limitations", sa.Text(), nullable=False),
    )
    op.create_index("ix_processes_slug", "processes", ["slug"], unique=True)
    op.create_index("ix_processes_process_category", "processes", ["process_category"])

    op.create_table(
        "transformation_routes",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("slug", sa.String(length=140), nullable=False),
        sa.Column("title", sa.String(length=240), nullable=False),
        sa.Column("primary_material_id", sa.String(length=36), sa.ForeignKey("materials.id", ondelete="CASCADE"), nullable=False),
        sa.Column("process_id", sa.String(length=36), sa.ForeignKey("processes.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("process_category", sa.String(length=32), nullable=False),
        sa.Column("summary", sa.Text(), nullable=False),
        sa.Column("mechanism_overview", sa.Text(), nullable=False),
        sa.Column("maturity_level", sa.String(length=32), nullable=False),
        sa.Column("scale_suitability", sa.String(length=64), nullable=False),
        sa.Column("safety_classification", sa.String(length=48), nullable=False),
        sa.Column("evidence_basis", sa.String(length=48), nullable=False),
        sa.Column("evidence_quality", sa.String(length=32), nullable=False),
        sa.Column("uncertainty_notes", sa.Text(), nullable=False),
        sa.Column("geographic_applicability", sa.String(length=240), nullable=False),
        sa.Column("regulatory_notes", sa.Text(), nullable=False),
        sa.Column("limitations", sa.Text(), nullable=False),
        sa.Column("energy_considerations", sa.Text(), nullable=False),
        sa.Column("graph_metadata", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_transformation_routes_slug", "transformation_routes", ["slug"], unique=True)
    op.create_index("ix_transformation_routes_primary_material_id", "transformation_routes", ["primary_material_id"])
    op.create_index("ix_transformation_routes_process_id", "transformation_routes", ["process_id"])
    op.create_index("ix_transformation_routes_process_category", "transformation_routes", ["process_category"])
    op.create_index("ix_transformation_routes_maturity_level", "transformation_routes", ["maturity_level"])
    op.create_index("ix_transformation_routes_safety_classification", "transformation_routes", ["safety_classification"])
    op.create_index("ix_transformation_routes_evidence_basis", "transformation_routes", ["evidence_basis"])

    op.create_table(
        "route_inputs",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("route_id", sa.String(length=36), sa.ForeignKey("transformation_routes.id", ondelete="CASCADE"), nullable=False),
        sa.Column("material_id", sa.String(length=36), sa.ForeignKey("materials.id", ondelete="SET NULL"), nullable=True),
        sa.Column("input_name", sa.String(length=200), nullable=False),
        sa.Column("role", sa.String(length=64), nullable=False),
        sa.Column("purity_requirement", sa.Text(), nullable=False),
        sa.Column("contamination_tolerance", sa.Text(), nullable=False),
        sa.Column("notes", sa.Text(), nullable=True),
    )
    op.create_index("ix_route_inputs_route_id", "route_inputs", ["route_id"])

    op.create_table(
        "route_outputs",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("route_id", sa.String(length=36), sa.ForeignKey("transformation_routes.id", ondelete="CASCADE"), nullable=False),
        sa.Column("output_material_id", sa.String(length=36), sa.ForeignKey("materials.id", ondelete="SET NULL"), nullable=True),
        sa.Column("output_name", sa.String(length=200), nullable=False),
        sa.Column("output_type", sa.String(length=64), nullable=False),
        sa.Column("expected_applications", sa.JSON(), nullable=False),
        sa.Column("yield_status", sa.Text(), nullable=False),
        sa.Column("quality_grade", sa.String(length=160), nullable=False),
        sa.Column("notes", sa.Text(), nullable=True),
    )
    op.create_index("ix_route_outputs_route_id", "route_outputs", ["route_id"])

    op.create_table(
        "products",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("slug", sa.String(length=120), nullable=False),
        sa.Column("name", sa.String(length=200), nullable=False),
        sa.Column("product_sector", sa.String(length=64), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("typical_applications", sa.JSON(), nullable=False),
    )
    op.create_index("ix_products_slug", "products", ["slug"], unique=True)
    op.create_index("ix_products_product_sector", "products", ["product_sector"])

    op.create_table(
        "route_products",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("route_id", sa.String(length=36), sa.ForeignKey("transformation_routes.id", ondelete="CASCADE"), nullable=False),
        sa.Column("product_id", sa.String(length=36), sa.ForeignKey("products.id", ondelete="CASCADE"), nullable=False),
        sa.Column("substitution_potential", sa.String(length=64), nullable=False),
        sa.Column("notes", sa.Text(), nullable=True),
    )
    op.create_index("ix_route_products_route_id", "route_products", ["route_id"])
    op.create_index("ix_route_products_product_id", "route_products", ["product_id"])

    op.create_table(
        "hazards",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("material_id", sa.String(length=36), sa.ForeignKey("materials.id", ondelete="CASCADE"), nullable=True),
        sa.Column("route_id", sa.String(length=36), sa.ForeignKey("transformation_routes.id", ondelete="CASCADE"), nullable=True),
        sa.Column("hazard_category", sa.String(length=64), nullable=False),
        sa.Column("severity", sa.String(length=32), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("regulatory_flag", sa.String(length=160), nullable=True),
    )
    op.create_index("ix_hazards_material_id", "hazards", ["material_id"])
    op.create_index("ix_hazards_route_id", "hazards", ["route_id"])

    op.create_table(
        "safety_controls",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("material_id", sa.String(length=36), sa.ForeignKey("materials.id", ondelete="CASCADE"), nullable=True),
        sa.Column("route_id", sa.String(length=36), sa.ForeignKey("transformation_routes.id", ondelete="CASCADE"), nullable=True),
        sa.Column("control_level", sa.String(length=64), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("applicable_jurisdiction", sa.String(length=120), nullable=True),
    )
    op.create_index("ix_safety_controls_material_id", "safety_controls", ["material_id"])
    op.create_index("ix_safety_controls_route_id", "safety_controls", ["route_id"])

    op.create_table(
        "environmental_metrics",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("material_id", sa.String(length=36), sa.ForeignKey("materials.id", ondelete="CASCADE"), nullable=True),
        sa.Column("route_id", sa.String(length=36), sa.ForeignKey("transformation_routes.id", ondelete="CASCADE"), nullable=True),
        sa.Column("metric_name", sa.String(length=160), nullable=False),
        sa.Column("scope", sa.String(length=160), nullable=False),
        sa.Column("value_numeric", sa.Float(), nullable=True),
        sa.Column("unit", sa.String(length=64), nullable=True),
        sa.Column("qualitative_assessment", sa.Text(), nullable=False),
        sa.Column("uncertainty_note", sa.Text(), nullable=False),
        sa.Column("is_verified_quantitative", sa.Boolean(), nullable=False),
        sa.Column("geographic_scope", sa.String(length=120), nullable=True),
    )
    op.create_index("ix_environmental_metrics_material_id", "environmental_metrics", ["material_id"])
    op.create_index("ix_environmental_metrics_route_id", "environmental_metrics", ["route_id"])

    op.create_table(
        "sources",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("title", sa.String(length=360), nullable=False),
        sa.Column("authors_or_org", sa.String(length=240), nullable=False),
        sa.Column("source_type", sa.String(length=64), nullable=False),
        sa.Column("publisher", sa.String(length=180), nullable=False),
        sa.Column("publication_date", sa.String(length=32), nullable=False),
        sa.Column("access_date", sa.String(length=32), nullable=False),
        sa.Column("doi", sa.String(length=160), nullable=True),
        sa.Column("url", sa.String(length=500), nullable=True),
        sa.Column("license_terms", sa.String(length=240), nullable=False),
        sa.Column("external_system", sa.String(length=48), nullable=False),
        sa.Column("external_id", sa.String(length=120), nullable=True),
        sa.Column("citation_text", sa.Text(), nullable=False),
    )
    op.create_index("ix_sources_source_type", "sources", ["source_type"])
    op.create_index("ix_sources_doi", "sources", ["doi"])
    op.create_index("ix_sources_external_system", "sources", ["external_system"])

    op.create_table(
        "evidence_links",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("source_id", sa.String(length=36), sa.ForeignKey("sources.id", ondelete="CASCADE"), nullable=False),
        sa.Column("entity_type", sa.String(length=48), nullable=False),
        sa.Column("entity_id", sa.String(length=36), nullable=False),
        sa.Column("claim_summary", sa.Text(), nullable=False),
        sa.Column("evidence_strength", sa.String(length=64), nullable=False),
        sa.Column("confidence", sa.String(length=32), nullable=False),
        sa.Column("notes", sa.Text(), nullable=True),
    )
    op.create_index("ix_evidence_links_source_id", "evidence_links", ["source_id"])
    op.create_index("ix_evidence_links_entity_type", "evidence_links", ["entity_type"])
    op.create_index("ix_evidence_links_entity_id", "evidence_links", ["entity_id"])

    op.create_table(
        "knowledge_chunks",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("entity_type", sa.String(length=48), nullable=False),
        sa.Column("entity_id", sa.String(length=36), nullable=False),
        sa.Column("source_id", sa.String(length=36), sa.ForeignKey("sources.id", ondelete="SET NULL"), nullable=True),
        sa.Column("title", sa.String(length=240), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("embedding_json", sa.JSON(), nullable=False),
        sa.Column("embedding_model", sa.String(length=80), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_knowledge_chunks_entity_type", "knowledge_chunks", ["entity_type"])
    op.create_index("ix_knowledge_chunks_entity_id", "knowledge_chunks", ["entity_id"])

    op.create_table(
        "saved_materials",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("user_id", sa.String(length=36), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("material_id", sa.String(length=36), sa.ForeignKey("materials.id", ondelete="CASCADE"), nullable=False),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("user_id", "material_id", name="uq_saved_material_user_material"),
    )
    op.create_index("ix_saved_materials_user_id", "saved_materials", ["user_id"])
    op.create_index("ix_saved_materials_material_id", "saved_materials", ["material_id"])

    op.create_table(
        "saved_routes",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("user_id", sa.String(length=36), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("route_id", sa.String(length=36), sa.ForeignKey("transformation_routes.id", ondelete="CASCADE"), nullable=False),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("user_id", "route_id", name="uq_saved_route_user_route"),
    )
    op.create_index("ix_saved_routes_user_id", "saved_routes", ["user_id"])
    op.create_index("ix_saved_routes_route_id", "saved_routes", ["route_id"])

    op.create_table(
        "search_history",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("user_id", sa.String(length=36), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("query_text", sa.String(length=240), nullable=False),
        sa.Column("category_filter", sa.String(length=64), nullable=True),
        sa.Column("results_count", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_search_history_user_id", "search_history", ["user_id"])

    op.create_table(
        "recent_views",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("user_id", sa.String(length=36), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("material_id", sa.String(length=36), sa.ForeignKey("materials.id", ondelete="CASCADE"), nullable=False),
        sa.Column("viewed_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_recent_views_user_id", "recent_views", ["user_id"])
    op.create_index("ix_recent_views_material_id", "recent_views", ["material_id"])


def downgrade() -> None:
    op.drop_table("recent_views")
    op.drop_table("search_history")
    op.drop_table("saved_routes")
    op.drop_table("saved_materials")
    op.drop_table("knowledge_chunks")
    op.drop_table("evidence_links")
    op.drop_table("sources")
    op.drop_table("environmental_metrics")
    op.drop_table("safety_controls")
    op.drop_table("hazards")
    op.drop_table("route_products")
    op.drop_table("products")
    op.drop_table("route_outputs")
    op.drop_table("route_inputs")
    op.drop_table("transformation_routes")
    op.drop_table("processes")
    op.drop_table("material_properties")
    op.drop_table("material_compositions")
    op.drop_table("material_aliases")
    op.drop_table("materials")
    op.drop_table("material_categories")
    op.drop_table("users")
