from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import uuid
import random
import logging
import bcrypt
import jwt
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Dict, Any

from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response
from fastapi.responses import JSONResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr, ConfigDict

# ====================================================================
# CONFIGURATION
# ====================================================================
JWT_ALGORITHM = "HS256"
JWT_SECRET = os.environ["JWT_SECRET"]

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

# ====================================================================
# STATIC CONFIG: RECIPES, FACTORIES, MARKET ITEMS
# ====================================================================
RECIPES = [
    {
        "id": "hash_piece",
        "name_ar": "قطعة هاشيش",
        "name_en": "Hash Piece",
        "icon": "leaf",
        "output_item": "hash",
        "output_qty": 1,
        "required_items": {"regular_buds": 5},
        "processing_seconds": 60,
        "xp_reward": 15,
    },
    {
        "id": "premium_hash",
        "name_ar": "هاشيش ممتاز",
        "name_en": "Premium Hash",
        "icon": "sparkles",
        "output_item": "premium_hash",
        "output_qty": 1,
        "required_items": {"premium_buds": 4},
        "processing_seconds": 90,
        "xp_reward": 30,
    },
    {
        "id": "hash_oil",
        "name_ar": "زيت هاشيش",
        "name_en": "Hash Oil",
        "icon": "flask",
        "output_item": "hash_oil",
        "output_qty": 1,
        "required_items": {"regular_buds": 3, "chemical_solvent": 1},
        "processing_seconds": 120,
        "xp_reward": 40,
    },
    {
        "id": "joint",
        "name_ar": "سيجارة قنب",
        "name_en": "Cannabis Joint",
        "icon": "cigarette",
        "output_item": "joint",
        "output_qty": 1,
        "required_items": {"regular_buds": 2, "rolling_paper": 1},
        "processing_seconds": 30,
        "xp_reward": 8,
    },
    {
        "id": "kush_joint",
        "name_ar": "سيجارة كوش",
        "name_en": "Kush Joint",
        "icon": "cigarette",
        "output_item": "kush_joint",
        "output_qty": 1,
        "required_items": {"kush_buds": 2, "rolling_paper": 1},
        "processing_seconds": 45,
        "xp_reward": 18,
    },
    {
        "id": "hash_bar",
        "name_ar": "قالب هاشيش كبير",
        "name_en": "Large Hash Bar",
        "icon": "package",
        "output_item": "hash_bar",
        "output_qty": 1,
        "required_items": {"hash": 5},
        "processing_seconds": 180,
        "xp_reward": 75,
    },
]

FACTORIES = [
    {
        "id": "factory_1",
        "name": "مصنع الميناء",
        "name_en": "Harbor Lab",
        "coords": {"x": -1158.42, "y": -1521.86, "z": 10.63},
        "map_coords": {"x": 28, "y": 80},  # percentage on map
    },
    {
        "id": "factory_2",
        "name": "مصنع الجبل",
        "name_en": "Mountain Lab",
        "coords": {"x": 2447.87, "y": 4969.21, "z": 47.84},
        "map_coords": {"x": 78, "y": 18},
    },
]

MARKET_ITEMS = [
    {"id": "regular_buds", "name_ar": "براعم عادية", "base_price": 50},
    {"id": "premium_buds", "name_ar": "براعم ممتازة", "base_price": 120},
    {"id": "kush_buds", "name_ar": "براعم كوش", "base_price": 180},
    {"id": "hash", "name_ar": "قطعة هاشيش", "base_price": 320},
    {"id": "premium_hash", "name_ar": "هاشيش ممتاز", "base_price": 600},
    {"id": "hash_oil", "name_ar": "زيت هاشيش", "base_price": 750},
    {"id": "joint", "name_ar": "سيجارة قنب", "base_price": 140},
    {"id": "kush_joint", "name_ar": "سيجارة كوش", "base_price": 280},
    {"id": "hash_bar", "name_ar": "قالب هاشيش كبير", "base_price": 2200},
]

