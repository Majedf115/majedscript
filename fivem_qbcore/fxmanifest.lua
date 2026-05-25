fx_version 'cerulean'
game 'gta5'

author 'Cartel Network'
description 'Cannabis Processing Labs + Laptop System for QBCore'
version '1.0.0'

shared_scripts {
    '@qb-core/shared/locale.lua',
    'config_processing.lua',
}

client_scripts {
    'client.lua',
}

server_scripts {
    'server.lua',
}

ui_page 'nui/index.html'

files {
    'nui/index.html',
    'nui/style.css',
    'nui/script.js',
}

dependencies {
    'qb-core',
}

lua54 'yes'
