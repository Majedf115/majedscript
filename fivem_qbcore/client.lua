-- ============================================================================
-- client.lua — Cannabis Cartel Processing System (QBCore)
-- Handles: factory markers, NUI laptop, interaction with server crafting
-- ============================================================================

local QBCore = exports['qb-core']:GetCoreObject()
local Config = require 'config_processing'

local laptopOpen = false
local nearFactory = nil

-- ============================================================================
-- Helper: send NUI message
-- ============================================================================
local function sendNUI(action, data)
    SendNUIMessage({ action = action, data = data })
end

-- ============================================================================
-- Create factory blips on map
-- ============================================================================
CreateThread(function()
    for _, f in ipairs(Config.Factories) do
        local blip = AddBlipForCoord(f.coords.x, f.coords.y, f.coords.z)
        SetBlipSprite(blip, f.blip.sprite)
        SetBlipColour(blip, f.blip.color)
        SetBlipScale(blip, f.blip.scale)
        SetBlipDisplay(blip, f.blip.display)
        SetBlipAsShortRange(blip, f.blip.shortRange)
        BeginTextCommandSetBlipName('STRING')
        AddTextComponentString(f.nameEn)
        EndTextCommandSetBlipName(blip)
    end
end)

-- ============================================================================
-- Factory zone detection (basic distance check, replace with qb-target if needed)
-- ============================================================================
CreateThread(function()
    while true do
        local sleep = 1000
        local ped = PlayerPedId()
        local pos = GetEntityCoords(ped)
        nearFactory = nil

        for _, f in ipairs(Config.Factories) do
            local dist = #(pos - f.coords)
            if dist < 30.0 then
                sleep = 5
                -- Draw marker
                DrawMarker(
                    f.marker.type, f.coords.x, f.coords.y, f.coords.z - 0.95,
                    0,0,0, 0,0,0,
                    f.marker.size.x, f.marker.size.y, f.marker.size.z,
                    f.marker.color.r, f.marker.color.g, f.marker.color.b, f.marker.color.a,
                    false, true, 2, false, nil, nil, false
                )
                if dist < 2.0 then
                    nearFactory = f
                    -- Help text
                    BeginTextCommandDisplayHelp("STRING")
                    AddTextComponentSubstringPlayerName("اضغط ~INPUT_CONTEXT~ لفتح اللابتوب · "..f.name)
                    EndTextCommandDisplayHelp(0, false, true, -1)

                    if IsControlJustReleased(0, 51) then -- E
                        OpenLaptop(f.id)
                    end
                end
            end
        end
        Wait(sleep)
    end
end)

-- ============================================================================
-- Laptop open/close
-- ============================================================================
function OpenLaptop(factoryId)
    if laptopOpen then return end
    -- Optional: require laptop item
    -- local hasItem = QBCore.Functions.HasItem(Config.LaptopItem)
    -- if not hasItem then
    --     QBCore.Functions.Notify("تحتاج لابتوب الكارتيل", "error"); return
    -- end
    laptopOpen = true
    SetNuiFocus(true, true)
    sendNUI('open', { factoryId = factoryId, dashboardUrl = Config.WebDashboardURL })
end

RegisterNUICallback('close', function(_, cb)
    laptopOpen = false
    SetNuiFocus(false, false)
    cb({ ok = true })
end)

-- ============================================================================
-- Crafting NUI callback → server
-- ============================================================================
RegisterNUICallback('craft', function(data, cb)
    QBCore.Functions.TriggerCallback('cartel:server:craft', function(result)
        cb(result or { ok = false })
    end, data.recipeId, data.factoryId)
end)

-- Get inventory + status from server
RegisterNUICallback('getStatus', function(_, cb)
    QBCore.Functions.TriggerCallback('cartel:server:getStatus', function(status)
        cb(status or {})
    end)
end)

-- ============================================================================
-- Event: craft finished (server fires it)
-- ============================================================================
RegisterNetEvent('cartel:client:craftDone', function(recipe)
    QBCore.Functions.Notify('✅ اكتمل تصنيع: ' .. recipe.nameAr, 'success', 5000)
end)

-- ============================================================================
-- Commands
-- ============================================================================
RegisterCommand('cartel', function()
    if nearFactory then OpenLaptop(nearFactory.id) else
        QBCore.Functions.Notify("لست بالقرب من أي مصنع", "error")
    end
end)