TAX_PERCENT = 10  # 10% factory tax

# ====================================================================
# UTILITIES
# ====================================================================
def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def iso(dt: datetime) -> str:
    return dt.isoformat()


def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))


def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": now_utc() + timedelta(days=7),
        "type": "access",
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def xp_to_level(xp: int) -> int:
    return 1 + xp // 200


def xp_for_next_level(xp: int) -> int:
    return (xp_to_level(xp)) * 200


# ====================================================================
# MODELS
# ====================================================================
class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=4)
    name: str = Field(min_length=1)


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    email: str
    name: str
    citizenid: str
    money: int
    xp: int
    level: int


class PlantOut(BaseModel):
    id: str
    user_id: str
    name: str
    strain: str
    water: int
    health: int
    growth: int
    has_insects: bool
    planted_at: str
    last_watered_at: str


class CraftIn(BaseModel):
    recipe_id: str
    factory_id: str


class TradeIn(BaseModel):
    item: str
    qty: int = Field(ge=1)
    price: int = Field(ge=1)


# ====================================================================
# DB HELPERS - users use uuid string id
# ====================================================================
async def get_user_inventory(user_id: str) -> Dict[str, int]:
    doc = await db.inventories.find_one({"user_id": user_id})
    if not doc:
        return {}
    return doc.get("items", {})


async def update_inventory(user_id: str, item: str, delta: int):
    inv = await get_user_inventory(user_id)
    new_qty = max(0, inv.get(item, 0) + delta)
    inv[item] = new_qty
    await db.inventories.update_one(
        {"user_id": user_id},
        {"$set": {"items": inv, "updated_at": iso(now_utc())}},
        upsert=True,
    )


async def has_items(user_id: str, required: Dict[str, int]) -> bool:
    inv = await get_user_inventory(user_id)
    for item, qty in required.items():
        if inv.get(item, 0) < qty:
            return False
    return True


async def add_xp(user_id: str, xp: int):
    user = await db.users.find_one({"id": user_id})
    if not user:
        return
    new_xp = user.get("xp", 0) + xp
    new_level = xp_to_level(new_xp)
    old_level = user.get("level", 1)
    await db.users.update_one(
        {"id": user_id}, {"$set": {"xp": new_xp, "level": new_level}}
    )
    if new_level > old_level:
        await add_notification(
            user_id, "level_up", f"تهانينا! وصلت إلى المستوى {new_level} 🎉"
        )


async def add_money(user_id: str, amount: int):
    await db.users.update_one({"id": user_id}, {"$inc": {"money": amount}})


async def add_notification(user_id: str, ntype: str, message: str):
    doc = {
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "type": ntype,
        "message": message,
        "read": False,
        "created_at": iso(now_utc()),
    }
    await db.notifications.insert_one(doc)


async def update_stat(user_id: str, field: str, inc: int = 1):
    await db.stats.update_one(
        {"user_id": user_id}, {"$inc": {field: inc}}, upsert=True
    )


# ====================================================================
# AUTH MIDDLEWARE
# ====================================================================
async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


# ====================================================================
# APP SETUP
# ====================================================================
app = FastAPI(title="Cannabis Cartel OS")
api = APIRouter(prefix="/api")


