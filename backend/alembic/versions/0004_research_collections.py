"""Add persistent user-owned research_collections table.

Revision ID: 0004_research_collections
Revises: 0003_google_oauth
Create Date: 2026-12-31 11:07:00
"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0004_research_collections"
down_revision: str | None = "0003_google_oauth"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "research_collections",
        sa.Column("id", sa.String(length=36), primary_key=True, nullable=False),
        sa.Column(
            "user_id",
            sa.String(length=36),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("material_slugs_json", sa.Text(), server_default="[]", nullable=False),
        sa.Column("route_slugs_json", sa.Text(), server_default="[]", nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_research_collections_user_id", "research_collections", ["user_id"])


def downgrade() -> None:
    op.drop_index("ix_research_collections_user_id", table_name="research_collections")
    op.drop_table("research_collections")
