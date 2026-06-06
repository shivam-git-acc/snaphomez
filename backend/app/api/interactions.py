from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.models import InteractionLog, User, House
from app.schemas.schemas import InteractionCreate, InteractionResponse
from app.services.preference_service import update_preferences

router = APIRouter()


@router.post("", response_model=InteractionResponse, status_code=201)
def log_interaction(body: InteractionCreate, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == body.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    house = db.query(House).filter(House.id == body.house_id).first()
    if not house:
        raise HTTPException(status_code=404, detail="House not found")

    log = InteractionLog(
        user_id=body.user_id,
        house_id=body.house_id,
        action_type=body.action_type,
    )
    db.add(log)
    db.commit()
    db.refresh(log)

    update_preferences(db, body.user_id, house, body.action_type)

    return log
