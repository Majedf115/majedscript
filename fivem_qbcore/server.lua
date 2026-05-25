-- ============================================================================
-- server.lua — Cannabis Cartel Processing (QBCore)
-- Handles: crafting validation, inventory deduction, tax, XP, queue
-- ============================================================================

local QBCore = exports['qb-core']:GetCoreObject()
local Config = require 'config_processing'

-- In-memory processing queue { [src] = { recipeId, factoryId, finishAt } }
local Queue = {}

-- ============================================================================
-- Helpers
-- ============================================================================
local function hasItems(src, required)
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player then return false end
    for item, qty in pairs(required) do
        local has = Player.Functions.GetItemByName(item)
        if not has or has.amount < qty then return false end
    end
    return true
end

local function removeItems(src, required)
    local Player = QBCore.Functions.GetPlayer(src)
    for item, qty in pairs(required) do
        Player.Functions.RemoveItem(item, qty)
    end
end

local function getRecipe(id)
    for _, r in ipairs(Config.Recipes) do
        if r.id == id then return r end
    end
end

local function getFactory(id)
    for _, f in ipairs(Config.Factories) do
        if f.id == id then return f end
    end
end

local function getMarketPrice(itemId)
    for _, m in ipairs(Config.MarketItems) do
        if m.id == itemId then return m.basePrice end
    end
    return 100
end

-- ============================================================================
-- Crafting Callback
-- ============================================================================
QBCore.Functions.CreateCallback('cartel:server:craft', function(source, cb, recipeId, factoryId)
    local src = source
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player then return cb({ ok = false, error = "Player not found" }) end

    local recipe = getRecipe(recipeId)
    local factory = getFactory(factoryId)
    if not recipe or not factory then
        return cb({ ok = false, error = "Invalid recipe/factory" })
    end

    -- Already crafting?
    if Queue[src] then
        return cb({ ok = false, error = "بالفعل يتم التصنيع" })
    end

    -- Check materials
    if not hasItems(src, recipe.required) then
        return cb({ ok = false, error = "مواد غير كافية" })
    end

    -- Tax calculation
    local outputPrice = getMarketPrice(recipe.output.item)
    local tax = math.floor(outputPrice * recipe.output.amount * (Config.TaxPercent / 100))
    if Player.PlayerData.money.cash < tax then
        return cb({ ok = false, error = "لا تملك المال الكافي للضريبة ($" .. tax .. ")" })
    end

    -- Deduct
    removeItems(src, recipe.required)
    Player.Functions.RemoveMoney('cash', tax, 'cartel-tax')

    -- Queue
    Queue[src] = {
        recipeId = recipeId,
        factoryId = factoryId,
        startAt = os.time(),
        finishAt = os.time() + recipe.processingSeconds,
    }

    -- Finish timer
    SetTimeout(recipe.processingSeconds * 1000, function()
        local p = QBCore.Functions.GetPlayer(src)
        if p then
            p.Functions.AddItem(recipe.output.item, recipe.output.amount)
            TriggerClientEvent('inventory:client:ItemBox', src, QBCore.Shared.Items[recipe.output.item], 'add')
            TriggerClientEvent('cartel:client:craftDone', src, recipe)
        end
        Queue[src] = nil
    end)

    cb({ ok = true, taxPaid = tax, finishAt = Queue[src].finishAt })
end)

-- ============================================================================
-- Status callback (for NUI)
-- ============================================================================
QBCore.Functions.CreateCallback('cartel:server:getStatus', function(source, cb)
    local src = source
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player then return cb({}) end

    local inv = {}
    for _, item in pairs(Player.PlayerData.items or {}) do
        if item and item.name then
            inv[item.name] = (inv[item.name] or 0) + item.amount
        end
    end

    cb({
        citizenid = Player.PlayerData.citizenid,
        name = Player.PlayerData.charinfo.firstname,
        money = Player.PlayerData.money.cash,
        inventory = inv,
        queue = Queue[src],
        recipes = Config.Recipes,
        factories = Config.Factories,
        taxPercent = Config.TaxPercent,
    })
end)

-- ============================================================================
-- Cleanup queue on disconnect
-- ============================================================================
AddEventHandler('playerDropped', function()
    local src = source
    Queue[src] = nil
end)

print("^2[CARTEL]^7 Processing system started · "..#Config.Factories.." factories · "..#Config.Recipes.." recipes")
