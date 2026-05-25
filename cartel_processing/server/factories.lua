-- ============================================================================
-- server/factories.lua — Crafting queue management
-- ============================================================================

CartelFactories = {}

local function getRecipe(id)
    for _, r in ipairs(Config.Recipes) do if r.id == id then return r end end
end

local function getFactory(id)
    for _, f in ipairs(Config.Factories) do if f.id == id then return f end end
end

local function getCurrentMarketPrice(itemId)
    local row = MySQL.single.await('SELECT current_price FROM cartel_market WHERE item_id = ?', { itemId })
    if row then return row.current_price end
    for _, m in ipairs(Config.MarketItems) do if m.id == itemId then return m.basePrice end end
    return 100
end

function CartelFactories.GetActiveJobs(citizenid)
    return MySQL.query.await(
        "SELECT * FROM cartel_jobs WHERE citizenid = ? AND status = 'processing'",
        { citizenid }
    ) or {}
end

function CartelFactories.GetAllActiveJobs()
    return MySQL.query.await("SELECT * FROM cartel_jobs WHERE status = 'processing'") or {}
end

function CartelFactories.Craft(playerSrc, recipeId, factoryId)
    local Player = QBCore.Functions.GetPlayer(playerSrc)
    if not Player then return { ok = false, error = "Player not found" } end
    local citizenid = Player.PlayerData.citizenid

    local recipe = getRecipe(recipeId)
    local factory = getFactory(factoryId)
    if not recipe or not factory then return { ok = false, error = "وصفة/مصنع غير صالح" } end

    -- Level check
    local stats = DB.GetStats(citizenid)
    if stats.level < recipe.minLevel then
        return { ok = false, error = "تحتاج المستوى " .. recipe.minLevel }
    end

    -- Material check
    for item, qty in pairs(recipe.required) do
        local has = Player.Functions.GetItemByName(item)
        if not has or has.amount < qty then
            return { ok = false, error = "مواد غير كافية: " .. item }
        end
    end

    -- Tax check
    local outputPrice = getCurrentMarketPrice(recipe.output.item)
    local tax = math.floor(outputPrice * recipe.output.amount * (Config.TaxPercent / 100))
    if Player.PlayerData.money.cash < tax then
        return { ok = false, error = "لا تملك المال للضريبة ($" .. tax .. ")" }
    end

    -- Deduct
    for item, qty in pairs(recipe.required) do
        Player.Functions.RemoveItem(item, qty)
    end
    Player.Functions.RemoveMoney('cash', tax, 'cartel-tax')
    DB.IncStat(citizenid, 'taxes_paid', tax)

    -- Insert job
    local finishAt = os.time() + recipe.processingSeconds
    local jobId = MySQL.insert.await(
        "INSERT INTO cartel_jobs (citizenid, factory_id, recipe_id, finish_at) VALUES (?, ?, ?, FROM_UNIXTIME(?))",
        { citizenid, factoryId, recipeId, finishAt }
    )

    -- Schedule finish
    SetTimeout(recipe.processingSeconds * 1000, function()
        local p = QBCore.Functions.GetPlayerByCitizenId(citizenid)
        if p then
            p.Functions.AddItem(recipe.output.item, recipe.output.amount)
            TriggerClientEvent('inventory:client:ItemBox', p.PlayerData.source, QBCore.Shared.Items[recipe.output.item], 'add')
        end
        MySQL.update.await("UPDATE cartel_jobs SET status = 'completed' WHERE id = ?", { jobId })
        DB.AddXP(citizenid, recipe.xpReward)
        DB.IncStat(citizenid, 'total_crafted', recipe.output.amount)
        DB.AddNotification(citizenid, 'factory_complete',
            '⚙ اكتمل تصنيع ' .. recipe.nameAr .. ' في ' .. factory.name)
    end)

    return { ok = true, jobId = jobId, taxPaid = tax, finishAt = finishAt }
end

-- ====== On server start, recover jobs from DB that should still be running or already done ======
CreateThread(function()
    Wait(3000)
    local jobs = MySQL.query.await("SELECT * FROM cartel_jobs WHERE status = 'processing'") or {}
    local now = os.time()
    for _, j in ipairs(jobs) do
        local finishTs = MySQL.scalar.await("SELECT UNIX_TIMESTAMP(finish_at) FROM cartel_jobs WHERE id = ?", { j.id })
        local remaining = (finishTs or 0) - now
        local recipe = getRecipe(j.recipe_id)
        if not recipe then
            -- recipe removed; cancel
            MySQL.update.await("UPDATE cartel_jobs SET status = 'cancelled' WHERE id = ?", { j.id })
        elseif remaining <= 0 then
            -- Was supposed to finish; complete immediately, item will be granted on next login
            MySQL.update.await("UPDATE cartel_jobs SET status = 'pending_pickup' WHERE id = ?", { j.id })
        else
            SetTimeout(remaining * 1000, function()
                local p = QBCore.Functions.GetPlayerByCitizenId(j.citizenid)
                if p then
                    p.Functions.AddItem(recipe.output.item, recipe.output.amount)
                    TriggerClientEvent('inventory:client:ItemBox', p.PlayerData.source, QBCore.Shared.Items[recipe.output.item], 'add')
                end
                MySQL.update.await("UPDATE cartel_jobs SET status = 'completed' WHERE id = ?", { j.id })
                DB.AddXP(j.citizenid, recipe.xpReward)
                DB.IncStat(j.citizenid, 'total_crafted', recipe.output.amount)
            end)
        end
    end
end)

-- ====== Grant pending pickups when player logs in ======
RegisterNetEvent('QBCore:Server:PlayerLoaded', function(Player)
    Wait(2000)
    local citizenid = Player.PlayerData.citizenid
    local pending = MySQL.query.await("SELECT * FROM cartel_jobs WHERE citizenid = ? AND status = 'pending_pickup'", { citizenid }) or {}
    for _, j in ipairs(pending) do
        local recipe = getRecipe(j.recipe_id)
        if recipe then
            Player.Functions.AddItem(recipe.output.item, recipe.output.amount)
            TriggerClientEvent('inventory:client:ItemBox', Player.PlayerData.source, QBCore.Shared.Items[recipe.output.item], 'add')
            DB.AddXP(citizenid, recipe.xpReward)
            DB.IncStat(citizenid, 'total_crafted', recipe.output.amount)
        end
        MySQL.update.await("UPDATE cartel_jobs SET status = 'completed' WHERE id = ?", { j.id })
    end
end)
