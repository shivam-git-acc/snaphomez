from sqlalchemy.orm import Session

from app.models.models import ActionType, House, UserPreferenceStats, VECTOR_DIM


# ---------------------------------------------------------------------------
# Vector math helpers
# ---------------------------------------------------------------------------

def _zero() -> list[float]:
    return [0.0] * VECTOR_DIM


def _to_list(v) -> list[float]:
    """Convert pgvector / None to a plain Python list of floats."""
    if v is None:
        return _zero()
    return [float(x) for x in v]


def _vec_add(a: list[float], b: list[float]) -> list[float]:
    return [x + y for x, y in zip(a, b)]


def _vec_scale(v: list[float], scalar: float) -> list[float]:
    return [x * scalar for x in v]


def _clip(v: list[float]) -> list[float]:
    """Clamp each component to [0.0, 1.0] — keeps preference in same space as house_vector."""
    return [max(0.0, min(1.0, x)) for x in v]


# ---------------------------------------------------------------------------
# Stats row management
# ---------------------------------------------------------------------------

def _get_or_create_stats(db: Session, user_id: int) -> UserPreferenceStats:
    stats = (
        db.query(UserPreferenceStats)
        .filter(UserPreferenceStats.user_id == user_id)
        .first()
    )
    if stats is None:
        stats = UserPreferenceStats(
            user_id=user_id,
            saved_count=0,
            clicked_count=0,
            dismissed_count=0,
        )
        db.add(stats)
        db.flush()  # assign PK without committing — caller commits
    return stats


# ---------------------------------------------------------------------------
# Preference vector computation
# ---------------------------------------------------------------------------

def _recompute_preference_vector(stats: UserPreferenceStats) -> None:
    """
    pref = 0.6 * saved_avg + 0.3 * clicked_avg - 0.1 * dismissed_avg

    Missing categories (count == 0) contribute a zero vector, so their
    weight naturally drops out without changing the formula structure.
    """
    saved_avg = (
        _vec_scale(_to_list(stats.saved_vector_sum), 1.0 / stats.saved_count)
        if stats.saved_count
        else _zero()
    )
    clicked_avg = (
        _vec_scale(_to_list(stats.clicked_vector_sum), 1.0 / stats.clicked_count)
        if stats.clicked_count
        else _zero()
    )
    dismissed_avg = (
        _vec_scale(_to_list(stats.dismissed_vector_sum), 1.0 / stats.dismissed_count)
        if stats.dismissed_count
        else _zero()
    )

    pref = _vec_add(
        _vec_add(
            _vec_scale(saved_avg, 0.6),
            _vec_scale(clicked_avg, 0.3),
        ),
        _vec_scale(dismissed_avg, -0.1),
    )

    stats.preference_vector = _clip(pref)


# ---------------------------------------------------------------------------
# Public entry point
# ---------------------------------------------------------------------------

def update_preferences(
    db: Session,
    user_id: int,
    house: House,
    action_type: ActionType,
) -> None:
    """Update running vector sums and recompute the preference vector.

    Called after every interaction log is written. Uses the house's
    already-normalized house_vector (same [0,1] min-max space) so no
    additional normalization is required.
    """
    if house.house_vector is None:
        return  # house has no vector yet — skip preference update

    hvec = _to_list(house.house_vector)
    stats = _get_or_create_stats(db, user_id)

    if action_type == ActionType.SAVE:
        stats.saved_vector_sum = _vec_add(_to_list(stats.saved_vector_sum), hvec)
        stats.saved_count = (stats.saved_count or 0) + 1

    elif action_type == ActionType.CLICK:
        stats.clicked_vector_sum = _vec_add(_to_list(stats.clicked_vector_sum), hvec)
        stats.clicked_count = (stats.clicked_count or 0) + 1

    elif action_type == ActionType.DISMISS:
        stats.dismissed_vector_sum = _vec_add(_to_list(stats.dismissed_vector_sum), hvec)
        stats.dismissed_count = (stats.dismissed_count or 0) + 1

    _recompute_preference_vector(stats)
    db.commit()
