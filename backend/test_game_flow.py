"""End-to-end game loop on a disposable database: host a game, join it, end it with a
score, add stats and confirm each other's stats. Mirrors the payloads the app sends."""
import unittest
from datetime import datetime, timedelta
from fastapi import FastAPI
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker
from sqlmodel import SQLModel, select
import app.models  # noqa: F401
from app.api.matches import router
from app.core.auth import get_current_user
from app.core.database import get_session
from app.models.player import User
from app.models.match import MatchStats


class GameFlowTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.engine = create_async_engine("sqlite+aiosqlite:///:memory:")
        async with self.engine.begin() as conn:
            await conn.run_sync(SQLModel.metadata.create_all)
        self.factory = async_sessionmaker(self.engine, expire_on_commit=False)
        self.app = FastAPI()
        self.app.include_router(router)

        async def sessions():
            async with self.factory() as session:
                yield session

        self.app.dependency_overrides[get_session] = sessions
        self.client = AsyncClient(transport=ASGITransport(app=self.app), base_url="http://test")
        async with self.factory() as session:
            session.add_all([
                User(id="host", username="host", clerkId="c-host", position="ST"),
                User(id="mate", username="mate", clerkId="c-mate", position="CM"),
            ])
            await session.commit()

    async def asyncTearDown(self):
        await self.client.aclose()
        await self.engine.dispose()

    def as_user(self, clerk_id):
        self.app.dependency_overrides[get_current_user] = lambda: {"sub": clerk_id}

    async def test_host_join_end_with_score_stats_and_confirm(self):
        self.as_user("c-host")
        kickoff = (datetime.utcnow() + timedelta(days=1)).isoformat()
        res = await self.client.post("/matches/", json={
            "title": "Thursday 5s", "turf": "Turf A", "location": "Andheri", "date_time": kickoff,
            "format": "5v5", "max_players": 10, "password": None,
        })
        self.assertEqual(res.status_code, 201, res.text)
        match_id = res.json()["id"]

        self.as_user("c-mate")
        res = await self.client.post("/matches/join", json={"matchId": match_id, "password": None})
        self.assertEqual(res.status_code, 200, res.text)

        # The host ends it with a score, without having picked teams first.
        self.as_user("c-host")
        res = await self.client.post(f"/matches/{match_id}/close", json={"teamAScore": 3, "teamBScore": 2})
        self.assertTrue(res.json().get("success"), res.text)

        stats = {"goals": 2, "assists": 1, "shotsOnTarget": 3, "keyPasses": 0, "progressivePasses": 0,
                 "tackles": 0, "interceptions": 0, "blocks": 0, "clearances": 0, "ballRecoveries": 0,
                 "duelsWon": 0, "aerialDuelsWon": 0, "saves": 0, "bigSaves": 0, "penaltySaves": 0,
                 "distributionAssists": 0, "cleanSheet": False, "yellowCards": 0, "redCards": 0,
                 "ownGoals": 0, "noShow": False}
        res = await self.client.post(f"/matches/{match_id}/submit-stats", json=stats)
        self.assertTrue(res.json().get("success"), res.text)

        self.as_user("c-mate")
        too_many = await self.client.post(f"/matches/{match_id}/submit-stats", json={**stats, "goals": 4})
        self.assertEqual(too_many.status_code, 400)
        self.assertIn("3-2", too_many.json()["detail"])
        res = await self.client.post(f"/matches/{match_id}/submit-stats", json={**stats, "goals": 1})
        self.assertTrue(res.json().get("success"), res.text)

        res = await self.client.post(f"/matches/{match_id}/verify", json={"targetPlayerId": "host", "vote": 1})
        self.assertTrue(res.json().get("success"), res.text)
        self.as_user("c-host")
        res = await self.client.post(f"/matches/{match_id}/verify", json={"targetPlayerId": "mate", "vote": 1})
        self.assertTrue(res.json().get("success"), res.text)

        async with self.factory() as session:
            rows = (await session.execute(select(MatchStats).where(MatchStats.matchId == match_id))).scalars().all()
        self.assertEqual({r.userId: r.goals for r in rows}, {"host": 2, "mate": 1})
        self.assertTrue(all(r.status == "verified" for r in rows), [r.status for r in rows])


if __name__ == "__main__":
    unittest.main()
