from sqlalchemy import func
from sqlalchemy.orm import Session
from app.models.models import House

FEATURES = [
    'price',
    'sqft',
    'bedrooms',
    'bathrooms',
    'school_score',
    'walkability_score',
    'crime_score',
]


def _get_feature_bounds(db: Session) -> dict[str, tuple[float, float]]:
    """Query global min/max for each feature across all houses."""
    agg_cols = []
    for f in FEATURES:
        col = getattr(House, f)
        agg_cols += [func.min(col), func.max(col)]

    row = db.query(*agg_cols).one()

    bounds = {}
    for i, f in enumerate(FEATURES):
        lo = row[i * 2]
        hi = row[i * 2 + 1]
        bounds[f] = (float(lo) if lo is not None else 0.0,
                     float(hi) if hi is not None else 0.0)
    return bounds


def _normalize(value, lo: float, hi: float) -> float:
    if value is None:
        return 0.5          # neutral for missing data
    if lo == hi:
        return 0.0          # no spread — all values the same
    return max(0.0, min(1.0, (float(value) - lo) / (hi - lo)))


def compute_house_vector(db: Session, house: House) -> list[float]:
    """Compute the 7-dim normalized vector for a single house using global bounds."""
    bounds = _get_feature_bounds(db)
    return [_normalize(getattr(house, f), *bounds[f]) for f in FEATURES]


def recompute_all_vectors(db: Session) -> None:
    """Recompute house_vector for every house in the table.

    Must be called after any insert/update that changes numerical features,
    because global min-max bounds shift when the dataset changes.
    """
    bounds = _get_feature_bounds(db)
    houses = db.query(House).all()
    for h in houses:
        h.house_vector = [_normalize(getattr(h, f), *bounds[f]) for f in FEATURES]
    db.commit()
