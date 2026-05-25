-- ============================================================================
-- server/notifications.lua — Notification utility
-- ============================================================================

CartelNotifications = {}

function CartelNotifications.Get(citizenid, limit)
    return DB.GetNotifications(citizenid, limit)
end

function CartelNotifications.MarkRead(citizenid)
    DB.MarkNotificationsRead(citizenid)
end