# ====================================================================
# AUTH ROUTES
# ====================================================================
@api.post("/auth/register")
async def register(body: RegisterIn, response: Response):
    email = body.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=400, detail="البريد مستخدم بالفعل")
    user_id = str(uuid.uuid4())
    citizenid = "CTZ" + str(random.randint(10000, 99999))
    doc = {
        "id": user_id,
        "email": email,
        "password_hash": hash_password(body.password),
        "name": body.name,
        "citizenid": citizenid,
        "money": 5000,
        "xp": 0,
        "level": 1,
        "created_at": iso(now_utc()),
    }
    await db.users.insert_one(doc)
    # Seed starter plants
    await seed_plants_for_user(user_id)
    # Seed starter inventory
    await db.inventories.insert_one({
        "user_id": user_id,
        "items": {"regular_buds": 10, "premium_buds": 5, "kush_buds": 3, "rolling_paper": 10, "chemical_solvent": 2},
        "updated_at": iso(now_utc()),
    })
    await db.stats.insert_one({
        "user_id": user_id,
        "total_harvested": 0,
        "total_crafted": 0,
        "total_sold": 0,
        "taxes_paid": 0,
        "money_earned": 0,
    })
    await add_notification(user_id, "welcome", "مرحباً بك في الشبكة! ✦ تم إنشاء حسابك بنجاح")
    token = create_access_token(user_id, email)
    response.set_cookie("access_token", token, httponly=True, samesite="lax", max_age=604800, path="/")
    user_clean = {k: v for k, v in doc.items() if k not in ("password_hash", "_id")}
    return {"user": user_clean, "token": token}


@api.post("/auth/login")
async def login(body: LoginIn, response: Response):
    email = body.email.lower()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(body.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="البريد أو كلمة المرور خاطئة")
    token = create_access_token(user["id"], email)
    response.set_cookie("access_token", token, httponly=True, samesite="lax", max_age=604800, path="/")
    user.pop("password_hash", None)
    user.pop("_id", None)
    return {"user": user, "token": token}


@api.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    return {"ok": True}


@api.get("/auth/me")
async def me(user=Depends(get_current_user)):
    return user


# ====================================================================
# PLANT ROUTES
# ====================================================================
STRAINS = ["regular", "premium", "kush"]


async def seed_plants_for_user(user_id: str):
    plants = []
    for i in range(4):
        strain = STRAINS[i % 3]
        growth = random.randint(20, 80)
        plants.append({
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "name": f"نبتة #{i+1}",
            "strain": strain,
            "water": random.randint(40, 90),
            "health": random.randint(70, 100),
            "growth": growth,
            "has_insects": random.random() < 0.2,
            "planted_at": iso(now_utc() - timedelta(hours=random.randint(2, 20))),
            "last_watered_at": iso(now_utc() - timedelta(minutes=random.randint(5, 120))),
        })
    if plants:
        await db.plants.insert_many(plants)


async def tick_plants(user_id: str):
    """Decay water and grow plants based on time passed."""
    plants = await db.plants.find({"user_id": user_id}, {"_id": 0}).to_list(100)
    for p in plants:
        last = datetime.fromisoformat(p["last_watered_at"])
        if last.tzinfo is None:
            last = last.replace(tzinfo=timezone.utc)
        mins = (now_utc() - last).total_seconds() / 60
        # water decays 1 per 5 mins
        new_water = max(0, p["water"] - int(mins / 5))
        new_health = p["health"]
        new_growth = p["growth"]
        # growth: 1 per 10 mins when watered, halved if no water
        growth_rate = 1 / 10 if new_water > 20 else 1 / 25
        new_growth = min(100, p["growth"] + int(mins * growth_rate))
        # health decay if no water or insects
        if new_water < 10:
            new_health = max(0, new_health - int(mins / 8))
        if p.get("has_insects"):
            new_health = max(0, new_health - int(mins / 12))
        await db.plants.update_one(
            {"id": p["id"]},
            {"$set": {"water": new_water, "health": new_health, "growth": new_growth}},
        )
        # auto-notifications (only one per type per plant per session)
        if new_water < 20 and p["water"] >= 20:
            await add_notification(user_id, "water_needed", f"{p['name']} تحتاج للماء 💧")
        if new_growth >= 100 and p["growth"] < 100:
            await add_notification(user_id, "harvest_ready", f"{p['name']} جاهزة للحصاد 🌿")


