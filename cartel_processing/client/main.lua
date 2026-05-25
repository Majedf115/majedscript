-- ============================================================================
-- client/main.lua — Map blips, factory zones, planting zone, commands
-- ============================================================================

local QBCore = exports['qb-core']:GetCoreObject()

local nearFactory = nil
local inPlantZone = false

-- ====== Notify helper ======
local function notify(text, kind)
    if Config.NotifyType == 'ox' then
        lib.notify({ description = text, type = kind or 'inform' })
    else
        QBCore.Functions.Notify(text, kind or 'primary')
    end
end

-- ====== Create map blips ======
CreateThread(function()
    -- Factory blips
    for _, f in ipairs(Config.Factories) do
        local blip = AddBlipForCoord(f.coords.x, f.coords.y, f.coords.z)
        SetBlipSprite(blip, f.blip.sprite)
        SetBlipColour(blip, f.blip.color)
        SetBlipScale(blip, f.blip.scale)
        SetBlipDisplay(blip, 4)
        SetBlipAsShortRange(blip, true)
        BeginTextCommandSetBlipName('STRING')
        AddTextComponentString(f.nameEn)
        EndTextCommandSetBlipName(blip)
    end

    -- Plant zone blip
    local pz = Config.PlantZone
    if pz then
        local blip = AddBlipForCoord(pz.coords.x, pz.coords.y, pz.coords.z)
        SetBlipSprite(blip, pz.blip.sprite)
        SetBlipColour(blip, pz.blip.color)
        SetBlipScale(blip, pz.blip.scale)
        SetBlipDisplay(blip, 4)
        SetBlipAsShortRange(blip, true)
        BeginTextCommandSetBlipName('STRING')
        AddTextComponentString(pz.blip.name)
        EndTextCommandSetBlipName(blip)
    end
end)

-- ====== Factory marker + interaction ======
CreateThread(function()
    while true do
        local sleep = 1000
        local ped = PlayerPedId()
        local pos = GetEntityCoords(ped)
        nearFactory = nil

        for _, f in ipairs(Config.Factories) do
            local dist = #(pos - f.coords)
            if dist < 25.0 then
                sleep = 0
                DrawMarker(
                    1, f.coords.x, f.coords.y, f.coords.z - 0.95,
                    0,0,0, 0,0,0,
                    1.5, 1.5, 1.0,
                    0, 255, 102, 100,
                    false, true, 2, false, nil, nil, false
                )
                if dist < 2.0 then
                    nearFactory = f
                    DisplayHelpText('اضغط ~INPUT_CONTEXT~ لفتح اللابتوب · ' .. f.name)
                    if IsControlJustReleased(0, 51) then  -- E
                        OpenLaptop(f.id)
                    end
                end
            end
        end
        Wait(sleep)
    end
end)

-- ====== Plant zone detection ======
CreateThread(function()
    local pz = Config.PlantZone
    if not pz then return end
    while true do
        local sleep = 1500
        local pos = GetEntityCoords(PlayerPedId())
        local dist = #(pos - pz.coords)
        if dist < pz.radius then
            inPlantZone = true
            sleep = 0
            if dist < 2.5 then
                DisplayHelpText('~g~منطقة الزراعة~s~ · افتح اللابتوب لزرع نبتة')
            end
        else
            inPlantZone = false
        end
        Wait(sleep)
    end
end)

function DisplayHelpText(text)
    BeginTextCommandDisplayHelp('STRING')
    AddTextComponentSubstringPlayerName(text)
    EndTextCommandDisplayHelp(0, false, true, -1)
end

-- ====== Open command ======
RegisterCommand(Config.OpenCommand, function()
    OpenLaptop(nearFactory and nearFactory.id or nil)
end)
RegisterKeyMapping(Config.OpenCommand, 'فتح لابتوب الكارتيل', 'keyboard', 'F6')

-- ====== Usable item: laptop ======
if Config.RequireLaptopItem then
    -- Server side should TriggerClientEvent('cartel:client:openLaptop', src) when used
end

RegisterNetEvent('cartel:client:openLaptop', function()
    OpenLaptop()
end)

-- ====== Notifications push from server ======
RegisterNetEvent('cartel:client:notify', function(data)
    notify(data.message, 'primary')
end)

-- Expose notify for nui.lua
function _CartelNotify(msg, kind) notify(msg, kind) end
function _CartelInZone() return inPlantZone end
