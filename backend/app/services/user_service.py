from sqlalchemy.orm import Session
from app.models.models import User
from app.schemas.schemas import LoginRequest


def get_user_by_username(db: Session, username: str) -> User | None:
    return db.query(User).filter(User.username == username).first()


def create_user(db: Session, data: LoginRequest) -> User:
    user = User(
        username=data.username,
        phone_number=data.phone_number,
        account_type=data.account_type,
        preferred_city=data.preferred_city,
        preferred_state=data.preferred_state,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user
