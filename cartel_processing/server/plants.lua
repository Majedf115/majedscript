-- ============================================================================
-- server/plants.lua — Plant management
-- ============================================================================

CartelPlants = {}

function CartelPlants.GetByCitizen(citizenid)
    return MySQL.query.await('SELECT * FROM cartel_plants WHERE citizenid = ?', { citizenid }) or {}
end

function CartelPlants.Plant(citizenid, strain)
    local strainDef = Config.PlantStrains[strain]
    if not strainDef then return false, "نوع غير صالح" end
    local existing = MySQL.query.await('SELECT COUNT(*) AS c FROM cartel_plants WHERE citizenid = ?', { citizenid })
    if existing[1].c >= Config.MaxPlantsPerPlayer then
        return false, "وصلت للحد الأقصى من النباتات (" .. Config.MaxPlantsPerPlayer .. ")"
    end
    MySQL.insert.await(
        'INSERT INTO cartel_plants (citizenid, strain, water, health, growth) VALUES (?, ?, 100, 100, 0)',
        { citizenid, strain }
    )
    return true
end

function CartelPlants.Water(citizenid, plantId)
    local p = MySQL.single.await('SELECT * FROM cartel_plants WHERE id = ? AND citizenid = ?', { plantId, citizenid })
    if not p then return false, "نبتة غير موجودة" end
    MySQL.update.await('UPDATE cartel_plants SET water = 100, last_tick = NOW() WHERE id = ?', { plantId })
    DB.AddXP(citizenid, 2)
    return true
end

function CartelPlants.Treat(citizenid, plantId, playerSrc)
    local p = MySQL.single.await('SELECT * FROM cartel_plants WHERE id = ? AND citizenid = ?', { plantId, citizenid })
    if not p then return false, "نبتة غير موجودة" end
    if p.has_insects == 0 then return false, "لا توجد حشرات" end
    local Player = QBCore.Functions.GetPlayer(playerSrc)
    if not Player then return false, "خطأ" end
    if Player.PlayerData.money.cash < Config.TreatInsectsCost then
        return false, "لا تملك $" .. Config.TreatInsectsCost
    end
    Player.Functions.RemoveMoney('cash', Config.TreatInsectsCost, 'cartel-treat')
    MySQL.update.await('UPDATE cartel_plants SET has_insects = 0, health = LEAST(100, health + 20) WHERE id = ?', { plantId })
    DB.AddXP(citizenid, 5)
    return true
end

function CartelPlants.Harvest(citizenid, plantId, playerSrc)
    local p = MySQL.single.await('SELECT * FROM cartel_plants WHERE id = ? AND citizenid = ?', { plantId, citizenid })
    if not p then return false, "نبتة غير موجودة" end
    if p.growth < 100 then return false, "النبتة لم تنضج بعد" end
    local strainDef = Config.PlantStrains[p.strain] or Config.PlantStrains.regular
    local yield = math.max(1, math.floor(strainDef.baseYield * (p.health / 100)) + math.random(0, 2))
    local Player = QBCore.Functions.GetPlayer(playerSrc)
    if not Player then return false, "خطأ" end
    Player.Functions.AddItem(strainDef.yieldItem, yield)
    TriggerClientEvent('inventory:client:ItemBox', playerSrc, QBCore.Shared.Items[strainDef.yieldItem], 'add')
    MySQL.update.await('DELETE FROM cartel_plants WHERE id = ?', { plantId })
    DB.AddXP(citizenid, 20)
    DB.IncStat(citizenid, 'total_harvested', yield)
    DB.AddNotification(citizenid, 'harvest_done', 'حصدت ' .. yield .. 'x ' .. strainDef.yieldItem)
    return true, yield, strainDef.yieldItem
end

-- ====== Plant Tick Loop ======
CreateThread(function()
    Wait(5000)
    while true do
        Wait(Config.PlantTickSeconds * 1000)
        local plants = MySQL.query.await('SELECT * FROM cartel_plants') or {}
        for _, p in ipairs(plants) do
            local minutes = Config.PlantTickSeconds / 60
            -- Water decay
            local newWater = math.max(0, p.water - math.floor(Config.WaterDecayPerMinute * minutes))
            -- Growth: faster when watered
            local growthRate = newWater > 20 and (100 / Config.PlantGrowthMinutesFull) or (50 / Config.PlantGrowthMinutesFull)
            local newGrowth = math.min(100, p.growth + math.floor(growthRate * minutes))
            -- Health decay if dry or has insects
            local newHealth = p.health
            if newWater < 10 then newHealth = math.max(0, newHealth - 5) end
            if p.has_insects == 1 then newHealth = math.max(0, newHealth - 4) end
            -- Insect chance
            local newInsects = p.has_insects
            if newInsects == 0 and math.random() < Config.InsectChancePerTick then
                newInsects = 1
                DB.AddNotification(p.citizenid, 'insects', '🐛 نبتة في خطر! حشرات مكتشفة')
            end
            MySQL.update.await(
                'UPDATE cartel_plants SET water = ?, health = ?, growth = ?, has_insects = ?, last_tick = NOW() WHERE id = ?',
                { newWater, newHealth, newGrowth, newInsects, p.id }
            )
            -- Notifications on thresholds
            if p.water >= 20 and newWater < 20 then
                DB.AddNotification(p.citizenid, 'water_needed', '💧 نبتة تحتاج للماء بشدة')
            end
            if p.growth < 100 and newGrowth >= 100 then
                DB.AddNotification(p.citizenid, 'harvest_ready', '🌿 نبتة جاهزة للحصاد')
            end
        end
    end
end)