@api.get("/plants")
async def get_plants(user=Depends(get_current_user)):
    await tick_plants(user["id"])
    plants = await db.plants.find({"user_id": user["id"]}, {"_id": 0}).to_list(100)
    return plants


@api.post("/plants/{plant_id}/water")
async def water_plant(plant_id: str, user=Depends(get_current_user)):
    plant = await db.plants.find_one({"id": plant_id, "user_id": user["id"]})
    if not plant:
        raise HTTPException(status_code=404, detail="نبتة غير موجودة")
    await db.plants.update_one(
        {"id": plant_id},
        {"$set": {"water": 100, "last_watered_at": iso(now_utc())}},
    )
    await add_xp(user["id"], 2)
    return {"ok": True}


@api.post("/plants/{plant_id}/treat")
async def treat_plant(plant_id: str, user=Depends(get_current_user)):
    plant = await db.plants.find_one({"id": plant_id, "user_id": user["id"]})
    if not plant:
        raise HTTPException(status_code=404, detail="نبتة غير موجودة")
    if not plant.get("has_insects"):
        raise HTTPException(status_code=400, detail="لا توجد حشرات")
    if user["money"] < 100:
        raise HTTPException(status_code=400, detail="لا تملك المال الكافي ($100)")
    await db.plants.update_one(
        {"id": plant_id}, {"$set": {"has_insects": False, "health": min(100, plant["health"] + 20)}}
    )
    await add_money(user["id"], -100)
    await add_xp(user["id"], 5)
    return {"ok": True}


@api.post("/plants/{plant_id}/harvest")
async def harvest_plant(plant_id: str, user=Depends(get_current_user)):
    await tick_plants(user["id"])
    plant = await db.plants.find_one({"id": plant_id, "user_id": user["id"]})
    if not plant:
        raise HTTPException(status_code=404, detail="نبتة غير موجودة")
    if plant["growth"] < 100:
        raise HTTPException(status_code=400, detail="النبتة لم تنضج بعد")
    strain = plant["strain"]
    # yield based on health
    base_yield = 5 if strain == "regular" else 4 if strain == "premium" else 3
    yield_qty = max(1, int(base_yield * (plant["health"] / 100)) + random.randint(0, 2))
    item_key = f"{strain}_buds"
    await update_inventory(user["id"], item_key, yield_qty)
    await db.plants.delete_one({"id": plant_id})
    # Replant a new one
    new_plant = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "name": plant["name"],
        "strain": strain,
        "water": 80,
        "health": 100,
        "growth": 0,
        "has_insects": False,
        "planted_at": iso(now_utc()),
        "last_watered_at": iso(now_utc()),
    }
    await db.plants.insert_one(new_plant)
    await add_xp(user["id"], 20)
    await update_stat(user["id"], "total_harvested", yield_qty)
    await add_notification(user["id"], "harvest_done", f"حصدت {yield_qty} {item_key}")
    return {"ok": True, "yield": yield_qty, "item": item_key}


# ====================================================================
# FACTORY ROUTES
# ====================================================================
@api.get("/factories")
async def list_factories(user=Depends(get_current_user)):
    # Tick: process completed jobs
    await tick_jobs(user["id"])
    jobs = await db.jobs.find({"user_id": user["id"], "status": "processing"}, {"_id": 0}).to_list(100)
    result = []
    for f in FACTORIES:
        f_jobs = [j for j in jobs if j["factory_id"] == f["id"]]
        result.append({**f, "queue": f_jobs})
    return {"factories": result, "recipes": RECIPES, "tax_percent": TAX_PERCENT}


