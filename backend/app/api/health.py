from fastapi import APIRouter
from fastapi.responses import JSONResponse
from app.database.connection import check_db_connection

router = APIRouter()


@router.get("/health")
def health_check():
    db_ok = check_db_connection()
    if db_ok:
        return {"status": "ok", "database": "connected"}
    return JSONResponse(
        status_code=503,
        content={"status": "error", "database": "unreachable"},
    )
