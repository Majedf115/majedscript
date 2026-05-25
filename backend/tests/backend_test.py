"""
Cannabis Cartel OS - Backend API tests.
Covers auth, plants, factories, market, stats, inventory, notifications, trades, config.
"""
import os
import uuid
import time
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://harvest-hub-599.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "admin@cartel.com"
ADMIN_PASSWORD = "admin123"


# ---------- helpers ----------
def _register(email, password="testpass123", name="Test User"):
    return requests.post(f"{API}/auth/register", json={"email": email, "password": password, "name": name}, timeout=20)


def _login(email, password):
    return requests.post(f"{API}/auth/login", json={"email": email, "password": password}, timeout=20)


def _auth_headers(token):
    return {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}


# ---------- fixtures ----------
@pytest.fixture(scope="module")
def admin_token():
    r = _login(ADMIN_EMAIL, ADMIN_PASSWORD)
    assert r.status_code == 200, f"admin login failed: {r.status_code} {r.text}"
    data = r.json()
    assert "token" in data and "user" in data
    return data["token"]


@pytest.fixture(scope="module")
def user_a():
    email = f"test_a_{uuid.uuid4().hex[:8]}@example.com"
    r = _register(email, "passw0rd!", "User A")
    assert r.status_code == 200, f"register A failed: {r.status_code} {r.text}"
    d = r.json()
    return {"email": email, "token": d["token"], "user": d["user"]}


@pytest.fixture(scope="module")
def user_b():
    email = f"test_b_{uuid.uuid4().hex[:8]}@example.com"
    r = _register(email, "passw0rd!", "User B")
    assert r.status_code == 200, f"register B failed: {r.status_code} {r.text}"
    d = r.json()
    return {"email": email, "token": d["token"], "user": d["user"]}


# ---------- AUTH ----------
class TestAuth:
    def test_health(self):
        r = requests.get(f"{API}/", timeout=10)
        assert r.status_code == 200
        assert r.json().get("status") == "ok"

    def test_unauth_rejected(self):
        r = requests.get(f"{API}/auth/me", timeout=10)
        assert r.status_code == 401

    def test_admin_login_success(self, admin_token):
        assert isinstance(admin_token, str) and len(admin_token) > 20

    def test_admin_login_wrong_password(self):
        r = _login(ADMIN_EMAIL, "wrong")
        assert r.status_code == 401

    def test_register_creates_user(self, user_a):
        u = user_a["user"]
        assert u["email"] == user_a["email"]
        assert u["money"] == 5000
        assert u["xp"] == 0
        assert u["level"] == 1
        assert "id" in u and "citizenid" in u

    def test_register_duplicate_rejected(self, user_a):
        r = _register(user_a["email"])
        assert r.status_code == 400

    def test_me_returns_user(self, user_a):
        r = requests.get(f"{API}/auth/me", headers=_auth_headers(user_a["token"]), timeout=10)
        assert r.status_code == 200
        assert r.json()["email"] == user_a["email"]
        assert "password_hash" not in r.json()


