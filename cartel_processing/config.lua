-- ============================================================================
-- config.lua — Cannabis Cartel Processing System
-- عدّل كل شيء من هذا الملف
-- ============================================================================

Config = {}

-- ====== Settings ======
Config.TaxPercent = 10                  -- ضريبة % على كل تصنيع
Config.MarketUpdateMinutes = 30         -- تحديث أسعار السوق كل X دقيقة
Config.PlantTickSeconds = 60            -- كل كم ثانية يتم تحديث حالة النباتات
Config.MaxPlantsPerPlayer = 8           -- أقصى عدد نباتات للاعب الواحد
Config.PlantSeedItem = "weed_seed"      -- العنصر المطلوب لزراعة نبتة
Config.LaptopItem = "cartel_laptop"     -- العنصر المطلوب لفتح اللابتوب
Config.RequireLaptopItem = false        -- true = اللاعب لازم يملك اللابتوب
Config.OpenCommand = "cartel"           -- /cartel لفتح اللابتوب

-- XP/Level
Config.XPPerLevel = 200                 -- كم XP لكل مستوى

-- ====== Factory Locations ======
-- استخدم /coords في اللعبة لمعرفة الإحداثيات
Config.Factories = {
    {
        id = "factory_1",
        name = "مصنع الميناء",
        nameEn = "Harbor Lab",
        coords = vector3(-1158.42, -1521.86, 10.63),
        heading = 35.0,
        blip = { sprite = 499, color = 25, scale = 0.8 },
    },
    {
        id = "factory_2",
        name = "مصنع الجبل",
        nameEn = "Mountain Lab",
        coords = vector3(2447.87, 4969.21, 47.84),
        heading = 92.0,
        blip = { sprite = 499, color = 25, scale = 0.8 },
    },
}

-- ====== Planting Zone ======
-- (المكان اللي يقدر اللاعب يزرع فيه)
Config.PlantZone = {
    coords = vector3(2208.5, 5577.4, 53.8),
    radius = 50.0,
    blip = { sprite = 469, color = 2, scale = 0.7, name = "مزرعة القنب" },
}

-- ====== Recipes (6 وصفات) ======
Config.Recipes = {
    {
        id = "hash_piece",
        nameAr = "قطعة هاشيش", nameEn = "Hash Piece",
        output = { item = "hash", amount = 1 },
        required = { regular_buds = 5 },
        processingSeconds = 60,
        xpReward = 15,
        minLevel = 1,
    },
    {
        id = "premium_hash",
        nameAr = "هاشيش ممتاز", nameEn = "Premium Hash",
        output = { item = "premium_hash", amount = 1 },
        required = { premium_buds = 4 },
        processingSeconds = 90,
        xpReward = 30,
        minLevel = 2,
    },
    {
        id = "hash_oil",
        nameAr = "زيت هاشيش", nameEn = "Hash Oil",
        output = { item = "hash_oil", amount = 1 },
        required = { regular_buds = 3, chemical_solvent = 1 },
        processingSeconds = 120,
        xpReward = 40,
        minLevel = 2,
    },
    {
        id = "joint",
        nameAr = "سيجارة قنب", nameEn = "Cannabis Joint",
        output = { item = "joint", amount = 1 },
        required = { regular_buds = 2, rolling_paper = 1 },
        processingSeconds = 30,
        xpReward = 8,
        minLevel = 1,
    },
    {
        id = "kush_joint",
        nameAr = "سيجارة كوش", nameEn = "Kush Joint",
        output = { item = "kush_joint", amount = 1 },
        required = { kush_buds = 2, rolling_paper = 1 },
        processingSeconds = 45,
        xpReward = 18,
        minLevel = 3,
    },
    {
        id = "hash_bar",
        nameAr = "قالب هاشيش كبير", nameEn = "Large Hash Bar",
        output = { item = "hash_bar", amount = 1 },
        required = { hash = 5 },
        processingSeconds = 180,
        xpReward = 75,
        minLevel = 4,
    },
}

-- ====== Market Items ======
Config.MarketItems = {
    { id = "regular_buds",  nameAr = "براعم عادية",     basePrice = 50 },
    { id = "premium_buds",  nameAr = "براعم ممتازة",    basePrice = 120 },
    { id = "kush_buds",     nameAr = "براعم كوش",       basePrice = 180 },
    { id = "hash",          nameAr = "قطعة هاشيش",     basePrice = 320 },
    { id = "premium_hash",  nameAr = "هاشيش ممتاز",     basePrice = 600 },
    { id = "hash_oil",      nameAr = "زيت هاشيش",       basePrice = 750 },
    { id = "joint",         nameAr = "سيجارة قنب",     basePrice = 140 },
    { id = "kush_joint",    nameAr = "سيجارة كوش",     basePrice = 280 },
    { id = "hash_bar",      nameAr = "قالب هاشيش كبير", basePrice = 2200 },
}

-- ====== Plant Strains ======
Config.PlantStrains = {
    regular = { nameAr = "عادي",  seedItem = "weed_seed",         baseYield = 5, yieldItem = "regular_buds" },
    premium = { nameAr = "ممتاز", seedItem = "weed_seed_premium", baseYield = 4, yieldItem = "premium_buds" },
    kush    = { nameAr = "كوش",   seedItem = "weed_seed_kush",    baseYield = 3, yieldItem = "kush_buds" },
}

-- ====== Plant Growth ======
Config.PlantGrowthMinutesFull = 60    -- النبتة تنضج خلال X دقيقة (60 افتراضي)
Config.WaterDecayPerMinute = 0.8      -- نقص الماء كل دقيقة
Config.InsectChancePerTick = 0.02     -- 2% احتمال إصابة بالحشرات
Config.TreatInsectsCost = 100         -- تكلفة علاج الحشرات

-- ====== Notify Helper ======
Config.NotifyType = "qb"  -- "qb" or "ox"

return Config
