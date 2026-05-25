-- ============================================================================
-- config_processing.lua
-- Cannabis Cartel Processing System Config for QBCore
-- Edit factory coordinates, recipes, and prices here.
-- ============================================================================

Config = Config or {}

-- ============================================================================
-- General settings
-- ============================================================================
Config.TaxPercent = 10                  -- Tax % charged on every craft
Config.MarketUpdateMinutes = 30         -- Market price refresh interval
Config.UseTarget = true                 -- Set true if using qb-target / ox_target

-- ============================================================================
-- Factory Locations (Processing Labs)
-- Move these to wherever you want on the map. Use /coords to find positions.
-- ============================================================================
Config.Factories = {
    {
        id = "factory_1",
        name = "مصنع الميناء",
        nameEn = "Harbor Lab",
        coords = vector3(-1158.42, -1521.86, 10.63),
        heading = 35.0,
        blip = {
            sprite = 499,         -- Cannabis leaf blip
            color = 25,           -- Green
            scale = 0.8,
            display = 4,
            shortRange = true,
        },
        marker = {
            type = 1,
            size = vector3(1.5, 1.5, 1.0),
            color = {r = 0, g = 255, b = 102, a = 100},
        },
    },
    {
        id = "factory_2",
        name = "مصنع الجبل",
        nameEn = "Mountain Lab",
        coords = vector3(2447.87, 4969.21, 47.84),
        heading = 92.0,
        blip = {
            sprite = 499,
            color = 25,
            scale = 0.8,
            display = 4,
            shortRange = true,
        },
        marker = {
            type = 1,
            size = vector3(1.5, 1.5, 1.0),
            color = {r = 0, g = 255, b = 102, a = 100},
        },
    },
}

-- ============================================================================
-- Recipes — exactly 6 as per spec
-- ============================================================================
Config.Recipes = {
    {
        id = "hash_piece",
        nameAr = "قطعة هاشيش",
        nameEn = "Hash Piece",
        output = { item = "hash", amount = 1 },
        required = { regular_buds = 5 },
        processingSeconds = 60,
        xpReward = 15,
        minLevel = 1,
    },
    {
        id = "premium_hash",
        nameAr = "هاشيش ممتاز",
        nameEn = "Premium Hash",
        output = { item = "premium_hash", amount = 1 },
        required = { premium_buds = 4 },
        processingSeconds = 90,
        xpReward = 30,
        minLevel = 2,
    },
    {
        id = "hash_oil",
        nameAr = "زيت هاشيش",
        nameEn = "Hash Oil",
        output = { item = "hash_oil", amount = 1 },
        required = { regular_buds = 3, chemical_solvent = 1 },
        processingSeconds = 120,
        xpReward = 40,
        minLevel = 2,
    },
    {
        id = "joint",
        nameAr = "سيجارة قنب",
        nameEn = "Cannabis Joint",
        output = { item = "joint", amount = 1 },
        required = { regular_buds = 2, rolling_paper = 1 },
        processingSeconds = 30,
        xpReward = 8,
        minLevel = 1,
    },
    {
        id = "kush_joint",
        nameAr = "سيجارة كوش",
        nameEn = "Kush Joint",
        output = { item = "kush_joint", amount = 1 },
        required = { kush_buds = 2, rolling_paper = 1 },
        processingSeconds = 45,
        xpReward = 18,
        minLevel = 3,
    },
    {
        id = "hash_bar",
        nameAr = "قالب هاشيش كبير",
        nameEn = "Large Hash Bar",
        output = { item = "hash_bar", amount = 1 },
        required = { hash = 5 },
        processingSeconds = 180,
        xpReward = 75,
        minLevel = 4,
    },
}

-- ============================================================================
-- Market Items (base prices) — current prices fluctuate every 30 min in DB
-- ============================================================================
Config.MarketItems = {
    { id = "regular_buds",  nameAr = "براعم عادية",  basePrice = 50 },
    { id = "premium_buds",  nameAr = "براعم ممتازة", basePrice = 120 },
    { id = "kush_buds",     nameAr = "براعم كوش",     basePrice = 180 },
    { id = "hash",          nameAr = "قطعة هاشيش",   basePrice = 320 },
    { id = "premium_hash",  nameAr = "هاشيش ممتاز",   basePrice = 600 },
    { id = "hash_oil",      nameAr = "زيت هاشيش",     basePrice = 750 },
    { id = "joint",         nameAr = "سيجارة قنب",   basePrice = 140 },
    { id = "kush_joint",    nameAr = "سيجارة كوش",   basePrice = 280 },
    { id = "hash_bar",      nameAr = "قالب هاشيش كبير", basePrice = 2200 },
}

-- ============================================================================
-- Laptop item — required to open the UI
-- ============================================================================
Config.LaptopItem = "cartel_laptop"
Config.WebDashboardURL = "https://your-dashboard-url.com"  -- Set to your hosted dashboard

return Config