@api.post("/factories/craft")
async def craft(body: CraftIn, user=Depends(get_current_user)):
    recipe = next((r for r in RECIPES if r["id"] == body.recipe_id), None)
    factory = next((f for f in FACTORIES if f["id"] == body.factory_id), None)
    if not recipe or not factory:
        raise HTTPException(status_code=404, detail="وصفة أو مصنع غير موجود")
    if not await has_items(user["id"], recipe["required_items"]):
        raise HTTPException(status_code=400, detail="مواد خام غير كافية")
    # Calculate tax (based on market price of output)
    market = await get_market_doc()
    output_price = market["prices"].get(recipe["output_item"], 100)
    tax = int(output_price * recipe["output_qty"] * TAX_PERCENT / 100)
    if user["money"] < tax:
        raise HTTPException(status_code=400, detail=f"لا تملك المال الكافي للضريبة (${tax})")
    # Deduct materials and tax
    for item, qty in recipe["required_items"].items():
        await update_inventory(user["id"], item, -qty)
    await add_money(user["id"], -tax)
    await update_stat(user["id"], "taxes_paid", tax)
    # Create job
    start = now_utc()
    finish = start + timedelta(seconds=recipe["processing_seconds"])
    job = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "factory_id": body.factory_id,
        "recipe_id": body.recipe_id,
        "recipe_name": recipe["name_ar"],
        "output_item": recipe["output_item"],
        "output_qty": recipe["output_qty"],
        "xp_reward": recipe["xp_reward"],
        "started_at": iso(start),
        "finish_at": iso(finish),
        "status": "processing",
        "tax_paid": tax,
    }
    await db.jobs.insert_one(job)
    job.pop("_id", None)
    return {"ok": True, "job": job, "tax_paid": tax}


async def tick_jobs(user_id: str):
    """Complete jobs whose finish time has passed."""
    jobs = await db.jobs.find({"user_id": user_id, "status": "processing"}, {"_id": 0}).to_list(100)
    for j in jobs:
        finish = datetime.fromisoformat(j["finish_at"])
        if finish.tzinfo is None:
            finish = finish.replace(tzinfo=timezone.utc)
        if now_utc() >= finish:
            await update_inventory(user_id, j["output_item"], j["output_qty"])
            await add_xp(user_id, j["xp_reward"])
            await update_stat(user_id, "total_crafted", j["output_qty"])
            await db.jobs.update_one({"id": j["id"]}, {"$set": {"status": "completed"}})
            await add_notification(
                user_id, "factory_complete",
                f"اكتمل تصنيع {j['recipe_name']} في {next((f['name'] for f in FACTORIES if f['id'] == j['factory_id']), '')} ⚙",
            )


# ====================================================================
# MARKET ROUTES
# ====================================================================
async def get_market_doc():
    doc = await db.market.find_one({"_id": "global"})
    if not doc:
        prices = {it["id"]: it["base_price"] for it in MARKET_ITEMS}
        history = {it["id"]: [{"t": iso(now_utc()), "p": it["base_price"]}] for it in MARKET_ITEMS}
        doc = {
            "_id": "global",
            "prices": prices,
            "history": history,
            "last_updated": iso(now_utc()),
        }
        await db.market.insert_one(doc)
    return doc


async def maybe_update_market():
    doc = await get_market_doc()
    last = datetime.fromisoformat(doc["last_updated"])
    if last.tzinfo is None:
        last = last.replace(tzinfo=timezone.utc)
    if (now_utc() - last).total_seconds() < 1800:  # 30 mins
        return doc
    new_prices = {}
    new_history = doc["history"]
    for it in MARKET_ITEMS:
        base = it["base_price"]
        current = doc["prices"].get(it["id"], base)
        # fluctuate +/-25%
        change = random.uniform(-0.25, 0.25)
        new_price = max(int(base * 0.5), int(current * (1 + change)))
        new_price = min(int(base * 2), new_price)
        new_prices[it["id"]] = new_price
        h = new_history.get(it["id"], [])
        h.append({"t": iso(now_utc()), "p": new_price})
        new_history[it["id"]] = h[-30:]  # keep last 30 ticks
    await db.market.update_one(
        {"_id": "global"},
        {"$set": {"prices": new_prices, "history": new_history, "last_updated": iso(now_utc())}},
    )
    return await get_market_doc()


