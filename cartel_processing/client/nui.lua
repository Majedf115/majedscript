-- ============================================================================
-- client/nui.lua — NUI callbacks bridging the laptop UI <-> server
-- ============================================================================

local QBCore = exports['qb-core']:GetCoreObject()
local laptopOpen = false

function OpenLaptop(factoryId)
    if laptopOpen then return end
    laptopOpen = true
    QBCore.Functions.TriggerCallback('cartel:server:getDashboard', function(data)
        if not data then
            laptopOpen = false
            return
        end
        SetNuiFocus(true, true)
        SendNUIMessage({ action = 'open', data = data, factoryId = factoryId, inPlantZone = _CartelInZone() })
    end)
end

local function refreshDashboard()
    QBCore.Functions.TriggerCallback('cartel:server:getDashboard', function(data)
        if data then
            SendNUIMessage({ action = 'refresh', data = data, inPlantZone = _CartelInZone() })
        end
    end)
end

RegisterNUICallback('close', function(_, cb)
    laptopOpen = false
    SetNuiFocus(false, false)
    cb({ ok = true })
end)

RegisterNUICallback('refresh', function(_, cb)
    refreshDashboard()
    cb({ ok = true })
end)

-- Plants
RegisterNUICallback('plantWater', function(data, cb)
    QBCore.Functions.TriggerCallback('cartel:server:plantWater', function(r) cb(r); refreshDashboard() end, data.id)
end)
RegisterNUICallback('plantTreat', function(data, cb)
    QBCore.Functions.TriggerCallback('cartel:server:plantTreat', function(r) cb(r); refreshDashboard() end, data.id)
end)
RegisterNUICallback('plantHarvest', function(data, cb)
    QBCore.Functions.TriggerCallback('cartel:server:plantHarvest', function(r) cb(r); refreshDashboard() end, data.id)
end)
RegisterNUICallback('plantSeed', function(data, cb)
    QBCore.Functions.TriggerCallback('cartel:server:plantSeed', function(r) cb(r); refreshDashboard() end, data.strain)
end)

-- Factories
RegisterNUICallback('craft', function(data, cb)
    QBCore.Functions.TriggerCallback('cartel:server:craft', function(r) cb(r); refreshDashboard() end, data.recipeId, data.factoryId)
end)

-- Market
RegisterNUICallback('marketSell', function(data, cb)
    QBCore.Functions.TriggerCallback('cartel:server:marketSell', function(r) cb(r); refreshDashboard() end, data.item, data.qty)
end)

-- Trades
RegisterNUICallback('tradeCreate', function(data, cb)
    QBCore.Functions.TriggerCallback('cartel:server:tradeCreate', function(r) cb(r); refreshDashboard() end, data.item, data.qty, data.price)
end)
RegisterNUICallback('tradeBuy', function(data, cb)
    QBCore.Functions.TriggerCallback('cartel:server:tradeBuy', function(r) cb(r); refreshDashboard() end, data.id)
end)
RegisterNUICallback('tradeCancel', function(data, cb)
    QBCore.Functions.TriggerCallback('cartel:server:tradeCancel', function(r) cb(r); refreshDashboard() end, data.id)
end)

-- Notifications
RegisterNUICallback('notificationsMarkRead', function(_, cb)
    QBCore.Functions.TriggerCallback('cartel:server:notificationsMarkRead', function(r) cb(r); refreshDashboard() end)
end)
