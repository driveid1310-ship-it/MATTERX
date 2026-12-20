import asyncio
from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, sessionmaker

from app.core.database import Base, get_db
from app.core.rate_limit import rate_limiter
from app.db.seed_loader import seed_database
from app.main import create_app


@pytest.fixture(autouse=True)
def _reset_rate_limiter():
    rate_limiter.reset()
    yield
    rate_limiter.reset()


@pytest.fixture(scope="session")
def test_engine(tmp_path_factory):
    db_file = tmp_path_factory.mktemp("matterx_test") / "test_matterx.db"
    engine = create_engine(
        f"sqlite+pysqlite:///{db_file.as_posix()}",
        connect_args={"check_same_thread": False},
        future=True,
    )

    @event.listens_for(engine, "connect")
    def _enable_fk(dbapi_connection, _):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    Base.metadata.create_all(bind=engine)
    TestingSession = sessionmaker(bind=engine, autocommit=False, autoflush=False, class_=Session)
    with TestingSession() as session:
        asyncio.run(seed_database(session))
    return engine


@pytest.fixture()
def db_session(test_engine) -> Generator[Session, None, None]:
    TestingSession = sessionmaker(bind=test_engine, autocommit=False, autoflush=False, class_=Session)
    with TestingSession() as session:
        yield session


@pytest.fixture()
def client(test_engine) -> Generator[TestClient, None, None]:
    TestingSession = sessionmaker(bind=test_engine, autocommit=False, autoflush=False, class_=Session)
    app = create_app()

    def _override_get_db():
        with TestingSession() as session:
            yield session

    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as c:
        yield c
