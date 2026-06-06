from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.schemas.schemas import HouseCreate, HouseUpdate, HouseResponse
from app.services.house_service import (
    create_house, get_all_houses, get_house, mark_booked, update_house,
)

router = APIRouter()


def _get_or_404(db: Session, house_id: int):
    house = get_house(db, house_id)
    if not house:
        raise HTTPException(status_code=404, detail="House not found")
    return house


@router.get("/houses", response_model=list[HouseResponse])
def list_houses(db: Session = Depends(get_db)):
    return get_all_houses(db)


@router.get("/houses/{house_id}", response_model=HouseResponse)
def get_single_house(house_id: int, db: Session = Depends(get_db)):
    return _get_or_404(db, house_id)


@router.post("/houses", response_model=HouseResponse, status_code=201)
def add_house(body: HouseCreate, db: Session = Depends(get_db)):
    return create_house(db, body)


@router.put("/houses/{house_id}", response_model=HouseResponse)
def edit_house(house_id: int, body: HouseUpdate, db: Session = Depends(get_db)):
    house = _get_or_404(db, house_id)
    return update_house(db, house, body)


@router.patch("/houses/{house_id}/book", response_model=HouseResponse)
def book_house(house_id: int, db: Session = Depends(get_db)):
    house = _get_or_404(db, house_id)
    return mark_booked(db, house)