# ---------- PLANTS ----------
class TestPlants:
    def test_get_plants_seeded(self, user_a):
        r = requests.get(f"{API}/plants", headers=_auth_headers(user_a["token"]), timeout=10)
        assert r.status_code == 200
        plants = r.json()
        assert isinstance(plants, list) and len(plants) == 4
        p = plants[0]
        for f in ["id", "user_id", "strain", "water", "health", "growth", "has_insects",
                  "planted_at", "last_watered_at"]:
            assert f in p, f"missing field {f}"

    def test_water_plant(self, user_a):
        r = requests.get(f"{API}/plants", headers=_auth_headers(user_a["token"]), timeout=10)
        plant_id = r.json()[0]["id"]
        r2 = requests.post(f"{API}/plants/{plant_id}/water", headers=_auth_headers(user_a["token"]), timeout=10)
        assert r2.status_code == 200
        # verify water=100
        r3 = requests.get(f"{API}/plants", headers=_auth_headers(user_a["token"]), timeout=10)
        target = next(p for p in r3.json() if p["id"] == plant_id)
        assert target["water"] == 100

    def test_harvest_unripe_rejected(self, user_a):
        r = requests.get(f"{API}/plants", headers=_auth_headers(user_a["token"]), timeout=10)
        unripe = next((p for p in r.json() if p["growth"] < 100), None)
        if unripe is None:
            pytest.skip("no unripe plant available")
        r2 = requests.post(f"{API}/plants/{unripe['id']}/harvest",
                           headers=_auth_headers(user_a["token"]), timeout=10)
        assert r2.status_code == 400

    def test_treat_no_insects_rejected(self, user_a):
        r = requests.get(f"{API}/plants", headers=_auth_headers(user_a["token"]), timeout=10)
        clean = next((p for p in r.json() if not p.get("has_insects")), None)
        if clean is None:
            pytest.skip("all plants have insects")
        r2 = requests.post(f"{API}/plants/{clean['id']}/treat",
                           headers=_auth_headers(user_a["token"]), timeout=10)
        assert r2.status_code == 400
        assert "حشرات" in r2.json().get("detail", "")

    def test_treat_with_insects(self, user_b):
        # Force insects on a plant via fresh user b
        r = requests.get(f"{API}/plants", headers=_auth_headers(user_b["token"]), timeout=10)
        infected = next((p for p in r.json() if p.get("has_insects")), None)
        if infected is None:
            pytest.skip("no infected plant available - random")
        r2 = requests.post(f"{API}/plants/{infected['id']}/treat",
                           headers=_auth_headers(user_b["token"]), timeout=10)
        assert r2.status_code == 200

    def test_harvest_ripe_with_admin(self, admin_token):
        # admin has plants that may be ripe due to time elapsed; try water to force ripe via direct test
        # We'll instead grab any plant and check if status is correct (harvest flow).
        r = requests.get(f"{API}/plants", headers=_auth_headers(admin_token), timeout=10)
        plants = r.json()
        ripe = next((p for p in plants if p["growth"] >= 100), None)
        if ripe is None:
            pytest.skip("no ripe plant; covered by unripe-reject test")
        count_before = len(plants)
        r2 = requests.post(f"{API}/plants/{ripe['id']}/harvest",
                           headers=_auth_headers(admin_token), timeout=10)
        assert r2.status_code == 200
        body = r2.json()
        assert "yield" in body and "item" in body
        # verify replacement created => count unchanged
        r3 = requests.get(f"{API}/plants", headers=_auth_headers(admin_token), timeout=10)
        assert len(r3.json()) == count_before


# ---------- FACTORIES ----------
class TestFactories:
    def test_get_factories(self, user_a):
        r = requests.get(f"{API}/factories", headers=_auth_headers(user_a["token"]), timeout=10)
        assert r.status_code == 200
        d = r.json()
        assert "factories" in d and len(d["factories"]) == 2
        assert "recipes" in d and len(d["recipes"]) == 6
        assert d["tax_percent"] == 10
        assert "queue" in d["factories"][0]

    def test_craft_valid(self, user_a):
        # user_a has rolling_paper:10, regular_buds:10 enough for "joint" recipe
        r = requests.post(f"{API}/factories/craft",
                          headers=_auth_headers(user_a["token"]),
                          json={"recipe_id": "joint", "factory_id": "factory_1"},
                          timeout=10)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["ok"] is True
        assert "job" in d
        assert "tax_paid" in d
        assert d["tax_paid"] >= 0

    def test_craft_missing_materials(self, user_a):
        # hash_bar requires hash:5 - user_a doesn't have hash
        r = requests.post(f"{API}/factories/craft",
                          headers=_auth_headers(user_a["token"]),
                          json={"recipe_id": "hash_bar", "factory_id": "factory_1"},
                          timeout=10)
        assert r.status_code == 400
        assert "مواد خام غير كافية" in r.json().get("detail", "")

    def test_craft_invalid_recipe(self, user_a):
        r = requests.post(f"{API}/factories/craft",
                          headers=_auth_headers(user_a["token"]),
                          json={"recipe_id": "nope", "factory_id": "factory_1"},
                          timeout=10)
        assert r.status_code == 404


