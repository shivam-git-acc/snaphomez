from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.health import router as health_router
from app.api.auth import router as auth_router
from app.api.admin import router as admin_router
from app.api.houses import router as houses_router
from app.api.interactions import router as interactions_router
from app.api.bookings import router as bookings_router
from app.api.alerts import router as alerts_router
from app.database.connection import init_db


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(title="SnapHomeZ API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router, prefix="/api")
app.include_router(auth_router, prefix="/api/auth")
app.include_router(admin_router, prefix="/api/admin")
app.include_router(houses_router, prefix="/api/houses")
app.include_router(interactions_router, prefix="/api/interactions")
app.include_router(bookings_router, prefix="/api/bookings")
app.include_router(alerts_router, prefix="/api/alerts")
