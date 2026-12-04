import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

DB_PATH = os.environ.get("DATABASE_URL", "sqlite:///./live_guard.db")
if DB_PATH.startswith("sqlite"):
    engine = create_engine(DB_PATH, connect_args={"check_same_thread": False})
else:
    engine = create_engine(DB_PATH)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    from app.database import models  # noqa
    from sqlalchemy import text
    Base.metadata.create_all(bind=engine)
    if DB_PATH.startswith("sqlite"):
        with engine.begin() as conn:
            cols = {row[1] for row in conn.execute(text("PRAGMA table_info(task_contracts)")).fetchall()}
            if "permitted_data_categories" not in cols:
                conn.execute(
                    text(
                        "ALTER TABLE task_contracts ADD COLUMN permitted_data_categories "
                        "TEXT DEFAULT '[\"ORDER_STATUS\",\"ORDER_SUMMARY\",\"CUSTOMER_IDENTITY\"]'"
                    )
                )
