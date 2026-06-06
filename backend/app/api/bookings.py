from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.models import Booking, House, HouseStatus, User
from app.schemas.schemas import BookingCreate, BookingResponse
from app.services.house_service import mark_booked

router = APIRouter()


@router.post("", response_model=BookingResponse, status_code=201)
def create_booking(body: BookingCreate, db: Session = Depends(get_db)):
    if not db.query(User).filter(User.id == body.user_id).first():
        raise HTTPException(status_code=404, detail="User not found")

    house = db.query(House).filter(House.id == body.house_id).first()
    if not house:
        raise HTTPException(status_code=404, detail="House not found")

    if house.status == HouseStatus.BOOKED:
        raise HTTPException(status_code=409, detail="House is already booked")

    booking = Booking(user_id=body.user_id, house_id=body.house_id)
    db.add(booking)
    db.commit()
    db.refresh(booking)

    mark_booked(db, house)  # flip status → BOOKED

    return booking
