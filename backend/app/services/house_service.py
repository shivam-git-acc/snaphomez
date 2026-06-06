from sqlalchemy.orm import Session
from app.models.models import House, HouseStatus
from app.schemas.schemas import HouseCreate, HouseUpdate
from app.services.normalization_service import recompute_all_vectors


def get_all_houses(db: Session) -> list[House]:
    return db.query(House).order_by(House.id.desc()).all()


def get_house(db: Session, house_id: int) -> House | None:
    return db.query(House).filter(House.id == house_id).first()


def create_house(db: Session, data: HouseCreate) -> House:
    house = House(**data.model_dump())
    db.add(house)
    db.commit()
    db.refresh(house)
    recompute_all_vectors(db)
    db.refresh(house)
    # Fire matching pipeline for the newly listed house
    from app.services.matching_service import find_matching_users
    find_matching_users(db, house)
    return house


def update_house(db: Session, house: House, data: HouseUpdate) -> House:
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(house, field, value)
    db.commit()
    db.refresh(house)
    recompute_all_vectors(db)
    db.refresh(house)
    return house


def mark_booked(db: Session, house: House) -> House:
    house.status = HouseStatus.BOOKED
    db.commit()
    db.refresh(house)
    return house
