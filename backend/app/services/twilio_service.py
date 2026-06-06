"""SMS alert delivery via Twilio.

send_alert_sms() is the single public entry point.  It:
  1. Builds a human-readable message that includes *why* the house matched.
  2. Sends via Twilio REST API.
  3. Updates alert.sms_status to SENT or FAILED (caller is responsible for commit).
"""

from __future__ import annotations

import logging

from app.config import settings
from app.models.models import Alert, SMSStatus

logger = logging.getLogger(__name__)

# Maps vector-dimension index → friendly label used in "why it matched" copy.
# Order must match FEATURES in normalization_service.py:
#   price, sqft, bedrooms, bathrooms, school_score, walkability_score, crime_score
_FEATURE_LABELS = [
    "price range",
    "square footage",
    "bedroom count",
    "bathroom count",
    "school district",
    "walkability",
    "neighborhood profile",
]


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

def _explain_match(house_vector, preference_vector, top_n: int = 2) -> str:
    """Return a short phrase describing the top contributing dimensions."""
    contributions = [
        (_FEATURE_LABELS[i], float(house_vector[i]) * float(preference_vector[i]))
        for i in range(min(len(_FEATURE_LABELS), len(house_vector), len(preference_vector)))
    ]
    top = sorted(contributions, key=lambda x: -x[1])[:top_n]
    labels = [lbl for lbl, score in top if score > 0.0]
    return "Matched on: " + ", ".join(labels) if labels else "Strong overall alignment"


def _build_message(house, similarity_score: float, preference_vector=None) -> str:
    score_pct = round(similarity_score * 100)
    price_str = f"${house.price:,.0f}" if house.price is not None else "TBD"
    location = ", ".join(filter(None, [house.city, house.state])) or "Location TBD"
    url = f"{settings.FRONTEND_URL}/houses/{house.id}"

    why_line = ""
    if house.house_vector is not None and preference_vector is not None:
        why_line = f"\nWhy: {_explain_match(house.house_vector, preference_vector)}"

    return (
        f"🏠 SnapAlert\n"
        f"New property matches your preferences.\n\n"
        f"Property: {house.title}\n"
        f"Price: {price_str}\n"
        f"Location: {location}\n"
        f"Match Score: {score_pct}%"
        f"{why_line}\n\n"
        f"Schedule Showing:\n{url}"
    )


def _twilio_client():
    """Return a Twilio Client or None if credentials are missing."""
    sid = settings.TWILIO_ACCOUNT_SID
    token = settings.TWILIO_AUTH_TOKEN
    if not sid or not token:
        return None
    try:
        from twilio.rest import Client
        return Client(sid, token)
    except ImportError:
        logger.error("[twilio] package not installed")
        return None


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def send_alert_sms(
    alert: Alert,
    house,
    to_number: str,
    preference_vector=None,
) -> bool:
    """Send an SMS alert for a matched house.

    Mutates alert.sms_status (SENT | FAILED).
    Does NOT commit — caller owns the transaction.
    Returns True on successful delivery.
    """
    if not settings.TWILIO_PHONE_NUMBER:
        logger.warning("[twilio] TWILIO_PHONE_NUMBER not set — skipping SMS")
        alert.sms_status = SMSStatus.FAILED
        return False

    client = _twilio_client()
    if client is None:
        logger.warning("[twilio] client unavailable — skipping SMS for alert %s", alert.id)
        alert.sms_status = SMSStatus.FAILED
        return False

    body = _build_message(house, alert.similarity_score or 0.0, preference_vector)

    try:
        client.messages.create(
            body=body,
            from_=settings.TWILIO_PHONE_NUMBER,
            to=to_number,
        )
        logger.info("[twilio] SMS sent → %s (alert %s, score %.2f)", to_number, alert.id, alert.similarity_score or 0)
        alert.sms_status = SMSStatus.SENT
        return True
    except Exception as exc:
        logger.error("[twilio] SMS failed for alert %s: %s", alert.id, exc)
        alert.sms_status = SMSStatus.FAILED
        return False