# ---------- MARKET ----------
class TestMarket:
    def test_get_market(self, user_a):
        r = requests.get(f"{API}/market", headers=_auth_headers(user_a["token"]), timeout=10)
        assert r.status_code == 200
        d = r.json()
        assert "items" in d and len(d["items"]) == 9
        for it in d["items"]:
            assert "current_price" in it
            assert "change_pct" in it
            assert "history" in it
        assert "next_update_at" in d

    def test_sell_to_market(self, user_a):
        # user_a has regular_buds in starter inventory
        inv0 = requests.get(f"{API}/inventory", headers=_auth_headers(user_a["token"])).json()["items"]
        have = inv0.get("regular_buds", 0)
        if have < 2:
            pytest.skip("not enough regular_buds")
        r = requests.post(f"{API}/market/sell",
                          headers=_auth_headers(user_a["token"]),
                          json={"item": "regular_buds", "qty": 2}, timeout=10)
        assert r.status_code == 200
        d = r.json()
        assert d["earned"] > 0
        # verify inventory decreased
        inv1 = requests.get(f"{API}/inventory", headers=_auth_headers(user_a["token"])).json()["items"]
        assert inv1.get("regular_buds", 0) == have - 2

    def test_sell_insufficient(self, user_a):
        r = requests.post(f"{API}/market/sell",
                          headers=_auth_headers(user_a["token"]),
                          json={"item": "hash_bar", "qty": 9999}, timeout=10)
        assert r.status_code == 400


# ---------- STATS / INVENTORY ----------
class TestStatsInventory:
    def test_get_stats(self, user_a):
        r = requests.get(f"{API}/stats", headers=_auth_headers(user_a["token"]), timeout=10)
        assert r.status_code == 200
        d = r.json()
        for k in ["level", "xp", "progress_pct", "total_harvested", "total_crafted",
                  "total_sold", "taxes_paid", "money_earned", "money"]:
            assert k in d, f"missing stat {k}"

    def test_get_inventory_starter(self, user_b):
        r = requests.get(f"{API}/inventory", headers=_auth_headers(user_b["token"]), timeout=10)
        assert r.status_code == 200
        items = r.json()["items"]
        for k in ["regular_buds", "premium_buds", "kush_buds", "rolling_paper", "chemical_solvent"]:
            assert k in items, f"starter item missing: {k}"


# ---------- NOTIFICATIONS ----------
class TestNotifications:
    def test_list_notifications(self, user_a):
        r = requests.get(f"{API}/notifications", headers=_auth_headers(user_a["token"]), timeout=10)
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_mark_read(self, user_a):
        r = requests.post(f"{API}/notifications/mark-read", headers=_auth_headers(user_a["token"]), timeout=10)
        assert r.status_code == 200
        assert r.json()["ok"] is True
        # verify all read
        r2 = requests.get(f"{API}/notifications", headers=_auth_headers(user_a["token"]), timeout=10)
        notifs = r2.json()
        assert all(n.get("read") for n in notifs)


