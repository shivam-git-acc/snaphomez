from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional

from app.database.connection import get_db
from app.models.models import House, HouseStatus
from app.schemas.schemas import HouseResponse

router = APIRouter()


@router.get("", response_model=list[HouseResponse])
def list_houses(
    city: Optional[str] = Query(None),
    state: Optional[str] = Query(None),
    min_price: Optional[float] = Query(None),
    max_price: Optional[float] = Query(None),
    min_bedrooms: Optional[int] = Query(None),
    min_sqft: Optional[float] = Query(None),
    db: Session = Depends(get_db),
):
    q = db.query(House).filter(House.status == HouseStatus.AVAILABLE)

    if city:
        q = q.filter(House.city.ilike(f"%{city}%"))
    if state:
        q = q.filter(House.state.ilike(f"%{state}%"))
    if min_price is not None:
        q = q.filter(House.price >= min_price)
    if max_price is not None:
        q = q.filter(House.price <= max_price)
    if min_bedrooms is not None:
        q = q.filter(House.bedrooms >= min_bedrooms)
    if min_sqft is not None:
        q = q.filter(House.sqft >= min_sqft)

    return q.order_by(House.id.desc()).all()


@router.get("/{house_id}", response_model=HouseResponse)
def get_house(house_id: int, db: Session = Depends(get_db)):
    house = db.query(House).filter(House.id == house_id).first()
    if not house:
        raise HTTPException(status_code=404, detail="House not found")
    return house
