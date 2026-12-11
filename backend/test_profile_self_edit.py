"""Players can edit their profile, but never their own rating or match stats."""
import unittest
from fastapi import FastAPI
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker
from sqlmodel import SQLModel
import app.models  # noqa: F401
from app.api.players import router
from app.api.profile import router as profile_router
from app.core.auth import get_current_user
from app.core.database import get_session
from app.models.player import User


class SelfEditTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.engine = create_async_engine("sqlite+aiosqlite:///:memory:")
        async with self.engine.begin() as conn:
            await conn.run_sync(SQLModel.metadata.create_all)
        self.factory = async_sessionmaker(self.engine, expire_on_commit=False)
        self.app = FastAPI()
        self.app.include_router(router)
        self.app.include_router(profile_router)

        async def sessions():
            async with self.factory() as session:
                yield session
                await session.commit()

        self.app.dependency_overrides[get_session] = sessions
        self.app.dependency_overrides[get_current_user] = lambda: {"sub": "clerk-one"}
        self.client = AsyncClient(transport=ASGITransport(app=self.app), base_url="http://test")
        async with self.factory() as session:
            session.add(User(id="one", username="one", clerkId="clerk-one"))
            await session.commit()

    async def asyncTearDown(self):
        await self.client.aclose()
        await self.engine.dispose()

    async def test_profile_fields_change_but_stats_do_not(self):
        res = await self.client.patch("/players/me", json={
            "bio": "Left foot only", "playStyle": "Poacher",
            "overall": 99, "goals": 500, "matchesPlayed": 300, "wins": 300,
        })
        self.assertEqual(res.status_code, 200, res.text)
        body = res.json()
        self.assertEqual(body["bio"], "Left foot only")
        self.assertEqual(body["playStyle"], "Poacher")
        self.assertEqual(body["overall"], 60)
        self.assertEqual(body["goals"], 0)
        self.assertEqual(body["matchesPlayed"], 0)
        self.assertEqual(body["wins"], 0)

    async def test_stat_reset_endpoint_is_closed_without_admin_secret(self):
        res = await self.client.get("/profile/fix-all-stats-secret-admin")
        self.assertEqual(res.status_code, 404)
        res = await self.client.get("/profile/fix-all-stats-secret-admin", headers={"X-Admin-Secret": "guess"})
        self.assertEqual(res.status_code, 404)


if __name__ == "__main__":
    unittest.main()
