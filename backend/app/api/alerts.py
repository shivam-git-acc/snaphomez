from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session, joinedload

from app.database.connection import get_db
from app.models.models import Alert
from app.schemas.schemas import AlertWithHouseResponse

router = APIRouter()


@router.get("/me", response_model=list[AlertWithHouseResponse])
def get_my_alerts(user_id: int = Query(...), db: Session = Depends(get_db)):
    alerts = (
        db.query(Alert)
        .options(joinedload(Alert.house))
        .filter(Alert.user_id == user_id)
        .order_by(Alert.similarity_score.desc())
        .all()
    )
    return alerts
