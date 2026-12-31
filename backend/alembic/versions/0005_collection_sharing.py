"""Add controlled read-only sharing fields to research_collections.

Revision ID: 0005_collection_sharing
Revises: 0004_research_collections
Create Date: 2026-12-31 11:18:00
"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0005_collection_sharing"
down_revision: str | None = "0004_research_collections"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    bind = op.get_bind()
    dialect = bind.dialect.name

    if dialect == "sqlite":
        with op.batch_alter_table("research_collections") as batch_op:
            batch_op.add_column(sa.Column("is_shared", sa.Boolean(), server_default=sa.false(), nullable=False))
            batch_op.add_column(sa.Column("share_token", sa.String(length=64), nullable=True))
            batch_op.add_column(sa.Column("share_expires_at", sa.DateTime(timezone=True), nullable=True))
            batch_op.create_index("ix_research_collections_share_token", ["share_token"], unique=True)
    else:
        op.add_column(
            "research_collections",
            sa.Column("is_shared", sa.Boolean(), server_default=sa.false(), nullable=False),
        )
        op.add_column(
            "research_collections",
            sa.Column("share_token", sa.String(length=64), nullable=True),
        )
        op.add_column(
            "research_collections",
            sa.Column("share_expires_at", sa.DateTime(timezone=True), nullable=True),
        )
        op.create_index("ix_research_collections_share_token", "research_collections", ["share_token"], unique=True)


def downgrade() -> None:
    bind = op.get_bind()
    dialect = bind.dialect.name

    if dialect == "sqlite":
        with op.batch_alter_table("research_collections") as batch_op:
            batch_op.drop_index("ix_research_collections_share_token")
            batch_op.drop_column("share_expires_at")
            batch_op.drop_column("share_token")
            batch_op.drop_column("is_shared")
    else:
        op.drop_index("ix_research_collections_share_token", table_name="research_collections")
        op.drop_column("research_collections", "share_expires_at")
        op.drop_column("research_collections", "share_token")
        op.drop_column("research_collections", "is_shared")
