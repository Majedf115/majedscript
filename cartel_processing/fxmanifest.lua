fx_version 'cerulean'
game 'gta5'
lua54 'yes'

author 'Cartel Network'
description 'Cannabis Processing Labs + Laptop System (QBCore)'
version '1.0.0'

shared_scripts {
    '@qb-core/shared/locale.lua',
    'config.lua',
}

client_scripts {
    'client/main.lua',
    'client/nui.lua',
}

server_scripts {
    '@oxmysql/lib/MySQL.lua',
    'server/db.lua',
    'server/plants.lua',
    'server/factories.lua',
    'server/market.lua',
    'server/trades.lua',
    'server/notifications.lua',
    'server/main.lua',
}

ui_page 'nui/index.html'

files {
    'nui/index.html',
    'nui/style.css',
    'nui/script.js',
}

dependencies {
    'qb-core',
    'oxmysql',
}
