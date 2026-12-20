"""Wipe the whole database and rebuild it empty, as a new deployment would.

Development tool: every row, table and Postgres enum type is removed, so nothing
(for example a stray user relation) survives into the fresh database.

    ADMIN_EMAIL=... ADMIN_PASSWORD=... DATABASE_URL=... python -m app.db.reset --confirm <database name>
"""

import argparse
import os
import sys
from pathlib import Path

from sqlalchemy import text
from sqlalchemy.engine import Engine

from app.db.base import Base
from app.db.session import engine


def database_name(engine: Engine) -> str:
    return Path(engine.url.database or "").name


def wipe(engine: Engine) -> None:
    if engine.dialect.name == "postgresql":
        with engine.begin() as conn:
            conn.execute(text("DROP SCHEMA public CASCADE"))
            conn.execute(text("CREATE SCHEMA public"))
    else:
        import app.models  # noqa: F401

        Base.metadata.drop_all(bind=engine)
    engine.dispose()


def main() -> int:
    parser = argparse.ArgumentParser(description="Delete everything in the Flow database and start again.")
    parser.add_argument("--confirm", required=True, help="the database name, to show you mean it")
    args = parser.parse_args()

    name = database_name(engine)
    if args.confirm != name:
        print(f"Refusing: --confirm must be the database name ({name!r}).")
        return 1
    if not os.getenv("ADMIN_PASSWORD"):
        print("Refusing: set ADMIN_EMAIL and ADMIN_PASSWORD so a super admin can be recreated.")
        return 1

    from app.db.bootstrap import bootstrap

    wipe(engine)
    bootstrap()
    print(f"Database {name!r} wiped and re-initialised.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
