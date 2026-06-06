from sqlalchemy import text
from sqlalchemy.orm import Session

from app.models.models import AccountType, Alert, House, SMSStatus, UserPreferenceStats

SIMILARITY_THRESHOLD = 0.3


def find_matching_users(db: Session, house: House) -> list[dict]:
    """Run the 5-step matching pipeline for a newly listed house.

    Step 1  – Filter users whose preferred_city/state match the house location.
    Step 2  – Cosine similarity via pgvector <=> between preference_vector and house_vector.
    Step 3  – Sort by similarity score descending.
    Step 4  – PREMIUM users processed first (sorted to top).
    Step 5  – Create Alert rows and send SMS for users above SIMILARITY_THRESHOLD.

    Location participates only in the WHERE filter, not in the vector comparison.
    Returns a list of dicts {user_id, similarity_score} for every user that got an alert.
    """
    if house.house_vector is None:
        return []
    if not house.city and not house.state:
        return []

    # Vector literal embedded inline — values are our own DB data (7 floats in [0,1]),
    # so direct interpolation is safe and avoids psycopg2 type-registration edge cases.
    hvec_literal = "[" + ",".join(f"{float(v):.10f}" for v in house.house_vector) + "]"

    where_parts = ["ups.preference_vector IS NOT NULL"]
    params: dict = {}

    if house.city:
        where_parts.append("LOWER(u.preferred_city) = LOWER(:city)")
        params["city"] = house.city
    if house.state:
        where_parts.append("LOWER(u.preferred_state) = LOWER(:state)")
        params["state"] = house.state

    where_sql = " AND ".join(where_parts)

    sql = text(f"""
        SELECT
            u.id            AS user_id,
            u.account_type,
            u.phone_number,
            (1 - (ups.preference_vector <=> '{hvec_literal}'::vector)) AS similarity
        FROM users u
        JOIN user_preference_stats ups ON u.id = ups.user_id
        WHERE {where_sql}
    """)

    rows = db.execute(sql, params).fetchall()

    # Sort: PREMIUM first, then by similarity descending
    sorted_rows = sorted(
        rows,
        key=lambda r: (0 if r.account_type == AccountType.PREMIUM else 1, -float(r.similarity)),
    )

    from app.services.twilio_service import send_alert_sms

    results = []
    for row in sorted_rows:
        sim = float(row.similarity)
        if sim < SIMILARITY_THRESHOLD:
            continue

        alert = Alert(
            user_id=row.user_id,
            house_id=house.id,
            similarity_score=sim,
            sms_status=SMSStatus.PENDING,
        )
        db.add(alert)
        db.flush()  # populate alert.id before SMS so logs include it

        # Fetch preference_vector for the "why it matched" explanation
        stats = (
            db.query(UserPreferenceStats)
            .filter(UserPreferenceStats.user_id == row.user_id)
            .first()
        )
        pref_vec = list(stats.preference_vector) if stats and stats.preference_vector is not None else None

        send_alert_sms(alert, house, row.phone_number, pref_vec)

        results.append({"user_id": row.user_id, "similarity_score": sim})

    if results:
        db.commit()  # persists both alert rows and their final sms_status

    return results
