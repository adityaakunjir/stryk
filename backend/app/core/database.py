"""
STRYK Backend - Database Engine & Session

Provides async SQLModel engine and session factory.
"""

from collections.abc import AsyncGenerator

from sqlmodel import SQLModel
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

from app.core.config import settings

# Default to local SQLite when DATABASE_URL is not configured.
database_url = settings.database_url or "sqlite+aiosqlite:///./stryk.db"
if database_url.startswith("postgres://"):
    database_url = database_url.replace("postgres://", "postgresql+asyncpg://", 1)
elif database_url.startswith("postgresql://"):
    database_url = database_url.replace("postgresql://", "postgresql+asyncpg://", 1)

# Setup engine arguments (some are PostgreSQL-specific)
engine_kwargs = {
    "echo": settings.app_debug,
    "future": True,
}

if database_url.startswith("postgresql"):
    engine_kwargs.update({
        "pool_pre_ping": True,
        "pool_size": 5,
        "max_overflow": 10,
    })
print(f"DATABASE_URL = {database_url}")
# Create async engine
engine = create_async_engine(database_url, **engine_kwargs)

# Session factory
async_session_factory = sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


async def get_session() -> AsyncGenerator[AsyncSession, None]:
    """FastAPI dependency that yields a database session."""
    async with async_session_factory() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


async def create_db_tables():
    """Create all SQLModel tables and run Alembic migrations. Call during app startup."""
    import logging
    import asyncio
    import os

    import sys
    try:
        logging.info("Running Alembic migrations via subprocess...")
        backend_dir = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))
        
        # Run alembic upgrade head as a subprocess so we don't conflict with the current running event loop in env.py
        process = await asyncio.create_subprocess_exec(
            sys.executable, "-m", "alembic", "upgrade", "head",
            cwd=backend_dir,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE
        )
        stdout, stderr = await process.communicate()
        if process.returncode == 0:
            logging.info(f"Alembic migrations completed successfully: {stdout.decode()}")
        else:
            logging.error(f"Alembic migration failed. exit={process.returncode} stderr={stderr.decode()}")
    except Exception as e:
        logging.error(f"Alembic subprocess failed: {e}")

    if engine is None:
        return
    async with engine.begin() as conn:
        await conn.run_sync(SQLModel.metadata.create_all)

    # The raw SQL below is PostgreSQL only (ADD COLUMN IF NOT EXISTS, MD5, NOW()).
    if engine.dialect.name != "postgresql":
        return

    async with engine.begin() as conn:
        await _run_postgres_fallbacks(conn)


async def _run_sql(conn, sql: str) -> bool:
    """Run one statement inside a savepoint.

    On PostgreSQL a failed statement aborts the whole transaction, so every
    statement after it fails with InFailedSQLTransactionError and nothing in the
    block is saved. A savepoint keeps one failure from undoing the rest.
    """
    import logging
    from sqlalchemy import text

    try:
        async with conn.begin_nested():
            await conn.execute(text(sql))
        return True
    except Exception as e:
        logging.warning(f"Startup SQL fallback skipped: {sql.strip()[:120]} ({e.__class__.__name__}: {e})")
        return False


async def _existing_columns(conn, table: str) -> set[str]:
    from sqlalchemy import text

    result = await conn.execute(
        text("SELECT column_name FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = :t"),
        {"t": table},
    )
    return {row[0] for row in result}


