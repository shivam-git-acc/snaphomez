from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.schemas.schemas import LoginRequest, LoginResponse, UserResponse
from app.services.user_service import create_user, get_user_by_username

router = APIRouter()


@router.post("/login", response_model=LoginResponse)
def login(body: LoginRequest, db: Session = Depends(get_db)):
    user = get_user_by_username(db, body.username)

    if user:
        if user.phone_number != body.phone_number:
            raise HTTPException(status_code=401, detail="Phone number does not match")
        return LoginResponse(user=UserResponse.model_validate(user), is_new=False)

    new_user = create_user(db, body)
    return LoginResponse(user=UserResponse.model_validate(new_user), is_new=True)
