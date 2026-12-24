import asyncio
import hmac
import os

from fastapi import APIRouter, Depends, Header, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select
from typing import Optional

from app.core.auth import get_current_user
from app.core.database import get_session
from app.models.player import User, UserRead

router = APIRouter(tags=["profile"])


def _card_frame_for_level(level: int) -> str:
    if level >= 16:
        return "gold"
    if level >= 6:
        return "silver"
    return "bronze"


def _sync_user_card_aliases(user: User) -> None:
    if not user.userId:
        user.userId = user.id
    if (user.matchesPlayed or 0) == 0:
        user.overall = 60
    user.avatar = user.avatarUrl
    user.OVR = user.overall
    user.PAC = user.pace
    user.SHO = user.shooting
    user.PAS = user.passing
    user.DRI = user.dribbling
    user.DEF = user.defending
    user.PHY = user.physical
    user.cardFrame = _card_frame_for_level(user.level or 1)


def _upload_avatar(data_url: str, clerk_id: str) -> str:
    """Resize a base64 avatar to WebP and upload it to Cloudinary. Blocking."""
    import base64
    from io import BytesIO
    from PIL import Image
    import cloudinary.uploader

    header, encoded = data_url.split(",", 1)
    image_data = base64.b64decode(encoded)

    img = Image.open(BytesIO(image_data))
    img.thumbnail((500, 500))  # Resize for profile

    webp_buffer = BytesIO()
    img.save(webp_buffer, format="WebP", quality=85)
    webp_buffer.seek(0)

    upload_result = cloudinary.uploader.upload(
        webp_buffer,
        folder="stryk/avatars",
        public_id=clerk_id,
        overwrite=True,
        resource_type="image",
        format="webp"
    )
    return upload_result.get("secure_url")

@router.get("/check-username")
async def check_username(
    username: str,
    session: AsyncSession = Depends(get_session)
):
    """Check if a username is available."""
    if not username:
        return {"available": False}
        
    result = await session.execute(
        select(User).where(User.username == username.lower())
    )
    user = result.scalars().first()
    
    return {"available": user is None}


from pydantic import BaseModel

class ProfileCreate(BaseModel):
    fullName: str
    username: str
    avatarUrl: Optional[str] = None
    
@router.post("/profile")
async def create_profile(
    profile_data: ProfileCreate,
    session: AsyncSession = Depends(get_session),
    user: dict = Depends(get_current_user),
):
    try:
        clerkId = user.get("sub")
        
        # Check if username is already taken by someone else
        existing_username = await session.execute(
            select(User).where(User.username == profile_data.username.lower())
        )
        existing_user = existing_username.scalars().first()
        
        if existing_user and existing_user.clerkId != clerkId:
            return {"success": False, "message": "Username already taken."}
            
        # Process Base64 avatar if provided. Decoding and uploading block, so
        # they run in a worker thread instead of stalling every other request.
        if profile_data.avatarUrl and profile_data.avatarUrl.startswith("data:image/"):
            try:
                profile_data.avatarUrl = await asyncio.to_thread(
                    _upload_avatar, profile_data.avatarUrl, clerkId
                )
            except Exception as e:
                print(f"Cloudinary upload failed: {e}")
                try:
                    import sentry_sdk
                    sentry_sdk.capture_exception(e)
                except ImportError:
                    pass
                # Fallback to the original base64 string if Cloudinary is not configured or fails
                # The avatarUrl already contains the base64 string.
                pass

        # Check if user already has a profile
        result = await session.execute(
            select(User).where(User.clerkId == clerkId)
        )
        db_user = result.scalars().first()
        
        if db_user:
            # Update existing
            db_user.fullName = profile_data.fullName
            db_user.username = profile_data.username.lower()
            if profile_data.avatarUrl:
                db_user.avatarUrl = profile_data.avatarUrl
            session.add(db_user)
        else:
            # Create new
            db_user = User(
                clerkId=clerkId,
                fullName=profile_data.fullName,
                username=profile_data.username.lower(),
                avatarUrl=profile_data.avatarUrl,
                overall=60
            )
            session.add(db_user)

        await session.flush()
        _sync_user_card_aliases(db_user)
        session.add(db_user)
        await session.commit()
        await session.refresh(db_user)
        
        return {"success": True, "message": "Profile saved successfully."}
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise


@router.get("/profile/me", response_model=UserRead)
async def get_my_profile(
    session: AsyncSession = Depends(get_session),
    user: dict = Depends(get_current_user),
):
    """Get the authenticated user's full profile data."""
    clerkId = user.get("sub")
    result = await session.execute(
        select(User).where(User.clerkId == clerkId)
    )
    db_user = result.scalars().first()

    
    if not db_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Profile not found"
        )

    # AUTO-HEAL: If this player has never played a match and their OVR is not 60,
    # their stats were saved with the wrong defaults. Recalculate dynamically now.
    # This self-heals the database on every login — no secret URL required.
    if db_user.matchesPlayed == 0 and db_user.position and db_user.playStyle:
        from app.core.stats import get_initial_stats
        new_stats = get_initial_stats(db_user.position, db_user.playStyle)
        stats_changed = False
        for stat_name, stat_val in new_stats.items():
            if hasattr(db_user, stat_name):
                current_val = getattr(db_user, stat_name)
                if abs(float(current_val) - float(stat_val)) > 0.5:
                    setattr(db_user, stat_name, stat_val)
                    stats_changed = True

        if stats_changed or db_user.overall != 60 or db_user.OVR != 60:
            db_user.overall = 60
            db_user.OVR = 60
            session.add(db_user)
            await session.commit()
            await session.refresh(db_user)

    _sync_user_card_aliases(db_user)
    # Most loads change nothing, so skip the write and the extra re-read.
    if session.is_modified(db_user):
        session.add(db_user)
        await session.commit()
        await session.refresh(db_user)
    return db_user

class ProfileUpdate(BaseModel):
    fullName: Optional[str] = None
    username: Optional[str] = None
    avatarUrl: Optional[str] = None
    position: Optional[str] = None
    playStyle: Optional[str] = None
    playstyle: Optional[str] = None
    strongFoot: Optional[str] = None
    bio: Optional[str] = None

@router.patch("/profile/me", response_model=UserRead)
async def patch_my_profile(
    profile_update: ProfileUpdate,
    session: AsyncSession = Depends(get_session),
    user: dict = Depends(get_current_user),
):
    clerkId = user.get("sub")
    result = await session.execute(
        select(User).where(User.clerkId == clerkId)
    )
    db_user = result.scalars().first()
    
    if not db_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Profile not found"
        )

    update_data = profile_update.model_dump(exclude_unset=True)
    if "playstyle" in update_data:
        update_data["playStyle"] = update_data.pop("playstyle")
    
    needs_stat_reset = False
    if "position" in update_data or "playStyle" in update_data:
        if db_user.matchesPlayed == 0:
            needs_stat_reset = True

    for key, value in update_data.items():
        setattr(db_user, key, value)

    if needs_stat_reset:
        from app.core.stats import get_initial_stats
        base_stats = get_initial_stats(db_user.position, db_user.playStyle)
        for stat_name, stat_val in base_stats.items():
            if hasattr(db_user, stat_name):
                setattr(db_user, stat_name, stat_val)
        db_user.overall = 60
        db_user.OVR = 60

    _sync_user_card_aliases(db_user)
    session.add(db_user)
    await session.commit()
    await session.refresh(db_user)
    return db_user

@router.post("/profile/me/history/{matchId}/star")
async def toggle_match_star(
    matchId: str,
    session: AsyncSession = Depends(get_session),
    user: dict = Depends(get_current_user),
):
    clerkId = user.get("sub")
    result = await session.execute(
        select(User).where(User.clerkId == clerkId)
    )
    db_user = result.scalars().first()
    
    if not db_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Profile not found"
        )
        
    from app.models.match import MatchStats
    stats_result = await session.execute(
        select(MatchStats)
        .where(MatchStats.userId == db_user.id)
        .where(MatchStats.matchId == matchId)
    )
    db_stats = stats_result.scalars().first()
    
    if not db_stats:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Match stats not found for this user."
        )
        
    db_stats.isStarred = not getattr(db_stats, "isStarred", False)
    session.add(db_stats)
    await session.commit()
    await session.refresh(db_stats)
    
    return {"success": True, "isStarred": db_stats.isStarred}