async def _run_postgres_fallbacks(conn) -> None:
    """Raw SQL fallbacks in case Alembic fails or misses something during deployment."""
    import logging

    # Force avatarUrl and logoUrl to TEXT to support massive base64 strings
    await _run_sql(conn, 'ALTER TABLE users ALTER COLUMN "avatarUrl" TYPE TEXT;')
    await _run_sql(conn, 'ALTER TABLE teams ALTER COLUMN "logoUrl" TYPE TEXT;')

    statements = [
        # Users
        'ALTER TABLE users ADD COLUMN IF NOT EXISTS xp INTEGER NOT NULL DEFAULT 0;',
        'ALTER TABLE users ADD COLUMN IF NOT EXISTS level INTEGER NOT NULL DEFAULT 1;',
        'ALTER TABLE users ADD COLUMN IF NOT EXISTS "needsUpgradeAnimation" BOOLEAN NOT NULL DEFAULT FALSE;',
        'ALTER TABLE users ADD COLUMN IF NOT EXISTS "userId" VARCHAR;',
        'ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar TEXT;',
        'ALTER TABLE users ADD COLUMN IF NOT EXISTS "OVR" INTEGER NOT NULL DEFAULT 60;',
        'ALTER TABLE users ADD COLUMN IF NOT EXISTS "progressionPoints" INTEGER NOT NULL DEFAULT 0;',
        'ALTER TABLE users ADD COLUMN IF NOT EXISTS "statCap" INTEGER NOT NULL DEFAULT 75;',
        'ALTER TABLE users ADD COLUMN IF NOT EXISTS "verifiedMatchCount" INTEGER NOT NULL DEFAULT 0;',
        'ALTER TABLE users ADD COLUMN IF NOT EXISTS "totalPointsEarned" INTEGER NOT NULL DEFAULT 0;',
        'ALTER TABLE users ADD COLUMN IF NOT EXISTS "PAC" FLOAT NOT NULL DEFAULT 60.0;',
        'ALTER TABLE users ADD COLUMN IF NOT EXISTS "SHO" FLOAT NOT NULL DEFAULT 60.0;',
        'ALTER TABLE users ADD COLUMN IF NOT EXISTS "PAS" FLOAT NOT NULL DEFAULT 60.0;',
        'ALTER TABLE users ADD COLUMN IF NOT EXISTS "DRI" FLOAT NOT NULL DEFAULT 60.0;',
        'ALTER TABLE users ADD COLUMN IF NOT EXISTS "DEF" FLOAT NOT NULL DEFAULT 60.0;',
        'ALTER TABLE users ADD COLUMN IF NOT EXISTS "PHY" FLOAT NOT NULL DEFAULT 60.0;',
        'ALTER TABLE users ADD COLUMN IF NOT EXISTS "cardFrame" VARCHAR(20) NOT NULL DEFAULT \'bronze\';',
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS \"matchHistory\" JSON NOT NULL DEFAULT '[]';",
        'ALTER TABLE users ADD COLUMN IF NOT EXISTS pace FLOAT NOT NULL DEFAULT 60.0;',
        'ALTER TABLE users ADD COLUMN IF NOT EXISTS shooting FLOAT NOT NULL DEFAULT 60.0;',
        'ALTER TABLE users ADD COLUMN IF NOT EXISTS passing FLOAT NOT NULL DEFAULT 60.0;',
        'ALTER TABLE users ADD COLUMN IF NOT EXISTS dribbling FLOAT NOT NULL DEFAULT 60.0;',
        'ALTER TABLE users ADD COLUMN IF NOT EXISTS defending FLOAT NOT NULL DEFAULT 60.0;',
        'ALTER TABLE users ADD COLUMN IF NOT EXISTS physical FLOAT NOT NULL DEFAULT 60.0;',
        'ALTER TABLE users ADD COLUMN IF NOT EXISTS gk FLOAT NOT NULL DEFAULT 60.0;',

        # Matches (add missing fields from earlier migrations)
        'ALTER TABLE matches ADD COLUMN IF NOT EXISTS format VARCHAR(20) NOT NULL DEFAULT \'11v11\';',
        'ALTER TABLE matches ADD COLUMN IF NOT EXISTS "matchId" VARCHAR;',
        'ALTER TABLE matches ADD COLUMN IF NOT EXISTS "matchDate" TIMESTAMP;',
        'ALTER TABLE matches ADD COLUMN IF NOT EXISTS "scheduledAt" TIMESTAMP;',
        'ALTER TABLE matches ADD COLUMN IF NOT EXISTS password VARCHAR(50);',
        'ALTER TABLE matches ADD COLUMN IF NOT EXISTS "hostId" VARCHAR;',
        'ALTER TABLE matches ADD COLUMN IF NOT EXISTS "hostUserId" VARCHAR;',
        'ALTER TABLE matches ADD COLUMN IF NOT EXISTS "shortId" VARCHAR(10);',
        'ALTER TABLE matches ADD COLUMN IF NOT EXISTS turf VARCHAR;',
        'ALTER TABLE matches ADD COLUMN IF NOT EXISTS "discordLink" VARCHAR;',
        'ALTER TABLE matches ADD COLUMN IF NOT EXISTS "teamAScore" INTEGER;',
        'ALTER TABLE matches ADD COLUMN IF NOT EXISTS "teamBScore" INTEGER;',
        'ALTER TABLE matches ADD COLUMN IF NOT EXISTS "completedAt" TIMESTAMP;',
        'ALTER TABLE matches ADD COLUMN IF NOT EXISTS "submissionDeadline" TIMESTAMP;',
        'ALTER TABLE matches ADD COLUMN IF NOT EXISTS "verificationDeadline" TIMESTAMP;',
        "ALTER TABLE matches ADD COLUMN IF NOT EXISTS notifications JSON NOT NULL DEFAULT '[]';",
    ]
    for sql in statements:
        await _run_sql(conn, sql)

    # Legacy columns. The initial Alembic migration dropped these, so only touch
    # them where an old database still has them. Running these updates against a
    # database without the columns is what used to abort the whole block.
    match_cols = await _existing_columns(conn, "matches")
    if "creatorId" in match_cols:
        await _run_sql(conn, 'UPDATE matches SET "hostId" = "creatorId" WHERE "hostId" IS NULL AND "creatorId" IS NOT NULL;')
        await _run_sql(conn, 'ALTER TABLE matches ALTER COLUMN "creatorId" DROP NOT NULL;')
    if "dateTime" in match_cols:
        await _run_sql(conn, 'UPDATE matches SET "matchDate" = "dateTime" WHERE "matchDate" IS NULL AND "dateTime" IS NOT NULL;')
        await _run_sql(conn, 'ALTER TABLE matches ALTER COLUMN "dateTime" DROP NOT NULL;')

    # Fill missing required fields with defaults so NOT NULL constraints pass.
    # The card alias updates only touch rows that differ, so a restart does not
    # rewrite every user.
    backfills = [
        'UPDATE matches SET "shortId" = SUBSTR(MD5(RANDOM()::TEXT), 1, 6) WHERE "shortId" IS NULL;',
        'UPDATE matches SET "matchDate" = NOW() WHERE "matchDate" IS NULL;',
        'UPDATE matches SET "matchId" = id WHERE "matchId" IS NULL;',
        'UPDATE matches SET "scheduledAt" = "matchDate" WHERE "scheduledAt" IS NULL;',
        'UPDATE matches SET "hostUserId" = "hostId" WHERE "hostUserId" IS NULL;',
        'UPDATE users SET "userId" = id WHERE "userId" IS NULL;',
        'UPDATE users SET avatar = "avatarUrl" WHERE avatar IS NULL;',
        'UPDATE users SET overall = 60 WHERE COALESCE("matchesPlayed", 0) = 0 AND overall IS DISTINCT FROM 60;',
        """UPDATE users SET "OVR" = overall, "PAC" = pace, "SHO" = shooting, "PAS" = passing, "DRI" = dribbling, "DEF" = defending, "PHY" = physical
           WHERE "OVR" IS DISTINCT FROM overall OR "PAC" IS DISTINCT FROM pace OR "SHO" IS DISTINCT FROM shooting
              OR "PAS" IS DISTINCT FROM passing OR "DRI" IS DISTINCT FROM dribbling OR "DEF" IS DISTINCT FROM defending
              OR "PHY" IS DISTINCT FROM physical;""",
        """UPDATE users SET "cardFrame" = CASE WHEN level >= 16 THEN 'gold' WHEN level >= 6 THEN 'silver' ELSE 'bronze' END
           WHERE "cardFrame" IS DISTINCT FROM (CASE WHEN level >= 16 THEN 'gold' WHEN level >= 6 THEN 'silver' ELSE 'bronze' END);""",
    ]
    for sql in backfills:
        await _run_sql(conn, sql)

    # Match Stats
    stats_cols = [
        ("shotsOnTarget", "INTEGER NOT NULL DEFAULT 0"),
        ("keyPasses", "INTEGER NOT NULL DEFAULT 0"),
        ("interceptions", "INTEGER NOT NULL DEFAULT 0"),
        ("ballRecoveries", "INTEGER NOT NULL DEFAULT 0"),
        ("progressivePasses", "INTEGER NOT NULL DEFAULT 0"),
        ("blocks", "INTEGER NOT NULL DEFAULT 0"),
        ("clearances", "INTEGER NOT NULL DEFAULT 0"),
        ("bigSaves", "INTEGER NOT NULL DEFAULT 0"),
        ("penaltySaves", "INTEGER NOT NULL DEFAULT 0"),
        ("distributionAssists", "INTEGER NOT NULL DEFAULT 0"),
        ("duelsWon", "INTEGER NOT NULL DEFAULT 0"),
        ("aerialDuelsWon", "INTEGER NOT NULL DEFAULT 0"),
        ("yellowCards", "INTEGER NOT NULL DEFAULT 0"),
        ("redCards", "INTEGER NOT NULL DEFAULT 0"),
        ("ownGoals", "INTEGER NOT NULL DEFAULT 0"),
        ("noShow", "BOOLEAN NOT NULL DEFAULT FALSE"),
        ("status", "VARCHAR NOT NULL DEFAULT 'pending'"),
        ("verificationNote", "VARCHAR")
    ]
    for col, dtype in stats_cols:
        await _run_sql(conn, f'ALTER TABLE match_stats ADD COLUMN IF NOT EXISTS "{col}" {dtype};')

    # Match Verifications
    await _run_sql(conn, 'ALTER TABLE match_verifications ADD COLUMN IF NOT EXISTS "disputeReason" VARCHAR;')

    # Performance indexes. Several of these were never created before, because
    # the aborted transaction above rolled them back on every start.
    indexes = [
        'CREATE INDEX IF NOT EXISTS ix_matches_status ON matches (status);',
        'CREATE INDEX IF NOT EXISTS ix_matches_matchDate ON matches ("matchDate");',
        'CREATE INDEX IF NOT EXISTS ix_match_stats_status ON match_stats (status);',
        'CREATE INDEX IF NOT EXISTS ix_match_stats_createdAt ON match_stats ("createdAt");',
        'CREATE INDEX IF NOT EXISTS ix_users_overall ON users (overall);',
        'CREATE INDEX IF NOT EXISTS ix_users_xp ON users (xp);',
        'CREATE INDEX IF NOT EXISTS ix_users_goals ON users (goals);',
        'CREATE INDEX IF NOT EXISTS ix_users_assists ON users (assists);',
        'CREATE UNIQUE INDEX IF NOT EXISTS ix_users_userId ON users ("userId");',
        'CREATE UNIQUE INDEX IF NOT EXISTS ix_matches_matchId ON matches ("matchId");',
        'CREATE INDEX IF NOT EXISTS ix_matches_hostUserId ON matches ("hostUserId");',
        'CREATE INDEX IF NOT EXISTS ix_match_stats_match_user_status ON match_stats ("matchId", "userId", status);',
        'CREATE INDEX IF NOT EXISTS ix_matches_completedAt_format ON matches ("completedAt", format);',
    ]
    created = sum([await _run_sql(conn, sql) for sql in indexes])
    logging.info(f"Startup SQL fallbacks finished; {created}/{len(indexes)} performance indexes in place.")
