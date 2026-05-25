-- ============================================================================
-- server/trades.lua — Player-to-Player marketplace
-- ============================================================================

CartelTrades = {}

function CartelTrades.GetOpen()
    return MySQL.query.await("SELECT * FROM cartel_trades WHERE status = 'open' ORDER BY created_at DESC LIMIT 50") or {}
end

function CartelTrades.Create(playerSrc, item, qty, price)
    local Player = QBCore.Functions.GetPlayer(playerSrc)
    if not Player then return false, "Player not found" end
    if qty < 1 or price < 1 then return false, "قيم غير صالحة" end
    local has = Player.Functions.GetItemByName(item)
    if not has or has.amount < qty then return false, "لا تملك ما يكفي" end
    Player.Functions.RemoveItem(item, qty)
    local id = MySQL.insert.await(
        'INSERT INTO cartel_trades (seller_id, seller_name, item, qty, price) VALUES (?, ?, ?, ?, ?)',
        { Player.PlayerData.citizenid, Player.PlayerData.charinfo.firstname, item, qty, price }
    )
    return true, id
end

function CartelTrades.Cancel(playerSrc, tradeId)
    local Player = QBCore.Functions.GetPlayer(playerSrc)
    if not Player then return false, "Player not found" end
    local t = MySQL.single.await("SELECT * FROM cartel_trades WHERE id = ? AND seller_id = ? AND status = 'open'",
        { tradeId, Player.PlayerData.citizenid })
    if not t then return false, "العرض غير موجود" end
    Player.Functions.AddItem(t.item, t.qty)
    MySQL.update.await("UPDATE cartel_trades SET status = 'cancelled' WHERE id = ?", { tradeId })
    return true
end

function CartelTrades.Buy(playerSrc, tradeId)
    local Player = QBCore.Functions.GetPlayer(playerSrc)
    if not Player then return false, "Player not found" end
    local t = MySQL.single.await("SELECT * FROM cartel_trades WHERE id = ? AND status = 'open'", { tradeId })
    if not t then return false, "العرض غير متاح" end
    if t.seller_id == Player.PlayerData.citizenid then return false, "لا يمكن شراء عرضك" end
    if Player.PlayerData.money.cash < t.price then return false, "لا تملك المال الكافي" end
    Player.Functions.RemoveMoney('cash', t.price, 'cartel-trade-buy')
    Player.Functions.AddItem(t.item, t.qty)
    -- Pay seller (offline or online)
    local seller = QBCore.Functions.GetPlayerByCitizenId(t.seller_id)
    if seller then
        seller.Functions.AddMoney('cash', t.price, 'cartel-trade-sell')
    else
        -- bank-deposit for offline
        local offlinePlayer = QBCore.Player.GetOfflinePlayer(t.seller_id)
        if offlinePlayer then
            offlinePlayer.PlayerData.money.bank = (offlinePlayer.PlayerData.money.bank or 0) + t.price
            QBCore.Player.SaveOffline(offlinePlayer.PlayerData)
        end
    end
    MySQL.update.await("UPDATE cartel_trades SET status = 'completed', buyer_id = ? WHERE id = ?",
        { Player.PlayerData.citizenid, tradeId })
    DB.AddNotification(t.seller_id, 'trade_sold', '💰 تم بيع ' .. t.qty .. 'x ' .. t.item .. ' بـ $' .. t.price)
    return true
end
