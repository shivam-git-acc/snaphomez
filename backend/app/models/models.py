import enum
from datetime import datetime, timezone

from sqlalchemy import (
    BigInteger, Column, DateTime, Enum, Float, ForeignKey,
    Integer, String, Text,
)
from sqlalchemy.orm import relationship
from pgvector.sqlalchemy import Vector

from app.database.connection import Base

VECTOR_DIM = 7


# ---------------------------------------------------------------------------
# Enums
# ---------------------------------------------------------------------------

class AccountType(str, enum.Enum):
    NORMAL = "NORMAL"
    PREMIUM = "PREMIUM"


class HouseStatus(str, enum.Enum):
    AVAILABLE = "AVAILABLE"
    BOOKED = "BOOKED"


class ActionType(str, enum.Enum):
    SAVE = "SAVE"
    CLICK = "CLICK"
    DISMISS = "DISMISS"


class SMSStatus(str, enum.Enum):
    PENDING = "PENDING"
    SENT = "SENT"
    FAILED = "FAILED"


# ---------------------------------------------------------------------------
# Models
# ---------------------------------------------------------------------------

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(100), unique=True, nullable=False, index=True)
    phone_number = Column(String(20), unique=True, nullable=False)
    account_type = Column(
        Enum(AccountType, name="accounttype"),
        nullable=False,
        default=AccountType.NORMAL,
    )
    preferred_city = Column(String(100))
    preferred_state = Column(String(100))

    interactions = relationship("InteractionLog", back_populates="user")
    bookings = relationship("Booking", back_populates="user")
    alerts = relationship("Alert", back_populates="user")
    preference_stats = relationship("UserPreferenceStats", back_populates="user", uselist=False)


class House(Base):
    __tablename__ = "houses"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text)
    image_url = Column(String(512))
    city = Column(String(100), index=True)
    state = Column(String(100), index=True)
    latitude = Column(Float)
    longitude = Column(Float)
    price = Column(Float)
    sqft = Column(Float)
    bedrooms = Column(Integer)
    bathrooms = Column(Float)
    school_score = Column(Float)
    walkability_score = Column(Float)
    crime_score = Column(Float)
    house_vector = Column(Vector(VECTOR_DIM))
    status = Column(
        Enum(HouseStatus, name="housestatus"),
        nullable=False,
        default=HouseStatus.AVAILABLE,
    )

    interactions = relationship("InteractionLog", back_populates="house")
    bookings = relationship("Booking", back_populates="house")
    alerts = relationship("Alert", back_populates="house")


class InteractionLog(Base):
    __tablename__ = "interaction_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    house_id = Column(Integer, ForeignKey("houses.id", ondelete="CASCADE"), nullable=False, index=True)
    action_type = Column(Enum(ActionType, name="actiontype"), nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)

    user = relationship("User", back_populates="interactions")
    house = relationship("House", back_populates="interactions")


class UserPreferenceStats(Base):
    __tablename__ = "user_preference_stats"

    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)

    saved_vector_sum = Column(Vector(VECTOR_DIM))
    saved_count = Column(Integer, nullable=False, default=0)

    clicked_vector_sum = Column(Vector(VECTOR_DIM))
    clicked_count = Column(Integer, nullable=False, default=0)

    dismissed_vector_sum = Column(Vector(VECTOR_DIM))
    dismissed_count = Column(Integer, nullable=False, default=0)

    preference_vector = Column(Vector(VECTOR_DIM))

    user = relationship("User", back_populates="preference_stats")


class Booking(Base):
    __tablename__ = "bookings"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    house_id = Column(Integer, ForeignKey("houses.id", ondelete="CASCADE"), nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)

    user = relationship("User", back_populates="bookings")
    house = relationship("House", back_populates="bookings")


class Alert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    house_id = Column(Integer, ForeignKey("houses.id", ondelete="CASCADE"), nullable=False, index=True)
    similarity_score = Column(Float)
    sms_status = Column(
        Enum(SMSStatus, name="smsstatus"),
        nullable=False,
        default=SMSStatus.PENDING,
    )

    user = relationship("User", back_populates="alerts")
    house = relationship("House", back_populates="alerts")