@router.get("/profile/fix-all-stats-secret-admin")
async def fix_all_stats(
    x_admin_secret: Optional[str] = Header(default=None),
    session: AsyncSession = Depends(get_session),
):
    """Admin-only: rebuilds every user's base stats. Resets upgrades players have spent points on,
    so it only runs when STRYK_ADMIN_SECRET is set on the server and sent as the X-Admin-Secret header."""
    expected = os.getenv("STRYK_ADMIN_SECRET")
    if not expected or not x_admin_secret or not hmac.compare_digest(x_admin_secret, expected):
        raise HTTPException(status_code=404, detail="Not Found")
    from app.core.stats import get_initial_stats
    from sqlalchemy import text
    
    # Force inject any missing columns into production PostgreSQL just in case it crashed earlier
    cols = [
        'xp INTEGER NOT NULL DEFAULT 0',
        'level INTEGER NOT NULL DEFAULT 1',
        '""needsUpgradeAnimation"" BOOLEAN NOT NULL DEFAULT FALSE',
        'pace FLOAT NOT NULL DEFAULT 60.0',
        'shooting FLOAT NOT NULL DEFAULT 60.0',
        'passing FLOAT NOT NULL DEFAULT 60.0',
        'dribbling FLOAT NOT NULL DEFAULT 60.0',
        'defending FLOAT NOT NULL DEFAULT 60.0',
        'physical FLOAT NOT NULL DEFAULT 60.0',
        '""gkDiving"" FLOAT NOT NULL DEFAULT 60.0',
        '""gkHandling"" FLOAT NOT NULL DEFAULT 60.0',
        '""gkKicking"" FLOAT NOT NULL DEFAULT 60.0',
        '""gkReflexes"" FLOAT NOT NULL DEFAULT 60.0',
        '""gkPositioning"" FLOAT NOT NULL DEFAULT 60.0',
        '""matchesPlayed"" INTEGER NOT NULL DEFAULT 0',
        'wins INTEGER NOT NULL DEFAULT 0',
        'losses INTEGER NOT NULL DEFAULT 0',
        'draws INTEGER NOT NULL DEFAULT 0',
        'goals INTEGER NOT NULL DEFAULT 0',
        'assists INTEGER NOT NULL DEFAULT 0',
        'tackles INTEGER NOT NULL DEFAULT 0',
        'saves INTEGER NOT NULL DEFAULT 0',
        'intercepts INTEGER NOT NULL DEFAULT 0',
        'overall FLOAT NOT NULL DEFAULT 60.0'
    ]
    for col in cols:
        try:
            await session.execute(text(f'ALTER TABLE users ADD COLUMN IF NOT EXISTS {col};'))
        except Exception:
            pass
    await session.commit()

    result = await session.execute(select(User))
    users = result.scalars().all()
    count = 0
    for u in users:
        new_stats = get_initial_stats(u.position, u.playStyle)
        u.pace = new_stats.get("pace", 60.0)
        u.shooting = new_stats.get("shooting", 60.0)
        u.passing = new_stats.get("passing", 60.0)
        u.dribbling = new_stats.get("dribbling", 60.0)
        u.defending = new_stats.get("defending", 60.0)
        u.physical = new_stats.get("physical", 60.0)
        u.gkDiving = new_stats.get("gkDiving", 60.0)
        u.gkHandling = new_stats.get("gkHandling", 60.0)
        u.gkKicking = new_stats.get("gkKicking", 60.0)
        u.gkReflexes = new_stats.get("gkReflexes", 60.0)
        u.gkPositioning = new_stats.get("gkPositioning", 60.0)
        
        if (u.matchesPlayed or 0) == 0:
            u.overall = 60
        else:
            from ml.ovr_predictor import predict_ovr as _predict_ovr
            u.overall = _predict_ovr(
                position=u.position,
                pace=u.pace, shooting=u.shooting,
                passing=u.passing, dribbling=u.dribbling,
                defending=u.defending, physical=u.physical,
                gk_diving=u.gkDiving, gk_handling=u.gkHandling,
                gk_kicking=u.gkKicking, gk_reflexes=u.gkReflexes,
                gk_positioning=u.gkPositioning,
            )
        u.OVR = u.overall
        session.add(u)
        count += 1
    await session.commit()
    return {"message": f"Successfully fixed stats for {count} users in the production database."}

class SpendPointsRequest(BaseModel):
    pace: Optional[int] = 0
    shooting: Optional[int] = 0
    passing: Optional[int] = 0
    dribbling: Optional[int] = 0
    defending: Optional[int] = 0
    physical: Optional[int] = 0
    gkDiving: Optional[int] = 0
    gkHandling: Optional[int] = 0
    gkKicking: Optional[int] = 0
    gkReflexes: Optional[int] = 0
    gkPositioning: Optional[int] = 0