@api.get("/market")
async def get_market(user=Depends(get_current_user)):
    doc = await maybe_update_market()
    items = []
    for it in MARKET_ITEMS:
        current = doc["prices"][it["id"]]
        history = doc["history"].get(it["id"], [])
        prev = history[-2]["p"] if len(history) >= 2 else current
        change_pct = round((current - prev) / max(1, prev) * 100, 1)
        items.append({
            **it,
            "current_price": current,
            "change_pct": change_pct,
            "history": history,
        })
    return {
        "items": items,
        "last_updated": doc["last_updated"],
        "next_update_at": iso(datetime.fromisoformat(doc["last_updated"]).replace(tzinfo=timezone.utc) + timedelta(minutes=30)),
    }


@api.post("/market/sell")
async def sell_to_market(body: dict, user=Depends(get_current_user)):
    item = body.get("item")
    qty = int(body.get("qty", 1))
    if qty < 1:
        raise HTTPException(status_code=400, detail="كمية غير صالحة")
    inv = await get_user_inventory(user["id"])
    if inv.get(item, 0) < qty:
        raise HTTPException(status_code=400, detail="لا تملك ما يكفي من هذه المادة")
    doc = await get_market_doc()
    price = doc["prices"].get(item, 0)
    if price == 0:
        raise HTTPException(status_code=400, detail="هذا العنصر غير قابل للبيع")
    earned = price * qty
    await update_inventory(user["id"], item, -qty)
    await add_money(user["id"], earned)
    await add_xp(user["id"], qty)
    await update_stat(user["id"], "total_sold", qty)
    await update_stat(user["id"], "money_earned", earned)
    return {"ok": True, "earned": earned}


# ====================================================================
# STATS ROUTES
# ====================================================================
@api.get("/stats")
async def get_stats(user=Depends(get_current_user)):
    doc = await db.stats.find_one({"user_id": user["id"]}, {"_id": 0}) or {}
    xp = user.get("xp", 0)
    level = xp_to_level(xp)
    next_xp = xp_for_next_level(xp)
    progress = int((xp - (level - 1) * 200) / 200 * 100) if level > 0 else 0
    return {
        "level": level,
        "xp": xp,
        "next_level_xp": next_xp,
        "progress_pct": min(100, max(0, progress)),
        "total_harvested": doc.get("total_harvested", 0),
        "total_crafted": doc.get("total_crafted", 0),
        "total_sold": doc.get("total_sold", 0),
        "taxes_paid": doc.get("taxes_paid", 0),
        "money_earned": doc.get("money_earned", 0),
        "money": user.get("money", 0),
    }


@api.get("/inventory")
async def get_inv(user=Depends(get_current_user)):
    inv = await get_user_inventory(user["id"])
    return {"items": inv}


# ====================================================================
# NOTIFICATIONS
# ====================================================================
@api.get("/notifications")
async def get_notifications(user=Depends(get_current_user)):
    notifs = await db.notifications.find(
        {"user_id": user["id"]}, {"_id": 0}
    ).sort("created_at", -1).limit(50).to_list(50)
    return notifs


@api.post("/notifications/mark-read")
async def mark_read(user=Depends(get_current_user)):
    await db.notifications.update_many(
        {"user_id": user["id"], "read": False}, {"$set": {"read": True}}
    )
    return {"ok": True}


# ====================================================================
# TRADING (P2P MARKETPLACE)
# ====================================================================
@api.get("/trades")
async def list_trades(user=Depends(get_current_user)):
    trades = await db.trades.find(
        {"status": "open"}, {"_id": 0}
    ).sort("created_at", -1).limit(50).to_list(50)
    return trades


