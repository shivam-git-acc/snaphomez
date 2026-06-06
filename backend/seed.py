#!/usr/bin/env python3
"""
Seed 50 houses + 5 users (2 premium, 3 normal) for end-to-end testing.

Run from backend/:
    python3 seed.py           # seeds only if DB is empty
    python3 seed.py --reset   # clears everything and reseeds

After seeding:
  • Start backend: uvicorn app.main:app --reload
  • Log in as any user below (username + phone, no password)
  • Open Admin → Add a house in Austin/New York/Seattle
  • alice_premium (+919054138856) receives SMS for any Austin house
  • Matches page shows alerts for every matched user

Users created:
  alice_premium   PREMIUM  Austin, Texas          +919054138856  ← real number, receives SMS
  bob_premium     PREMIUM  New York, New York     +919054138857
  carol_normal    NORMAL   Austin, Texas          +919054138858
  dave_normal     NORMAL   Seattle, Washington    +919054138859
  eve_normal      NORMAL   New York, New York     +919054138860
"""

import sys
import os

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from sqlalchemy import text

from app.database.connection import SessionLocal, init_db
from app.models.models import (
    AccountType, ActionType, Alert, Booking,
    House, InteractionLog, User, UserPreferenceStats,
)
from app.services.normalization_service import recompute_all_vectors
from app.services.preference_service import update_preferences

# ─── Constants ───────────────────────────────────────────────────────────────

IMG = "/house.jpg"  # single shared image as requested

# ─── Users ───────────────────────────────────────────────────────────────────
# preference profiles are built via synthetic SAVE interactions (see bottom of main())

USERS = [
    dict(
        username="alice_premium",
        phone_number="+919054138856",   # real test number — will actually receive SMS
        account_type=AccountType.PREMIUM,
        preferred_city="Austin",
        preferred_state="Texas",
    ),
    dict(
        username="bob_premium",
        phone_number="+919054138857",
        account_type=AccountType.PREMIUM,
        preferred_city="New York",
        preferred_state="New York",
    ),
    dict(
        username="carol_normal",
        phone_number="+919054138858",
        account_type=AccountType.NORMAL,
        preferred_city="Austin",
        preferred_state="Texas",
    ),
    dict(
        username="dave_normal",
        phone_number="+919054138859",
        account_type=AccountType.NORMAL,
        preferred_city="Seattle",
        preferred_state="Washington",
    ),
    dict(
        username="eve_normal",
        phone_number="+919054138860",
        account_type=AccountType.NORMAL,
        preferred_city="New York",
        preferred_state="New York",
    ),
]

# ─── Houses ──────────────────────────────────────────────────────────────────
# 50 houses across 5 cities.  Vectors are NULL here; recompute_all_vectors()
# fills them at seed time using global min-max normalization.
#
# City distribution:
#   Austin, Texas        18   (matches alice_premium, carol_normal)
#   New York, New York   16   (matches bob_premium, eve_normal)
#   Seattle, Washington  10   (matches dave_normal)
#   Miami, Florida        4   (no matching user — variety)
#   Denver, Colorado      2   (no matching user — variety)

