-- ============================================================================
-- server/db.lua — Database helpers + bootstrap
-- ============================================================================

DB = {}

-- ====== Stats ======
function DB.GetStats(citizenid)
    local row = MySQL.single.await('SELECT * FROM cartel_stats WHERE citizenid = ?', { citizenid })
    if not row then
        MySQL.insert.await('INSERT INTO cartel_stats (citizenid) VALUES (?)', { citizenid })
        return { xp = 0, level = 1, total_harvested = 0, total_crafted = 0, total_sold = 0, taxes_paid = 0, money_earned = 0 }
    end
    return row
end

function DB.AddXP(citizenid, xp)
    local stats = DB.GetStats(citizenid)
    local newXP = stats.xp + xp
    local newLevel = math.max(1, math.floor(newXP / Config.XPPerLevel) + 1)
    MySQL.update.await('UPDATE cartel_stats SET xp = ?, level = ? WHERE citizenid = ?', { newXP, newLevel, citizenid })
    if newLevel > stats.level then
        DB.AddNotification(citizenid, 'level_up', '🎉 تهانينا! وصلت للمستوى ' .. newLevel)
        return true, newLevel
    end
    return false, newLevel
end

function DB.IncStat(citizenid, field, amount)
    MySQL.update.await(('UPDATE cartel_stats SET %s = %s + ? WHERE citizenid = ?'):format(field, field), { amount, citizenid })
end

-- ====== Notifications ======
function DB.AddNotification(citizenid, ntype, message)
    MySQL.insert.await('INSERT INTO cartel_notifications (citizenid, ntype, message) VALUES (?, ?, ?)', { citizenid, ntype, message })
    -- Push to client if online
    local src = QBCore.Functions.GetPlayerByCitizenId(citizenid)
    if src then
        TriggerClientEvent('cartel:client:notify', src.PlayerData.source, { type = ntype, message = message })
    end
end

function DB.GetNotifications(citizenid, limit)
    return MySQL.query.await(
        'SELECT id, ntype, message, is_read, created_at FROM cartel_notifications WHERE citizenid = ? ORDER BY created_at DESC LIMIT ?',
        { citizenid, limit or 50 }
    )
end

function DB.MarkNotificationsRead(citizenid)
    MySQL.update.await('UPDATE cartel_notifications SET is_read = 1 WHERE citizenid = ? AND is_read = 0', { citizenid })
end

-- ====== Bootstrap: ensure tables + seed market ======
CreateThread(function()
    -- Wait for oxmysql to be ready
    while not MySQL do Wait(100) end
    Wait(1000)
    -- Seed market prices if empty
    local rows = MySQL.query.await('SELECT COUNT(*) AS c FROM cartel_market')
    if rows and rows[1] and rows[1].c == 0 then
        for _, item in ipairs(Config.MarketItems) do
            MySQL.insert.await('INSERT INTO cartel_market (item_id, current_price) VALUES (?, ?)', { item.id, item.basePrice })
            MySQL.insert.await('INSERT INTO cartel_market_history (item_id, price) VALUES (?, ?)', { item.id, item.basePrice })
        end
        print('^2[CARTEL]^7 Market seeded with ' .. #Config.MarketItems .. ' items')
    end
end)
