from datetime import datetime
from pydantic import BaseModel, ConfigDict
from typing import Optional
from app.models.models import AccountType, ActionType, HouseStatus, SMSStatus


class LoginRequest(BaseModel):
    username: str
    phone_number: str
    account_type: AccountType = AccountType.NORMAL
    preferred_city: Optional[str] = None
    preferred_state: Optional[str] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    username: str
    phone_number: str
    account_type: AccountType
    preferred_city: Optional[str]
    preferred_state: Optional[str]


class LoginResponse(BaseModel):
    user: UserResponse
    is_new: bool


# ---------------------------------------------------------------------------
# House schemas
# ---------------------------------------------------------------------------

class HouseCreate(BaseModel):
    title: str
    description: Optional[str] = None
    image_url: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    price: Optional[float] = None
    sqft: Optional[float] = None
    bedrooms: Optional[int] = None
    bathrooms: Optional[float] = None
    school_score: Optional[float] = None
    walkability_score: Optional[float] = None
    crime_score: Optional[float] = None


class HouseUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    image_url: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    price: Optional[float] = None
    sqft: Optional[float] = None
    bedrooms: Optional[int] = None
    bathrooms: Optional[float] = None
    school_score: Optional[float] = None
    walkability_score: Optional[float] = None
    crime_score: Optional[float] = None


class HouseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: Optional[str]
    image_url: Optional[str]
    city: Optional[str]
    state: Optional[str]
    latitude: Optional[float]
    longitude: Optional[float]
    price: Optional[float]
    sqft: Optional[float]
    bedrooms: Optional[int]
    bathrooms: Optional[float]
    school_score: Optional[float]
    walkability_score: Optional[float]
    crime_score: Optional[float]
    status: HouseStatus


# ---------------------------------------------------------------------------
# Interaction schemas
# ---------------------------------------------------------------------------

class InteractionCreate(BaseModel):
    user_id: int
    house_id: int
    action_type: ActionType


class InteractionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    house_id: int
    action_type: ActionType
    created_at: datetime


# ---------------------------------------------------------------------------
# Booking schemas
# ---------------------------------------------------------------------------

class BookingCreate(BaseModel):
    user_id: int
    house_id: int


class BookingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    house_id: int
    created_at: datetime


# ---------------------------------------------------------------------------
# Alert schemas
# ---------------------------------------------------------------------------

class AlertWithHouseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    house: HouseResponse
    similarity_score: Optional[float]
    sms_status: SMSStatus