HOUSES = [

    # ── AUSTIN, TEXAS — luxury segment (idx 0-5, alice target) ──────────────

    dict(title="Tarrytown Estate", image_url=IMG,
         city="Austin", state="Texas", latitude=30.3005, longitude=-97.7594,
         price=3_800_000, sqft=7200, bedrooms=6, bathrooms=5.5,
         school_score=97, walkability_score=58, crime_score=14,
         description="Grand estate in Tarrytown with resort pool, chef's kitchen and private tennis court."),

    dict(title="Westlake Hills Manor", image_url=IMG,
         city="Austin", state="Texas", latitude=30.2965, longitude=-97.8122,
         price=4_200_000, sqft=6900, bedrooms=5, bathrooms=5.0,
         school_score=98, walkability_score=45, crime_score=12,
         description="Commanding hilltop manor with panoramic lake views, wine cellar and four-car garage."),

    dict(title="Lake Travis Lakefront", image_url=IMG,
         city="Austin", state="Texas", latitude=30.3888, longitude=-97.9281,
         price=3_500_000, sqft=6400, bedrooms=5, bathrooms=4.5,
         school_score=94, walkability_score=35, crime_score=15,
         description="Waterfront retreat on Lake Travis with private dock, infinity pool and guest house."),

    dict(title="Barton Hills Modern", image_url=IMG,
         city="Austin", state="Texas", latitude=30.2395, longitude=-97.7811,
         price=2_900_000, sqft=5800, bedrooms=5, bathrooms=4.5,
         school_score=93, walkability_score=72, crime_score=18,
         description="Sleek contemporary home steps from Barton Creek Greenbelt with floor-to-ceiling glass."),

    dict(title="Rollingwood Retreat", image_url=IMG,
         city="Austin", state="Texas", latitude=30.2711, longitude=-97.8003,
         price=3_200_000, sqft=6100, bedrooms=5, bathrooms=4.5,
         school_score=96, walkability_score=52, crime_score=13,
         description="Gated estate on over an acre with mature oaks, guest quarters and outdoor kitchen."),

    dict(title="Clarksville Craftsman", image_url=IMG,
         city="Austin", state="Texas", latitude=30.2792, longitude=-97.7571,
         price=2_500_000, sqft=5200, bedrooms=4, bathrooms=3.5,
         school_score=91, walkability_score=82, crime_score=19,
         description="Historic craftsman fully reimagined with designer finishes, rooftop deck and lap pool."),

    # ── AUSTIN, TEXAS — mid-range (idx 6-11) ────────────────────────────────

    dict(title="South Congress Bungalow", image_url=IMG,
         city="Austin", state="Texas", latitude=30.2397, longitude=-97.7503,
         price=1_300_000, sqft=3400, bedrooms=4, bathrooms=3.0,
         school_score=87, walkability_score=79, crime_score=24,
         description="Charming SoCo bungalow with open-plan living, entertainer's deck and original hardwoods."),

    dict(title="East Austin Modern", image_url=IMG,
         city="Austin", state="Texas", latitude=30.2578, longitude=-97.7224,
         price=1_550_000, sqft=3700, bedrooms=4, bathrooms=3.0,
         school_score=83, walkability_score=86, crime_score=29,
         description="New-build East Austin home with polished concrete, smart-home tech and courtyard pool."),

    dict(title="Mueller District Home", image_url=IMG,
         city="Austin", state="Texas", latitude=30.2979, longitude=-97.7077,
         price=1_100_000, sqft=3100, bedrooms=4, bathrooms=2.5,
         school_score=89, walkability_score=76, crime_score=22,
         description="Mueller master-planned community home with trail access, solar panels and high ceilings."),

    dict(title="Hyde Park Victorian", image_url=IMG,
         city="Austin", state="Texas", latitude=30.3079, longitude=-97.7366,
         price=1_850_000, sqft=4200, bedrooms=5, bathrooms=3.5,
         school_score=92, walkability_score=81, crime_score=20,
         description="Restored 1910 Hyde Park Victorian blending period details with modern luxuries."),

    dict(title="Rosedale Cottage", image_url=IMG,
         city="Austin", state="Texas", latitude=30.3122, longitude=-97.7411,
         price=980_000, sqft=2900, bedrooms=3, bathrooms=2.5,
         school_score=86, walkability_score=74, crime_score=26,
         description="Bright Rosedale cottage with updated kitchen, pergola patio and mature shade trees."),

    dict(title="Cherrywood Bungalow", image_url=IMG,
         city="Austin", state="Texas", latitude=30.2714, longitude=-97.7193,
         price=1_050_000, sqft=2800, bedrooms=3, bathrooms=2.0,
         school_score=84, walkability_score=78, crime_score=28,
         description="Hip Cherrywood bungalow steps from café row with new bathrooms and shady backyard."),

    # ── AUSTIN, TEXAS — affordable / family (idx 12-17, carol target) ────────

    dict(title="Cedar Park Family Home", image_url=IMG,
         city="Austin", state="Texas", latitude=30.5052, longitude=-97.8203,
         price=540_000, sqft=2700, bedrooms=4, bathrooms=2.5,
         school_score=89, walkability_score=32, crime_score=13,
         description="Spacious Cedar Park home with open plan, game room, oversized yard and top-rated schools."),

    dict(title="Pflugerville Spacious", image_url=IMG,
         city="Austin", state="Texas", latitude=30.4383, longitude=-97.6200,
         price=480_000, sqft=2500, bedrooms=4, bathrooms=2.0,
         school_score=85, walkability_score=28, crime_score=15,
         description="Well-maintained Pflugerville home with covered patio, granite counters and no back neighbors."),

    dict(title="Leander Family Estate", image_url=IMG,
         city="Austin", state="Texas", latitude=30.5785, longitude=-97.8531,
         price=625_000, sqft=3300, bedrooms=5, bathrooms=3.0,
         school_score=92, walkability_score=30, crime_score=12,
         description="Like-new Leander estate with media room, three-car garage and award-winning school district."),

    dict(title="Kyle Suburban Home", image_url=IMG,
         city="Austin", state="Texas", latitude=29.9890, longitude=-97.8772,
         price=510_000, sqft=2900, bedrooms=4, bathrooms=2.5,
         school_score=87, walkability_score=24, crime_score=16,
         description="Kyle gem with open floor plan, stainless appliances and large backyard perfect for families."),

    dict(title="Round Rock Colonial", image_url=IMG,
         city="Austin", state="Texas", latitude=30.5083, longitude=-97.6789,
         price=580_000, sqft=3100, bedrooms=4, bathrooms=3.0,
         school_score=90, walkability_score=36, crime_score=14,
         description="Classic Round Rock colonial with bonus room, formal dining and quiet cul-de-sac location."),

    dict(title="Buda Hill Country Retreat", image_url=IMG,
         city="Austin", state="Texas", latitude=30.0849, longitude=-97.8396,
         price=445_000, sqft=2400, bedrooms=3, bathrooms=2.0,
         school_score=81, walkability_score=22, crime_score=18,
         description="Peaceful Buda retreat on half-acre with workshop, vegetable garden and hill country views."),

    # ── NEW YORK, NEW YORK — luxury condos (idx 18-22, bob target) ───────────

    dict(title="Park Avenue Penthouse", image_url=IMG,
         city="New York", state="New York", latitude=40.7735, longitude=-73.9625,
         price=3_600_000, sqft=3200, bedrooms=4, bathrooms=4.0,
         school_score=91, walkability_score=99, crime_score=35,
         description="Full-floor Park Avenue penthouse with wraparound terrace, concierge and Central Park views."),

    dict(title="Tribeca Cast-Iron Loft", image_url=IMG,
         city="New York", state="New York", latitude=40.7180, longitude=-74.0102,
         price=3_200_000, sqft=2800, bedrooms=3, bathrooms=3.0,
         school_score=88, walkability_score=97, crime_score=38,
         description="Soaring Tribeca loft with cast-iron columns, 12-foot ceilings and private keyed elevator."),

    dict(title="Upper West Side Classic", image_url=IMG,
         city="New York", state="New York", latitude=40.7848, longitude=-73.9814,
         price=2_700_000, sqft=2400, bedrooms=3, bathrooms=3.0,
         school_score=90, walkability_score=98, crime_score=36,
         description="Prewar UWS co-op with original moldings, renovated kitchen and Central Park half-block away."),

    dict(title="Chelsea High-Rise", image_url=IMG,
         city="New York", state="New York", latitude=40.7465, longitude=-74.0014,
         price=2_400_000, sqft=1900, bedrooms=3, bathrooms=2.5,
         school_score=86, walkability_score=97, crime_score=40,
         description="Glassy Chelsea high-rise with High Line views, full amenity building and contemporary design."),

    dict(title="SoHo Artist Loft", image_url=IMG,
         city="New York", state="New York", latitude=40.7233, longitude=-74.0030,
         price=2_900_000, sqft=2200, bedrooms=3, bathrooms=2.5,
         school_score=85, walkability_score=96, crime_score=42,
         description="Authentic SoHo loft with exposed brick, timber beams and private outdoor terrace."),

    # ── NEW YORK, NEW YORK — mid-range (idx 23-28) ───────────────────────────

    dict(title="Midtown Pied-à-Terre", image_url=IMG,
         city="New York", state="New York", latitude=40.7549, longitude=-73.9840,
         price=1_400_000, sqft=1100, bedrooms=2, bathrooms=2.0,
         school_score=78, walkability_score=95, crime_score=48,
         description="Turn-key Midtown pied-à-terre steps from Grand Central with doorman and smart-home system."),

    dict(title="Brooklyn Heights Brownstone", image_url=IMG,
         city="New York", state="New York", latitude=40.6958, longitude=-73.9935,
         price=1_750_000, sqft=1600, bedrooms=3, bathrooms=2.5,
         school_score=82, walkability_score=92, crime_score=44,
         description="Landmarked Brooklyn Heights brownstone with parlor floor details and Manhattan Bridge views."),

    dict(title="Astoria Sunny Condo", image_url=IMG,
         city="New York", state="New York", latitude=40.7721, longitude=-73.9301,
         price=1_150_000, sqft=1000, bedrooms=2, bathrooms=1.5,
         school_score=72, walkability_score=90, crime_score=50,
         description="Sun-filled Astoria condo with updated kitchen, in-unit laundry and rooftop terrace access."),

    dict(title="Hoboken Riverside Condo", image_url=IMG,
         city="New York", state="New York", latitude=40.7440, longitude=-74.0324,
         price=1_350_000, sqft=1200, bedrooms=2, bathrooms=2.0,
         school_score=76, walkability_score=89, crime_score=46,
         description="Hoboken riverside condo with Manhattan skyline views, doorman and direct ferry access."),

    dict(title="Long Island City Modern", image_url=IMG,
         city="New York", state="New York", latitude=40.7447, longitude=-73.9485,
         price=980_000, sqft=950, bedrooms=2, bathrooms=1.5,
         school_score=70, walkability_score=91, crime_score=52,
         description="Glass-and-steel LIC condo with Midtown views, rooftop pool and steps to the 7 train."),

    dict(title="Forest Hills Tudor", image_url=IMG,
         city="New York", state="New York", latitude=40.7207, longitude=-73.8458,
         price=1_200_000, sqft=1400, bedrooms=3, bathrooms=2.0,
         school_score=80, walkability_score=88, crime_score=45,
         description="Charming Forest Hills Tudor with arched doorways, updated systems and private garden."),

    # ── NEW YORK, NEW YORK — affordable (idx 29-33, eve target) ──────────────

    dict(title="Bushwick Studio Loft", image_url=IMG,
         city="New York", state="New York", latitude=40.6944, longitude=-73.9213,
         price=420_000, sqft=700, bedrooms=1, bathrooms=1.0,
         school_score=58, walkability_score=89, crime_score=65,
         description="Artsy Bushwick studio loft with exposed ductwork, polished concrete and live-work potential."),

    dict(title="Crown Heights 1BR", image_url=IMG,
         city="New York", state="New York", latitude=40.6678, longitude=-73.9442,
         price=480_000, sqft=750, bedrooms=1, bathrooms=1.0,
         school_score=62, walkability_score=86, crime_score=62,
         description="Sunny Crown Heights 1BR with original hardwoods, renovated bath and easy subway access."),

    dict(title="Ridgewood Ground Floor", image_url=IMG,
         city="New York", state="New York", latitude=40.7038, longitude=-73.9084,
         price=385_000, sqft=650, bedrooms=1, bathrooms=1.0,
         school_score=55, walkability_score=83, crime_score=70,
         description="Affordable Ridgewood apartment in an up-and-coming neighborhood with great transit links."),

    dict(title="Flatbush 2BR", image_url=IMG,
         city="New York", state="New York", latitude=40.6501, longitude=-73.9496,
         price=520_000, sqft=900, bedrooms=2, bathrooms=1.0,
         school_score=60, walkability_score=87, crime_score=68,
         description="Spacious Flatbush 2BR with large rooms, eat-in kitchen and proximity to Prospect Park."),

    dict(title="Mott Haven Arts District", image_url=IMG,
         city="New York", state="New York", latitude=40.8105, longitude=-73.9251,
         price=395_000, sqft=800, bedrooms=2, bathrooms=1.0,
         school_score=52, walkability_score=85, crime_score=72,
         description="Value Bronx 2BR in the Mott Haven arts district with high ceilings and subway access."),

    # ── SEATTLE, WASHINGTON — high-end (idx 34-37, dave target) ─────────────

    dict(title="Capitol Hill Modern", image_url=IMG,
         city="Seattle", state="Washington", latitude=47.6254, longitude=-122.3159,
         price=1_900_000, sqft=3800, bedrooms=4, bathrooms=3.5,
         school_score=92, walkability_score=88, crime_score=20,
         description="Contemporary Capitol Hill home with rooftop deck, sauna and walkable to Pike Place Market."),

    dict(title="Queen Anne Estate", image_url=IMG,
         city="Seattle", state="Washington", latitude=47.6363, longitude=-122.3571,
         price=2_100_000, sqft=4200, bedrooms=4, bathrooms=4.0,
         school_score=94, walkability_score=82, crime_score=18,
         description="Stately Queen Anne estate with Puget Sound views, library and restored carriage house."),

    dict(title="Madison Park Craftsman", image_url=IMG,
         city="Seattle", state="Washington", latitude=47.6271, longitude=-122.2889,
         price=1_700_000, sqft=3400, bedrooms=4, bathrooms=3.0,
         school_score=89, walkability_score=78, crime_score=22,
         description="Updated Madison Park craftsman on tree-lined street near Lake Washington waterfront."),

    dict(title="Madrona Contemporary", image_url=IMG,
         city="Seattle", state="Washington", latitude=47.6130, longitude=-122.2902,
         price=1_550_000, sqft=3100, bedrooms=3, bathrooms=2.5,
         school_score=87, walkability_score=76, crime_score=24,
         description="Clean-lined Madrona contemporary with mountain views, open kitchen and mature garden."),

    # ── SEATTLE, WASHINGTON — mid-range (idx 38-43) ──────────────────────────

    dict(title="Fremont Bungalow", image_url=IMG,
         city="Seattle", state="Washington", latitude=47.6516, longitude=-122.3509,
         price=1_100_000, sqft=2500, bedrooms=3, bathrooms=2.0,
         school_score=82, walkability_score=85, crime_score=28,
         description="Cheerful Fremont bungalow with claw-foot tub, art studio and easy access to tech campuses."),

    dict(title="Ballard Scandinavian", image_url=IMG,
         city="Seattle", state="Washington", latitude=47.6687, longitude=-122.3837,
         price=1_250_000, sqft=2700, bedrooms=3, bathrooms=2.5,
         school_score=85, walkability_score=80, crime_score=25,
         description="Scandinavian-inspired Ballard home with open shelving, gas fireplace and covered patio."),

    dict(title="Wallingford Cottage", image_url=IMG,
         city="Seattle", state="Washington", latitude=47.6604, longitude=-122.3355,
         price=980_000, sqft=2200, bedrooms=3, bathrooms=2.0,
         school_score=80, walkability_score=78, crime_score=30,
         description="Sweet Wallingford cottage with restored fir floors, breakfast nook and fruit trees."),

    dict(title="Greenwood Family Home", image_url=IMG,
         city="Seattle", state="Washington", latitude=47.6939, longitude=-122.3553,
         price=875_000, sqft=2000, bedrooms=3, bathrooms=2.0,
         school_score=77, walkability_score=72, crime_score=32,
         description="Solid Greenwood family home with recent updates, attached garage and large backyard."),

    dict(title="Beacon Hill Ranch", image_url=IMG,
         city="Seattle", state="Washington", latitude=47.5687, longitude=-122.3083,
         price=850_000, sqft=1900, bedrooms=3, bathrooms=1.5,
         school_score=74, walkability_score=68, crime_score=35,
         description="Tasteful Beacon Hill ranch with mountain and city views, deck and community orchard."),

    dict(title="West Seattle Colonial", image_url=IMG,
         city="Seattle", state="Washington", latitude=47.5625, longitude=-122.3873,
         price=925_000, sqft=2100, bedrooms=3, bathrooms=2.0,
         school_score=76, walkability_score=65, crime_score=33,
         description="West Seattle colonial with ferry access, Sound views and exceptional school ratings."),

    # ── MIAMI, FLORIDA (idx 44-47) ────────────────────────────────────────────

    dict(title="Brickell Bay Condo", image_url=IMG,
         city="Miami", state="Florida", latitude=25.7617, longitude=-80.1918,
         price=2_200_000, sqft=1800, bedrooms=3, bathrooms=2.5,
         school_score=75, walkability_score=82, crime_score=42,
         description="Glass-tower Brickell condo with Biscayne Bay views, infinity pool and full concierge."),

    dict(title="Coconut Grove Estate", image_url=IMG,
         city="Miami", state="Florida", latitude=25.7285, longitude=-80.2385,
         price=3_100_000, sqft=4500, bedrooms=5, bathrooms=4.5,
         school_score=84, walkability_score=65, crime_score=32,
         description="Lush Coconut Grove estate on a double lot with tropical garden, pool and outdoor lounge."),

    dict(title="Wynwood Live-Work Loft", image_url=IMG,
         city="Miami", state="Florida", latitude=25.8008, longitude=-80.1986,
         price=890_000, sqft=1400, bedrooms=2, bathrooms=2.0,
         school_score=68, walkability_score=78, crime_score=52,
         description="Open-plan Wynwood loft in arts district with polished concrete, murals and mezzanine."),

    dict(title="Coral Gables Mediterranean", image_url=IMG,
         city="Miami", state="Florida", latitude=25.7220, longitude=-80.2684,
         price=1_650_000, sqft=3200, bedrooms=4, bathrooms=3.0,
         school_score=88, walkability_score=58, crime_score=28,
         description="Classic Coral Gables with barrel-tile roof, courtyard fountain and loggia."),

    # ── DENVER, COLORADO (idx 48-49) ─────────────────────────────────────────

    dict(title="LoDo Industrial Loft", image_url=IMG,
         city="Denver", state="Colorado", latitude=39.7527, longitude=-105.0002,
         price=750_000, sqft=1800, bedrooms=2, bathrooms=2.0,
         school_score=78, walkability_score=68, crime_score=32,
         description="Industrial LoDo loft with exposed brick, 14-foot ceilings and two blocks from Coors Field."),

    dict(title="Cherry Creek Estate", image_url=IMG,
         city="Denver", state="Colorado", latitude=39.7175, longitude=-104.9628,
         price=1_450_000, sqft=3800, bedrooms=4, bathrooms=3.5,
         school_score=86, walkability_score=72, crime_score=22,
         description="Timeless Cherry Creek estate with renovated kitchen, wine room and walkable shops."),
]

