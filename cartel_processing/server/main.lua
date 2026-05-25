-- ============================================================================
-- server/main.lua — Public Callbacks (used by NUI/client)
-- ============================================================================

QBCore = exports['qb-core']:GetCoreObject()

local function getInventory(Player)
    local inv = {}
    for _, item in pairs(Player.PlayerData.items or {}) do
        if item and item.name and item.amount and item.amount > 0 then
            inv[item.name] = (inv[item.name] or 0) + item.amount
        end
    end
    return inv
end

-- ====== Bootstrap data for laptop ======
QBCore.Functions.CreateCallback('cartel:server:getDashboard', function(source, cb)
    local Player = QBCore.Functions.GetPlayer(source)
    if not Player then return cb(nil) end
    local citizenid = Player.PlayerData.citizenid

    local stats = DB.GetStats(citizenid)
    local plants = CartelPlants.GetByCitizen(citizenid)
    local jobs = CartelFactories.GetActiveJobs(citizenid)
    local market = CartelMarket.GetAll()
    local trades = CartelTrades.GetOpen()
    local notifications = CartelNotifications.Get(citizenid, 50)

    cb({
        player = {
            citizenid = citizenid,
            name = Player.PlayerData.charinfo.firstname,
            money = Player.PlayerData.money.cash,
            bank = Player.PlayerData.money.bank,
        },
        stats = {
            xp = stats.xp,
            level = stats.level,
            next_level_xp = stats.level * Config.XPPerLevel,
            progress_pct = math.floor((stats.xp - (stats.level - 1) * Config.XPPerLevel) / Config.XPPerLevel * 100),
            total_harvested = stats.total_harvested,
            total_crafted = stats.total_crafted,
            total_sold = stats.total_sold,
            taxes_paid = stats.taxes_paid,
            money_earned = stats.money_earned,
        },
        plants = plants,
        jobs = jobs,
        market = market,
        trades = trades,
        notifications = notifications,
        inventory = getInventory(Player),
        config = {
            factories = Config.Factories,
            recipes = Config.Recipes,
            tax_percent = Config.TaxPercent,
            strains = Config.PlantStrains,
            max_plants = Config.MaxPlantsPerPlayer,
        },
    })
end)

-- ====== Plants ======
QBCore.Functions.CreateCallback('cartel:server:plantWater', function(source, cb, plantId)
    local Player = QBCore.Functions.GetPlayer(source)
    if not Player then return cb({ ok = false }) end
    local ok, err = CartelPlants.Water(Player.PlayerData.citizenid, plantId)
    cb({ ok = ok, error = err })
end)

QBCore.Functions.CreateCallback('cartel:server:plantTreat', function(source, cb, plantId)
    local Player = QBCore.Functions.GetPlayer(source)
    if not Player then return cb({ ok = false }) end
    local ok, err = CartelPlants.Treat(Player.PlayerData.citizenid, plantId, source)
    cb({ ok = ok, error = err })
end)

QBCore.Functions.CreateCallback('cartel:server:plantHarvest', function(source, cb, plantId)
    local Player = QBCore.Functions.GetPlayer(source)
    if not Player then return cb({ ok = false }) end
    local ok, yield, item = CartelPlants.Harvest(Player.PlayerData.citizenid, plantId, source)
    cb({ ok = ok, yield = yield, item = item, error = (not ok) and yield or nil })
end)

QBCore.Functions.CreateCallback('cartel:server:plantSeed', function(source, cb, strain)
    local Player = QBCore.Functions.GetPlayer(source)
    if not Player then return cb({ ok = false }) end
    local strainDef = Config.PlantStrains[strain]
    if not strainDef then return cb({ ok = false, error = "نوع غير صالح" }) end
    -- Check seed item
    local seed = Player.Functions.GetItemByName(strainDef.seedItem)
    if not seed or seed.amount < 1 then
        return cb({ ok = false, error = "تحتاج: " .. strainDef.seedItem })
    end
    local ok, err = CartelPlants.Plant(Player.PlayerData.citizenid, strain)
    if ok then
        Player.Functions.RemoveItem(strainDef.seedItem, 1)
    end
    cb({ ok = ok, error = err })
end)

-- ====== Factories ======
QBCore.Functions.CreateCallback('cartel:server:craft', function(source, cb, recipeId, factoryId)
    local result = CartelFactories.Craft(source, recipeId, factoryId)
    cb(result)
end)

-- ====== Market ======
QBCore.Functions.CreateCallback('cartel:server:marketSell', function(source, cb, itemId, qty)
    local ok, earned = CartelMarket.Sell(source, itemId, qty)
    cb({ ok = ok, earned = earned, error = (not ok) and earned or nil })
end)

-- ====== Trades ======
QBCore.Functions.CreateCallback('cartel:server:tradeCreate', function(source, cb, item, qty, price)
    local ok, idOrErr = CartelTrades.Create(source, item, qty, price)
    cb({ ok = ok, id = ok and idOrErr or nil, error = (not ok) and idOrErr or nil })
end)

QBCore.Functions.CreateCallback('cartel:server:tradeBuy', function(source, cb, tradeId)
    local ok, err = CartelTrades.Buy(source, tradeId)
    cb({ ok = ok, error = err })
end)

QBCore.Functions.CreateCallback('cartel:server:tradeCancel', function(source, cb, tradeId)
    local ok, err = CartelTrades.Cancel(source, tradeId)
    cb({ ok = ok, error = err })
end)

-- ====== Notifications ======
QBCore.Functions.CreateCallback('cartel:server:notificationsMarkRead', function(source, cb)
    local Player = QBCore.Functions.GetPlayer(source)
    if not Player then return cb({ ok = false }) end
    CartelNotifications.MarkRead(Player.PlayerData.citizenid)
    cb({ ok = true })
end)

-- ====== Boot ======
CreateThread(function()
    Wait(2000)
    print('^2[CARTEL]^7 ╔═══════════════════════════════════════════╗')
    print('^2[CARTEL]^7 ║  Cannabis Cartel Processing System v1.0  ║')
    print('^2[CARTEL]^7 ║  ' .. #Config.Factories .. ' factories · ' .. #Config.Recipes .. ' recipes · ' .. Config.TaxPercent .. '% tax           ║')
    print('^2[CARTEL]^7 ╚═══════════════════════════════════════════╝')
end)
