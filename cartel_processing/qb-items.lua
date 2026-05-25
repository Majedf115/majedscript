-- ============================================================================
-- qb-items.lua — أضف هذه العناصر إلى qb-core/shared/items.lua
-- ============================================================================

-- ============== SEEDS ==============
['weed_seed']         = {['name'] = 'weed_seed',         ['label'] = 'بذرة قنب',          ['weight'] = 5,    ['type'] = 'item', ['image'] = 'weed_seed.png',         ['unique'] = false, ['useable'] = true,  ['shouldClose'] = true, ['combinable'] = nil, ['description'] = 'بذرة قنب عادية'},
['weed_seed_premium'] = {['name'] = 'weed_seed_premium', ['label'] = 'بذرة قنب ممتازة',    ['weight'] = 5,    ['type'] = 'item', ['image'] = 'weed_seed_premium.png', ['unique'] = false, ['useable'] = true,  ['shouldClose'] = true, ['combinable'] = nil, ['description'] = 'بذرة قنب ممتازة'},
['weed_seed_kush']    = {['name'] = 'weed_seed_kush',    ['label'] = 'بذرة كوش',          ['weight'] = 5,    ['type'] = 'item', ['image'] = 'weed_seed_kush.png',    ['unique'] = false, ['useable'] = true,  ['shouldClose'] = true, ['combinable'] = nil, ['description'] = 'بذرة كوش نادرة'},

-- ============== RAW MATERIALS ==============
['regular_buds']    = {['name'] = 'regular_buds',    ['label'] = 'براعم عادية',     ['weight'] = 50,   ['type'] = 'item', ['image'] = 'regular_buds.png',    ['unique'] = false, ['useable'] = false, ['shouldClose'] = true, ['combinable'] = nil, ['description'] = 'براعم قنب عادية مجففة'},
['premium_buds']    = {['name'] = 'premium_buds',    ['label'] = 'براعم ممتازة',     ['weight'] = 50,   ['type'] = 'item', ['image'] = 'premium_buds.png',    ['unique'] = false, ['useable'] = false, ['shouldClose'] = true, ['combinable'] = nil, ['description'] = 'براعم قنب ممتازة'},
['kush_buds']       = {['name'] = 'kush_buds',       ['label'] = 'براعم كوش',        ['weight'] = 50,   ['type'] = 'item', ['image'] = 'kush_buds.png',       ['unique'] = false, ['useable'] = false, ['shouldClose'] = true, ['combinable'] = nil, ['description'] = 'براعم كوش نادرة'},

-- ============== SUPPLIES ==============
['rolling_paper']    = {['name'] = 'rolling_paper',    ['label'] = 'ورق لف',           ['weight'] = 5,    ['type'] = 'item', ['image'] = 'rolling_paper.png',    ['unique'] = false, ['useable'] = false, ['shouldClose'] = true, ['combinable'] = nil, ['description'] = 'ورق لف السجائر'},
['chemical_solvent'] = {['name'] = 'chemical_solvent', ['label'] = 'مذيب كيميائي',     ['weight'] = 200,  ['type'] = 'item', ['image'] = 'chemical_solvent.png', ['unique'] = false, ['useable'] = false, ['shouldClose'] = true, ['combinable'] = nil, ['description'] = 'مذيب لاستخراج الزيوت'},

-- ============== PRODUCTS ==============
['hash']         = {['name'] = 'hash',         ['label'] = 'قطعة هاشيش',      ['weight'] = 100,  ['type'] = 'item', ['image'] = 'hash.png',         ['unique'] = false, ['useable'] = false, ['shouldClose'] = true, ['combinable'] = nil, ['description'] = 'قطعة هاشيش'},
['premium_hash'] = {['name'] = 'premium_hash', ['label'] = 'هاشيش ممتاز',      ['weight'] = 100,  ['type'] = 'item', ['image'] = 'premium_hash.png', ['unique'] = false, ['useable'] = false, ['shouldClose'] = true, ['combinable'] = nil, ['description'] = 'هاشيش جودة عالية'},
['hash_oil']     = {['name'] = 'hash_oil',     ['label'] = 'زيت هاشيش',        ['weight'] = 150,  ['type'] = 'item', ['image'] = 'hash_oil.png',     ['unique'] = false, ['useable'] = false, ['shouldClose'] = true, ['combinable'] = nil, ['description'] = 'زيت هاشيش مركز'},
['joint']        = {['name'] = 'joint',        ['label'] = 'سيجارة قنب',       ['weight'] = 10,   ['type'] = 'item', ['image'] = 'joint.png',        ['unique'] = false, ['useable'] = true,  ['shouldClose'] = true, ['combinable'] = nil, ['description'] = 'سيجارة قنب جاهزة'},
['kush_joint']   = {['name'] = 'kush_joint',   ['label'] = 'سيجارة كوش',       ['weight'] = 10,   ['type'] = 'item', ['image'] = 'kush_joint.png',   ['unique'] = false, ['useable'] = true,  ['shouldClose'] = true, ['combinable'] = nil, ['description'] = 'سيجارة كوش فاخرة'},
['hash_bar']     = {['name'] = 'hash_bar',     ['label'] = 'قالب هاشيش كبير', ['weight'] = 1000, ['type'] = 'item', ['image'] = 'hash_bar.png',     ['unique'] = false, ['useable'] = false, ['shouldClose'] = true, ['combinable'] = nil, ['description'] = 'قالب هاشيش 1KG'},

-- ============== LAPTOP ==============
['cartel_laptop'] = {['name'] = 'cartel_laptop', ['label'] = 'لابتوب الكارتيل', ['weight'] = 2000, ['type'] = 'item', ['image'] = 'cartel_laptop.png', ['unique'] = true, ['useable'] = true, ['shouldClose'] = true, ['combinable'] = nil, ['description'] = 'لابتوب مشفر للوصول لشبكة الكارتيل'},
