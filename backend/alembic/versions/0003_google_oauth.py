"""Add nullable password_hash and unique google_sub for Google Sign-In.

Revision ID: 0003_google_oauth
Revises: 0002_pgvector_and_auth_sessions
Create Date: 2026-12-30 01:46:00
"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0003_google_oauth"
down_revision: str | None = "0002_pgvector_and_auth_sessions"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    bind = op.get_bind()
    dialect = bind.dialect.name

    if dialect == "sqlite":
        with op.batch_alter_table("users") as batch_op:
            batch_op.alter_column(
                "password_hash",
                existing_type=sa.String(length=255),
                nullable=True,
            )
            batch_op.add_column(sa.Column("google_sub", sa.String(length=128), nullable=True))
            batch_op.create_index("ix_users_google_sub", ["google_sub"], unique=True)
    else:
        op.alter_column(
            "users",
            "password_hash",
            existing_type=sa.String(length=255),
            nullable=True,
        )
        op.add_column("users", sa.Column("google_sub", sa.String(length=128), nullable=True))
        op.create_index("ix_users_google_sub", "users", ["google_sub"], unique=True)


def downgrade() -> None:
    bind = op.get_bind()
    dialect = bind.dialect.name

    if dialect == "sqlite":
        with op.batch_alter_table("users") as batch_op:
            batch_op.drop_index("ix_users_google_sub")
            batch_op.drop_column("google_sub")
            batch_op.alter_column(
                "password_hash",
                existing_type=sa.String(length=255),
                nullable=False,
            )
    else:
        op.drop_index("ix_users_google_sub", table_name="users")
        op.drop_column("users", "google_sub")
        op.alter_column(
            "users",
            "password_hash",
            existing_type=sa.String(length=255),
            nullable=False,
        )
