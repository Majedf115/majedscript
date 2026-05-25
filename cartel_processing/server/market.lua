-- ============================================================================
-- server/market.lua — Dynamic price market
-- ============================================================================

CartelMarket = {}

function CartelMarket.GetAll()
    local rows = MySQL.query.await('SELECT * FROM cartel_market') or {}
    local result = {}
    for _, m in ipairs(Config.MarketItems) do
        local row = nil
        for _, r in ipairs(rows) do if r.item_id == m.id then row = r break end end
        local price = row and row.current_price or m.basePrice
        local history = MySQL.query.await(
            'SELECT price, UNIX_TIMESTAMP(ts) AS ts FROM cartel_market_history WHERE item_id = ? ORDER BY ts DESC LIMIT 30',
            { m.id }
        ) or {}
        -- reverse so oldest first
        local hist = {}
        for i = #history, 1, -1 do table.insert(hist, history[i]) end
        local prev = #hist >= 2 and hist[#hist - 1].price or price
        local changePct = math.floor((price - prev) / math.max(1, prev) * 1000) / 10
        table.insert(result, {
            id = m.id,
            nameAr = m.nameAr,
            basePrice = m.basePrice,
            currentPrice = price,
            changePct = changePct,
            history = hist,
        })
    end
    return result
end

function CartelMarket.GetPrice(itemId)
    local row = MySQL.single.await('SELECT current_price FROM cartel_market WHERE item_id = ?', { itemId })
    return row and row.current_price or 0
end

function CartelMarket.Sell(playerSrc, itemId, qty)
    local Player = QBCore.Functions.GetPlayer(playerSrc)
    if not Player then return false, "Player not found" end
    local has = Player.Functions.GetItemByName(itemId)
    if not has or has.amount < qty then return false, "لا تملك ما يكفي" end
    local price = CartelMarket.GetPrice(itemId)
    if price == 0 then return false, "غير قابل للبيع" end
    local earned = price * qty
    Player.Functions.RemoveItem(itemId, qty)
    Player.Functions.AddMoney('cash', earned, 'cartel-sell')
    DB.AddXP(Player.PlayerData.citizenid, qty)
    DB.IncStat(Player.PlayerData.citizenid, 'total_sold', qty)
    DB.IncStat(Player.PlayerData.citizenid, 'money_earned', earned)
    return true, earned
end

-- ====== Price update loop ======
CreateThread(function()
    Wait(5000)
    while true do
        Wait(Config.MarketUpdateMinutes * 60 * 1000)
        for _, m in ipairs(Config.MarketItems) do
            local row = MySQL.single.await('SELECT current_price FROM cartel_market WHERE item_id = ?', { m.id })
            local current = row and row.current_price or m.basePrice
            local change = (math.random() - 0.5) * 0.5  -- +/- 25%
            local newPrice = math.max(math.floor(m.basePrice * 0.5),
                              math.min(math.floor(m.basePrice * 2.0),
                                       math.floor(current * (1 + change))))
            MySQL.update.await('UPDATE cartel_market SET current_price = ?, last_updated = NOW() WHERE item_id = ?',
                { newPrice, m.id })
            MySQL.insert.await('INSERT INTO cartel_market_history (item_id, price) VALUES (?, ?)',
                { m.id, newPrice })
            -- Prune history: keep last 50
            MySQL.update.await([[DELETE FROM cartel_market_history WHERE item_id = ? AND id NOT IN
                (SELECT id FROM (SELECT id FROM cartel_market_history WHERE item_id = ? ORDER BY ts DESC LIMIT 50) AS t)]],
                { m.id, m.id })
        end
        print('^2[CARTEL]^7 Market prices updated')
    end
end)