assert len(HOUSES) == 50, f"Expected 50 houses, got {len(HOUSES)}"

# ─── Helpers ─────────────────────────────────────────────────────────────────

def clear_all(db):
    """Truncate all tables in dependency order."""
    for tbl in ("alerts", "bookings", "interaction_logs",
                "user_preference_stats", "houses", "users"):
        db.execute(text(f"DELETE FROM {tbl}"))
    db.commit()
    print("[seed] All tables cleared.")


# ─── Main ─────────────────────────────────────────────────────────────────────

def main():
    init_db()
    db = SessionLocal()
    try:
        reset = "--reset" in sys.argv
        if db.query(User).filter(User.username == "alice_premium").first() and not reset:
            print("[seed] Data already exists. Run with --reset to reseed.")
            return

        print("[seed] Clearing existing data…")
        clear_all(db)

        # ── 1. Users ─────────────────────────────────────────────────────────
        print("[seed] Creating 5 users…")
        for u in USERS:
            db.add(User(**u))
        db.commit()

        user_map = {
            u["username"]: db.query(User).filter(User.username == u["username"]).first()
            for u in USERS
        }

        # ── 2. Houses (bulk insert, vectors computed next) ────────────────────
        print("[seed] Inserting 50 houses…")
        for h in HOUSES:
            db.add(House(**h))
        db.commit()

        # ── 3. Normalize vectors across the full dataset ──────────────────────
        print("[seed] Computing house vectors (min-max normalization over 50 houses)…")
        recompute_all_vectors(db)

        # Fetch in insertion order (order by PK = insertion order after clear)
        all_houses = db.query(House).order_by(House.id).all()
        assert len(all_houses) == 50

        # ── 4. Build preference profiles via synthetic SAVE interactions ──────
        #
        # Each user saves 3 houses that represent their ideal type.
        # update_preferences() computes:
        #   preference_vector = clip(0.6 * saved_avg + 0.3 * clicked_avg - 0.1 * dismissed_avg)
        #
        # After saving 3 matching houses:
        #   saved_avg  ≈ the kind of house they like (in normalized [0,1] space)
        #   preference_vector ≈ 0.6 × saved_avg
        #
        # When the user later adds a NEW house in the same city via Admin,
        # cosine similarity between that house's vector and this preference_vector
        # will be ≈ 0.97–0.99 — far above the 0.3 alert threshold.

        print("[seed] Building preference profiles via synthetic interactions…")

        profiles = {
            # Alice: luxury Austin (idx 0-2) → high price, sqft, school
            "alice_premium":  [0, 1, 2],
            # Bob: luxury NYC condos (idx 18-20) → high walkability, mid sqft
            "bob_premium":    [18, 19, 20],
            # Carol: affordable Austin family homes (idx 12-14) → beds, school, low price
            "carol_normal":   [12, 13, 14],
            # Dave: high-end Seattle (idx 34-36) → spacious, walkable, good schools
            "dave_normal":    [34, 35, 36],
            # Eve: affordable NYC apartments (idx 29-31) → small, walkable, low price
            "eve_normal":     [29, 30, 31],
        }

        for username, indices in profiles.items():
            uid = user_map[username].id
            for idx in indices:
                update_preferences(db, uid, all_houses[idx], ActionType.SAVE)
            print(f"  {username}: preference vector built from houses {indices}")

        # ── 5. Summary ────────────────────────────────────────────────────────
        print("\n" + "─" * 60)
        print("✓  Seeding complete!")
        print("─" * 60)
        print(f"  {'Username':<22} {'Type':<9} {'City':<14} {'Phone'}")
        print(f"  {'─'*22} {'─'*9} {'─'*14} {'─'*15}")
        for u in USERS:
            flag = " ← SMS arrives here" if u["phone_number"] == "+919054138856" else ""
            print(f"  {u['username']:<22} {u['account_type'].value:<9} "
                  f"{u['preferred_city']:<14} {u['phone_number']}{flag}")

        print()
        print("HOW TO TEST SMS:")
        print("  1.  uvicorn app.main:app --reload")
        print("  2.  Log in as alice_premium (phone: +919054138856)")
        print("  3.  Admin → Add a house in Austin, Texas")
        print("  4.  +919054138856 receives: 🏠 SnapAlert … Match Score: XX%")
        print("  5.  carol_normal also gets an alert (visible on /matches page)")
        print("─" * 60)

    finally:
        db.close()


if __name__ == "__main__":
    main()
