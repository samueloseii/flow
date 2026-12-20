from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.api.deps import require_role
from app.core.config import settings
from app.core.security import verify_password
from app.db.bootstrap import create_schema
from app.db.reset import wipe
from app.db.session import SessionLocal, engine, get_db
from app.models.user import User, UserRole

router = APIRouter(prefix="/system", tags=["system"])

CONFIRM_WORD = "RESET"


class FactoryResetRequest(BaseModel):
    password: str
    confirm: str


@router.get("/settings")
def system_settings(_: User = Depends(require_role(UserRole.SUPER_ADMIN))):
    return {"factory_reset_enabled": settings.ALLOW_DB_RESET}


@router.post("/factory-reset")
def factory_reset(
    body: FactoryResetRequest,
    current_user: User = Depends(require_role(UserRole.SUPER_ADMIN)),
    db: Session = Depends(get_db),
):
    """Delete every record and rebuild empty tables, keeping only the caller as super admin.

    All sessions end, including the caller's, because every account id changes.
    """
    if not settings.ALLOW_DB_RESET:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Factory reset is turned off on this server.")
    if body.confirm.strip() != CONFIRM_WORD:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, f"Type {CONFIRM_WORD} to confirm.")
    if not verify_password(body.password, current_user.hashed_password):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Password is incorrect.")

    keep = {
        "email": current_user.email,
        "hashed_password": current_user.hashed_password,
        "full_name": current_user.full_name,
        "phone": current_user.phone,
    }
    db.close()

    wipe(engine)
    create_schema()
    fresh = SessionLocal()
    try:
        fresh.add(User(**keep, role=UserRole.SUPER_ADMIN))
        fresh.commit()
    finally:
        fresh.close()
    return {"detail": "Database wiped. Sign in again.", "email": keep["email"]}