@api.post("/trades")
async def create_trade(body: TradeIn, user=Depends(get_current_user)):
    inv = await get_user_inventory(user["id"])
    if inv.get(body.item, 0) < body.qty:
        raise HTTPException(status_code=400, detail="لا تملك ما يكفي من هذه المادة")
    await update_inventory(user["id"], body.item, -body.qty)
    trade = {
        "id": str(uuid.uuid4()),
        "seller_id": user["id"],
        "seller_name": user["name"],
        "item": body.item,
        "qty": body.qty,
        "price": body.price,
        "status": "open",
        "created_at": iso(now_utc()),
    }
    await db.trades.insert_one(trade)
    trade.pop("_id", None)
    return trade


@api.post("/trades/{trade_id}/buy")
async def buy_trade(trade_id: str, user=Depends(get_current_user)):
    trade = await db.trades.find_one({"id": trade_id, "status": "open"})
    if not trade:
        raise HTTPException(status_code=404, detail="العرض غير متاح")
    if trade["seller_id"] == user["id"]:
        raise HTTPException(status_code=400, detail="لا يمكن شراء عرضك")
    if user["money"] < trade["price"]:
        raise HTTPException(status_code=400, detail="لا تملك المال الكافي")
    await add_money(user["id"], -trade["price"])
    await add_money(trade["seller_id"], trade["price"])
    await update_inventory(user["id"], trade["item"], trade["qty"])
    await db.trades.update_one(
        {"id": trade_id}, {"$set": {"status": "completed", "buyer_id": user["id"], "completed_at": iso(now_utc())}}
    )
    await add_notification(trade["seller_id"], "trade_sold", f"تم بيع {trade['qty']} × {trade['item']} بـ ${trade['price']}")
    return {"ok": True}


@api.post("/trades/{trade_id}/cancel")
async def cancel_trade(trade_id: str, user=Depends(get_current_user)):
    trade = await db.trades.find_one({"id": trade_id, "seller_id": user["id"], "status": "open"})
    if not trade:
        raise HTTPException(status_code=404, detail="العرض غير موجود")
    await update_inventory(user["id"], trade["item"], trade["qty"])
    await db.trades.update_one({"id": trade_id}, {"$set": {"status": "cancelled"}})
    return {"ok": True}


# ====================================================================
# CONFIG (for map page + FiveM info)
# ====================================================================
@api.get("/config")
async def get_config(user=Depends(get_current_user)):
    return {
        "factories": FACTORIES,
        "recipes": RECIPES,
        "market_items": MARKET_ITEMS,
        "tax_percent": TAX_PERCENT,
    }


# ====================================================================
# HEALTH
# ====================================================================
@api.get("/")
async def root():
    return {"status": "ok", "service": "Cannabis Cartel OS"}


# ====================================================================
# STARTUP
# ====================================================================
@app.on_event("startup")
async def startup():
    await db.users.create_index("email", unique=True)
    await db.users.create_index("id", unique=True)
    await db.plants.create_index("user_id")
    await db.jobs.create_index("user_id")
    await db.notifications.create_index("user_id")
    # Seed admin
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@cartel.com")
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        user_id = str(uuid.uuid4())
        await db.users.insert_one({
            "id": user_id,
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "name": "Cartel Admin",
            "citizenid": "CTZ00001",
            "money": 50000,
            "xp": 500,
            "level": 3,
            "created_at": iso(now_utc()),
        })
        await seed_plants_for_user(user_id)
        await db.inventories.insert_one({
            "user_id": user_id,
            "items": {"regular_buds": 50, "premium_buds": 25, "kush_buds": 15, "rolling_paper": 50, "chemical_solvent": 10, "hash": 10},
            "updated_at": iso(now_utc()),
        })
        await db.stats.insert_one({
            "user_id": user_id,
            "total_harvested": 100,
            "total_crafted": 50,
            "total_sold": 30,
            "taxes_paid": 2500,
            "money_earned": 30000,
        })
    await get_market_doc()


@app.on_event("shutdown")
async def shutdown():
    client.close()


app.include_router(api)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO)