@router.post("/player/spend-points")
async def spend_points(
    req: SpendPointsRequest,
    session: AsyncSession = Depends(get_session),
    user: dict = Depends(get_current_user),
):
    clerkId = user.get("sub")
    result = await session.execute(
        select(User).where(User.clerkId == clerkId)
    )
    db_user = result.scalars().first()
    if not db_user:
        raise HTTPException(status_code=404, detail="Profile not found")

    spend_data = req.model_dump(exclude_unset=True)
    total_requested = sum(spend_data.values())
    if total_requested <= 0:
        raise HTTPException(status_code=400, detail="Must spend at least 1 point")
        
    if total_requested > (db_user.progressionPoints or 0):
        raise HTTPException(status_code=400, detail="Not enough progression points")
        
    stat_cap = db_user.statCap or 75
    
    # Validate caps
    for stat, increment in spend_data.items():
        if increment > 0:
            current_val = getattr(db_user, stat, 0)
            if current_val + increment > stat_cap:
                raise HTTPException(status_code=400, detail=f"Spending on {stat} would exceed the cap of {stat_cap}")
                
    # Apply
    for stat, increment in spend_data.items():
        if increment > 0:
            setattr(db_user, stat, getattr(db_user, stat, 0) + increment)
            
    db_user.progressionPoints -= total_requested
    
    from ml.ovr_predictor import predict_ovr as _predict_ovr
    db_user.overall = _predict_ovr(
        position=db_user.position,
        pace=db_user.pace, shooting=db_user.shooting,
        passing=db_user.passing, dribbling=db_user.dribbling,
        defending=db_user.defending, physical=db_user.physical,
        gk_diving=db_user.gkDiving, gk_handling=db_user.gkHandling,
        gk_kicking=db_user.gkKicking, gk_reflexes=db_user.gkReflexes,
        gk_positioning=db_user.gkPositioning,
    )
    db_user.OVR = db_user.overall
    
    session.add(db_user)
    await session.commit()
    await session.refresh(db_user)
    
    return {
        "success": True,
        "remainingPoints": db_user.progressionPoints,
        "newOvr": db_user.overall,
        "stats": {
            "pace": db_user.pace,
            "shooting": db_user.shooting,
            "passing": db_user.passing,
            "dribbling": db_user.dribbling,
            "defending": db_user.defending,
            "physical": db_user.physical,
            "gkDiving": db_user.gkDiving,
            "gkHandling": db_user.gkHandling,
            "gkKicking": db_user.gkKicking,
            "gkReflexes": db_user.gkReflexes,
            "gkPositioning": db_user.gkPositioning,
        }
    }

@router.get("/player/progression-status")
async def get_progression_status(
    session: AsyncSession = Depends(get_session),
    user: dict = Depends(get_current_user),
):
    clerkId = user.get("sub")
    result = await session.execute(
        select(User).where(User.clerkId == clerkId)
    )
    db_user = result.scalars().first()
    if not db_user:
        raise HTTPException(status_code=404, detail="Profile not found")
        
    stat_cap = db_user.statCap or 75
    
    stats = {
        "pace": {"current": db_user.pace, "toCap": max(0, stat_cap - db_user.pace)},
        "shooting": {"current": db_user.shooting, "toCap": max(0, stat_cap - db_user.shooting)},
        "passing": {"current": db_user.passing, "toCap": max(0, stat_cap - db_user.passing)},
        "dribbling": {"current": db_user.dribbling, "toCap": max(0, stat_cap - db_user.dribbling)},
        "defending": {"current": db_user.defending, "toCap": max(0, stat_cap - db_user.defending)},
        "physical": {"current": db_user.physical, "toCap": max(0, stat_cap - db_user.physical)},
        "gkDiving": {"current": db_user.gkDiving, "toCap": max(0, stat_cap - db_user.gkDiving)},
        "gkHandling": {"current": db_user.gkHandling, "toCap": max(0, stat_cap - db_user.gkHandling)},
        "gkKicking": {"current": db_user.gkKicking, "toCap": max(0, stat_cap - db_user.gkKicking)},
        "gkReflexes": {"current": db_user.gkReflexes, "toCap": max(0, stat_cap - db_user.gkReflexes)},
        "gkPositioning": {"current": db_user.gkPositioning, "toCap": max(0, stat_cap - db_user.gkPositioning)},
    }
    
    return {
        "currentPoints": db_user.progressionPoints or 0,
        "totalPointsEarned": db_user.totalPointsEarned or 0,
        "verifiedMatchCount": db_user.verifiedMatchCount or 0,
        "statCap": stat_cap,
        "stats": stats,
        "nextMatchRewardPreview": "Base 3 points + bonuses for top scorer/assister"
    }