# ---------- TRADES ----------
class TestTrades:
    def test_list_trades(self, user_a):
        r = requests.get(f"{API}/trades", headers=_auth_headers(user_a["token"]), timeout=10)
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_create_cancel_trade(self, user_b):
        # Get inventory first
        inv0 = requests.get(f"{API}/inventory", headers=_auth_headers(user_b["token"])).json()["items"]
        if inv0.get("rolling_paper", 0) < 2:
            pytest.skip("no rolling_paper")
        r = requests.post(f"{API}/trades", headers=_auth_headers(user_b["token"]),
                          json={"item": "rolling_paper", "qty": 2, "price": 100}, timeout=10)
        assert r.status_code == 200, r.text
        trade_id = r.json()["id"]
        # verify inventory decreased
        inv1 = requests.get(f"{API}/inventory", headers=_auth_headers(user_b["token"])).json()["items"]
        assert inv1.get("rolling_paper", 0) == inv0.get("rolling_paper", 0) - 2
        # cancel
        r2 = requests.post(f"{API}/trades/{trade_id}/cancel", headers=_auth_headers(user_b["token"]), timeout=10)
        assert r2.status_code == 200
        # verify returned
        inv2 = requests.get(f"{API}/inventory", headers=_auth_headers(user_b["token"])).json()["items"]
        assert inv2.get("rolling_paper", 0) == inv0.get("rolling_paper", 0)

    def test_buy_trade_two_users(self, user_a, user_b):
        # user_a posts a trade
        inv_a0 = requests.get(f"{API}/inventory", headers=_auth_headers(user_a["token"])).json()["items"]
        if inv_a0.get("premium_buds", 0) < 1:
            pytest.skip("no premium_buds in user_a")
        price = 200
        r = requests.post(f"{API}/trades", headers=_auth_headers(user_a["token"]),
                          json={"item": "premium_buds", "qty": 1, "price": price}, timeout=10)
        assert r.status_code == 200, r.text
        trade_id = r.json()["id"]

        # user_b buys
        me_b_before = requests.get(f"{API}/auth/me", headers=_auth_headers(user_b["token"])).json()
        money_b_before = me_b_before["money"]
        me_a_before = requests.get(f"{API}/auth/me", headers=_auth_headers(user_a["token"])).json()
        money_a_before = me_a_before["money"]
        inv_b_before = requests.get(f"{API}/inventory", headers=_auth_headers(user_b["token"])).json()["items"]

        r2 = requests.post(f"{API}/trades/{trade_id}/buy", headers=_auth_headers(user_b["token"]), timeout=10)
        assert r2.status_code == 200, r2.text

        me_b_after = requests.get(f"{API}/auth/me", headers=_auth_headers(user_b["token"])).json()
        me_a_after = requests.get(f"{API}/auth/me", headers=_auth_headers(user_a["token"])).json()
        inv_b_after = requests.get(f"{API}/inventory", headers=_auth_headers(user_b["token"])).json()["items"]

        assert me_b_after["money"] == money_b_before - price
        assert me_a_after["money"] == money_a_before + price
        assert inv_b_after.get("premium_buds", 0) == inv_b_before.get("premium_buds", 0) + 1

    def test_buy_own_trade_rejected(self, user_a):
        inv = requests.get(f"{API}/inventory", headers=_auth_headers(user_a["token"])).json()["items"]
        if inv.get("rolling_paper", 0) < 1:
            pytest.skip("no rolling_paper")
        r = requests.post(f"{API}/trades", headers=_auth_headers(user_a["token"]),
                          json={"item": "rolling_paper", "qty": 1, "price": 50}, timeout=10)
        trade_id = r.json()["id"]
        r2 = requests.post(f"{API}/trades/{trade_id}/buy", headers=_auth_headers(user_a["token"]), timeout=10)
        assert r2.status_code == 400
        # cleanup
        requests.post(f"{API}/trades/{trade_id}/cancel", headers=_auth_headers(user_a["token"]), timeout=10)


# ---------- CONFIG ----------
class TestConfig:
    def test_get_config(self, user_a):
        r = requests.get(f"{API}/config", headers=_auth_headers(user_a["token"]), timeout=10)
        assert r.status_code == 200
        d = r.json()
        assert len(d["factories"]) == 2
        assert len(d["recipes"]) == 6
        assert len(d["market_items"]) == 9
        assert d["tax_percent"] == 10
