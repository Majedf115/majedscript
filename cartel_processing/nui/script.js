// ============================================================================
// script.js — Cartel OS Laptop NUI Logic
// ============================================================================

const $ = (q) => document.querySelector(q);
const $$ = (q) => document.querySelectorAll(q);

const state = {
  data: null,
  currentPage: 'plants',
  factoryId: null,
  selectedMarket: null,
  selectedFactory: null,
  inPlantZone: false,
};

const RESOURCE = (window.GetParentResourceName ? GetParentResourceName() : 'cartel_processing');
const POST = async (event, body = {}) => {
  try {
    const r = await fetch(`https://${RESOURCE}/${event}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return await r.json();
  } catch (e) { return { ok: false, error: String(e) }; }
};

// ============================================================================
// Toast
// ============================================================================
function toast(msg, kind = 'success') {
  const c = $('#toast-container');
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.textContent = msg;
  c.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity 0.4s'; }, 3500);
  setTimeout(() => el.remove(), 4000);
}

// ============================================================================
// Message Handler from Lua
// ============================================================================
window.addEventListener('message', (event) => {
  const { action, data, factoryId, inPlantZone } = event.data || {};
  if (action === 'open') {
    state.data = data;
    state.factoryId = factoryId;
    state.inPlantZone = !!inPlantZone;
    $('#app').classList.remove('hidden');
    if (factoryId) state.currentPage = 'factories';
    if (data.config?.factories?.length) state.selectedFactory = factoryId || data.config.factories[0].id;
    if (data.market?.length) state.selectedMarket = data.market[0].id;
    render();
  } else if (action === 'refresh') {
    state.data = data;
    state.inPlantZone = !!inPlantZone;
    render();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeApp();
});

$('#close-btn').addEventListener('click', closeApp);

async function closeApp() {
  $('#app').classList.add('hidden');
  await POST('close');
}

$$('.nav-item').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.currentPage = btn.dataset.page;
    $$('.nav-item').forEach(b => b.classList.toggle('active', b === btn));
    render();
  });
});

// ============================================================================
// Top bar live update
// ============================================================================
setInterval(() => {
  const t = new Date();
  $('#topbar-time').textContent = t.toLocaleTimeString('en-GB', { hour12: false });
}, 1000);

// Refresh every 5s
setInterval(() => { if (!$('#app').classList.contains('hidden')) POST('refresh'); }, 5000);

// ============================================================================
// Master Render
// ============================================================================
function render() {
  if (!state.data) return;
  const d = state.data;
  // Topbar
  $('#topbar-citizenid').textContent = d.player.citizenid;
  $('#topbar-money').textContent = `$${(d.player.money || 0).toLocaleString()}`;
  $('#op-name').textContent = d.player.name;
  $('#op-level').textContent = `LVL ${d.stats.level} · ${d.stats.xp} XP`;

  const unread = (d.notifications || []).filter(n => !n.is_read).length;
  const badge = $('#unread-badge');
  if (unread > 0) { badge.textContent = unread; badge.classList.remove('hidden'); }
  else badge.classList.add('hidden');

  // active nav
  $$('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.page === state.currentPage));

  const c = $('#content');
  if (state.currentPage === 'plants') c.innerHTML = renderPlants(d);
  else if (state.currentPage === 'factories') c.innerHTML = renderFactories(d);
  else if (state.currentPage === 'market') c.innerHTML = renderMarket(d);
  else if (state.currentPage === 'trading') c.innerHTML = renderTrading(d);
  else if (state.currentPage === 'stats') c.innerHTML = renderStats(d);
  else if (state.currentPage === 'notifications') c.innerHTML = renderNotifications(d);

  bindPageHandlers();
}

// ============================================================================
// PLANTS PAGE
// ============================================================================
function renderPlants(d) {
  const strainLabels = { regular: 'عادي', premium: 'ممتاز', kush: 'كوش' };
  const plants = d.plants || [];
  const plantCards = plants.map(p => {
    const ready = p.growth >= 100;
    const lowWater = p.water < 20;
    const lowHealth = p.health < 40;
    return `
      <div class="card ${ready ? 'ready' : 'hover'}">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:16px;">
          <div>
            <div class="card-label strain-${p.strain}">${strainLabels[p.strain]?.toUpperCase() || 'REGULAR'}</div>
            <div class="card-title">نبتة #${p.id}</div>
          </div>
          <div class="card-icon-box">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19.2 2.96c1.4 3.5.5 6.7-1.8 9.2-2.7 3-5.5 4-6.4 7.8Z"/></svg>
          </div>
        </div>

        <div style="margin-bottom:12px;">
          ${bar('WATER', p.water, '#3B82F6', lowWater)}
          ${bar('HEALTH', p.health, '#00FF66', lowHealth)}
          ${bar('GROWTH', p.growth, '#F59E0B', false)}
        </div>

        ${p.has_insects ? '<div class="alert-box">⚠ تحذير: حشرات مكتشفة</div>' : ''}

        <div class="btn-row">
          <button class="btn" data-plant-water="${p.id}">💧 WATER</button>
          ${p.has_insects ? `<button class="btn danger" data-plant-treat="${p.id}">🦟 TREAT $${d.config.tax_percent ? 100 : 100}</button>` : ''}
          <button class="btn primary" data-plant-harvest="${p.id}" ${ready ? '' : 'disabled'}>✂ HARVEST</button>
        </div>
      </div>
    `;
  }).join('');

  const max = d.config.max_plants || 8;
  const canPlant = plants.length < max;

  const plantBtns = canPlant ? `
    <div class="card" style="margin-bottom:16px;">
      <div class="section-label">// PLANT NEW SEED (${plants.length}/${max})</div>
      ${state.inPlantZone ? '' : '<div class="alert-box" style="background:rgba(245,158,11,0.1);border-color:rgba(245,158,11,0.4);color:#FCD34D;">يجب التواجد في منطقة الزراعة</div>'}
      <div class="btn-row">
        <button class="btn" data-seed="regular" ${state.inPlantZone ? '' : 'disabled'}>🌱 عادي</button>
        <button class="btn" data-seed="premium" ${state.inPlantZone ? '' : 'disabled'}>✨ ممتاز</button>
        <button class="btn" data-seed="kush" ${state.inPlantZone ? '' : 'disabled'}>💎 كوش</button>
      </div>
    </div>
  ` : '';

  return `
    <div class="page-header">
      <div class="page-label">// CULTIVATION_MODULE</div>
      <div class="page-title">نباتاتي</div>
      <div class="page-subtitle">Real-time plant monitoring · ${plants.length}/${max} active</div>
    </div>
    ${plantBtns}
    ${plants.length === 0 ? emptyState('لا توجد نباتات') : `<div class="grid grid-3">${plantCards}</div>`}
  `;
}

function bar(label, val, color, warn) {
  const c = warn ? '#EF4444' : color;
  return `
    <div class="statbar">
      <div class="statbar-head"><span class="label">${label}</span><span class="val" style="color:${c}">${val}%</span></div>
      <div class="statbar-track"><div class="statbar-fill" style="width:${val}%;background:${c};box-shadow:0 0 6px ${c}"></div></div>
    </div>
  `;
}

// ============================================================================
// FACTORIES PAGE
// ============================================================================
function renderFactories(d) {
  const factories = d.config.factories || [];
  const recipes = d.config.recipes || [];
  const jobs = d.jobs || [];
  const inv = d.inventory || {};

  const factoryCards = factories.map(f => {
    const fJobs = jobs.filter(j => j.factory_id === f.id);
    const queueHtml = fJobs.length ? `
      <div style="border-top:1px solid #27272A;padding-top:10px;margin-top:10px;">
        <div class="section-label" style="margin:0 0 6px;">QUEUE (${fJobs.length})</div>
        ${fJobs.map(j => {
          const recipe = recipes.find(r => r.id === j.recipe_id);
          return `<div class="queue-item"><span>${recipe?.nameAr || j.recipe_id}</span><span class="timer" data-finish="${j.finish_at}">--:--</span></div>`;
        }).join('')}
      </div>
    ` : '';
    return `
      <div class="card hover ${state.selectedFactory === f.id ? 'active' : ''}" data-factory="${f.id}" style="cursor:pointer;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;">
          <div>
            <div class="card-title">${f.name}</div>
            <div style="color:#71717A;font-size:10px;margin-top:4px;">[${f.coords.x.toFixed(1)}, ${f.coords.y.toFixed(1)}]</div>
          </div>
          <div class="card-icon-box">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 20a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8l-7 5V8l-7 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/></svg>
          </div>
        </div>
        ${queueHtml}
      </div>
    `;
  }).join('');

  const recipeCards = recipes.map(r => {
    const lockedByLevel = d.stats.level < r.minLevel;
    const hasAll = !lockedByLevel && Object.entries(r.required).every(([k, q]) => (inv[k] || 0) >= q);
    const reqLines = Object.entries(r.required).map(([k, q]) => {
      const have = (inv[k] || 0) >= q;
      return `<div class="req-line ${have ? 'have' : 'miss'}"><span>${k}</span><span>${inv[k]||0}/${q}</span></div>`;
    }).join('');
    return `
      <div class="card hover">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:14px;">
          <div>
            <div class="card-label">${r.nameEn.toUpperCase()}</div>
            <div class="card-title">${r.nameAr}</div>
          </div>
          <div class="card-icon-box">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/></svg>
          </div>
        </div>
        <div style="border-bottom:1px solid #27272A;padding-bottom:10px;margin-bottom:10px;">${reqLines}</div>
        <div style="display:flex;justify-content:space-between;font-size:10px;margin-bottom:10px;">
          <span style="color:#71717A;">⏱ ${r.processingSeconds}s</span>
          <span style="color:#F59E0B;">+${r.xpReward} XP · LVL ${r.minLevel}+</span>
        </div>
        <button class="btn primary" data-craft="${r.id}" ${hasAll ? '' : 'disabled'}>
          ${lockedByLevel ? `🔒 LEVEL ${r.minLevel}` : '⚡ CRAFT'}
        </button>
      </div>
    `;
  }).join('');

  const invList = Object.entries(inv).filter(([k, v]) => v > 0).map(([k, v]) =>
    `<div class="row"><span class="k">${k}</span><span class="v">×${v}</span></div>`
  ).join('') || '<div style="color:#52525B;font-size:11px;">EMPTY</div>';

  return `
    <div class="page-header">
      <div class="page-label">// PROCESSING_LABS</div>
      <div class="page-title">المصانع</div>
      <div class="page-subtitle">Tax rate: <span style="color:#00FF66;">${d.config.tax_percent}%</span> · 6 recipes available</div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 2fr;gap:20px;">
      <div>
        <div class="section-label">// FACTORY_NODES</div>
        <div style="display:flex;flex-direction:column;gap:12px;">${factoryCards}</div>
        <div class="card" style="margin-top:16px;">
          <div class="section-label" style="margin:0 0 10px;">// INVENTORY</div>
          <div class="inventory-list">${invList}</div>
        </div>
      </div>
      <div>
        <div class="section-label">// RECIPES → ${factories.find(f => f.id === state.selectedFactory)?.name || 'اختر مصنع'}</div>
        <div class="grid grid-2">${recipeCards}</div>
      </div>
    </div>
  `;
}

// ============================================================================
// MARKET PAGE
// ============================================================================
function renderMarket(d) {
  const items = d.market || [];
  const sel = items.find(x => x.id === state.selectedMarket) || items[0];
  if (!state.selectedMarket && sel) state.selectedMarket = sel.id;

  const rows = items.map(it => {
    const up = it.changePct >= 0;
    return `
      <div class="market-row ${state.selectedMarket === it.id ? 'active' : ''}" data-market="${it.id}">
        <div>
          <div class="name-ar">${it.nameAr}</div>
          <div style="color:#52525B;font-size:9px;letter-spacing:0.1em;">${it.id}</div>
        </div>
        <div class="price">$${it.currentPrice.toLocaleString()}</div>
        <div class="change ${up ? 'up' : 'down'}">${up?'▲':'▼'} ${up?'+':''}${it.changePct}%</div>
      </div>
    `;
  }).join('');

  let chartHtml = '';
  let sellHtml = '';
  if (sel) {
    const hist = sel.history || [];
    const prices = hist.map(h => h.price);
    const min = Math.min(...prices, sel.currentPrice);
    const max = Math.max(...prices, sel.currentPrice);
    const range = Math.max(1, max - min);
    const w = 500, h = 140;
    const pts = prices.length ? prices.map((p, i) => {
      const x = (i / Math.max(1, prices.length - 1)) * w;
      const y = h - ((p - min) / range) * h;
      return `${x},${y}`;
    }).join(' ') : '';
    chartHtml = `
      <div class="card">
        <div style="display:flex;justify-content:space-between;margin-bottom:12px;">
          <div>
            <div class="card-label">${sel.id.toUpperCase()}</div>
            <div class="card-title">${sel.nameAr}</div>
          </div>
          <div style="text-align:left;">
            <div style="color:#00FF66;font-family:'Unbounded',sans-serif;font-weight:900;font-size:28px;">$${sel.currentPrice.toLocaleString()}</div>
            <div class="change ${sel.changePct>=0?'up':'down'}">${sel.changePct>=0?'+':''}${sel.changePct}%</div>
          </div>
        </div>
        <div class="chart-container">
          <svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" class="chart-svg">
            <defs>
              <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#00FF66" stop-opacity="0.5"/>
                <stop offset="100%" stop-color="#00FF66" stop-opacity="0"/>
              </linearGradient>
            </defs>
            ${pts ? `<polyline points="${pts}" class="chart-line"/>
                     <polygon points="0,${h} ${pts} ${w},${h}" class="chart-area"/>` : ''}
          </svg>
        </div>
      </div>
    `;
    const have = d.inventory[sel.id] || 0;
    sellHtml = `
      <div class="card" style="margin-top:16px;">
        <div class="section-label">// SELL_TO_MARKET · YOU HAVE: <span style="color:#00FF66;">${have}</span></div>
        <div style="display:flex;gap:10px;align-items:flex-end;">
          <input type="number" id="sell-qty" value="1" min="1" max="${have}" />
          <div style="font-size:11px;color:#71717A;">
            TOTAL:<br><span id="sell-total" style="color:#00FF66;font-size:18px;">$${sel.currentPrice}</span>
          </div>
          <button class="btn primary" data-sell="${sel.id}" ${have>0 ? '' : 'disabled'}>💰 SELL</button>
        </div>
      </div>
    `;
  }

  return `
    <div class="page-header">
      <div class="page-label">// MARKET_TERMINAL</div>
      <div class="page-title">السوق</div>
      <div class="page-subtitle">Live prices · Updates every 30 min</div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1.4fr;gap:20px;">
      <div class="card" style="padding:0;">
        <div style="padding:12px 16px;border-bottom:1px solid #27272A;" class="section-label">// PRICE_FEED</div>
        ${rows}
      </div>
      <div>${chartHtml}${sellHtml}</div>
    </div>
  `;
}

// ============================================================================
// TRADING PAGE
// ============================================================================
function renderTrading(d) {
  const trades = d.trades || [];
  const inv = d.inventory || {};
  const invItems = Object.entries(inv).filter(([, v]) => v > 0);

  const myCid = d.player.citizenid;
  const rows = trades.map(t => {
    const mine = t.seller_id === myCid;
    return `
      <div class="trade-row">
        <div class="seller">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          ${t.seller_name}${mine?'<span class="you">(YOU)</span>':''}
        </div>
        <div>${t.item}</div>
        <div style="color:#A1A1AA;">×${t.qty}</div>
        <div style="color:#00FF66;">$${t.price.toLocaleString()}</div>
        <div style="text-align:left;">
          ${mine
            ? `<button class="btn danger" data-trade-cancel="${t.id}">✕ CANCEL</button>`
            : `<button class="btn primary" data-trade-buy="${t.id}">BUY</button>`}
        </div>
      </div>
    `;
  }).join('');

  const itemOpts = invItems.map(([k, v]) => `<option value="${k}">${k} (${v})</option>`).join('');

  return `
    <div class="page-header">
      <div class="page-label">// P2P_EXCHANGE</div>
      <div class="page-title">التجارة</div>
      <div class="page-subtitle">Trade directly with other operators</div>
    </div>

    <div class="card" style="margin-bottom:16px;">
      <div class="section-label">// CREATE_LISTING</div>
      <div style="display:grid;grid-template-columns:2fr 1fr 1fr auto;gap:10px;">
        <select id="trade-item"><option value="">-- اختر مادة --</option>${itemOpts}</select>
        <input type="number" id="trade-qty" placeholder="QTY" min="1" value="1" />
        <input type="number" id="trade-price" placeholder="PRICE $" min="1" value="100" />
        <button class="btn primary" id="trade-create">📦 LIST</button>
      </div>
    </div>

    <div class="card" style="padding:0;">
      <div class="section-label" style="padding:12px 16px;border-bottom:1px solid #27272A;display:flex;justify-content:space-between;">
        <span>// ACTIVE_OFFERS (${trades.length})</span>
        <span>SELLER / ITEM / QTY / PRICE / ACTION</span>
      </div>
      ${trades.length === 0 ? emptyState('// NO_ACTIVE_OFFERS') : rows}
    </div>
  `;
}

// ============================================================================
// STATS PAGE
// ============================================================================
function renderStats(d) {
  const s = d.stats;
  const achievements = [
    { label: 'FIRST_HARVEST', done: s.total_harvested >= 1 },
    { label: '100_PLANTS', done: s.total_harvested >= 100 },
    { label: 'FACTORY_OPS', done: s.total_crafted >= 10 },
    { label: 'MARKET_TRADER', done: s.total_sold >= 50 },
    { label: 'TAX_PAYER', done: s.taxes_paid >= 1000 },
    { label: 'MILLIONAIRE', done: s.money_earned >= 1000000 },
    { label: 'LVL_5', done: s.level >= 5 },
    { label: 'LVL_10', done: s.level >= 10 },
  ];

  return `
    <div class="page-header">
      <div class="page-label">// PERFORMANCE_METRICS</div>
      <div class="page-title">الإحصائيات</div>
    </div>
    <div class="xp-block">
      <div class="xp-row">
        <div>
          <div class="section-label" style="margin:0 0 6px;">// OPERATOR_LEVEL</div>
          <div class="lvl-big">${s.level}</div>
        </div>
        <div>
          <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:6px;">
            <span style="color:#71717A;letter-spacing:0.2em;">XP PROGRESS</span>
            <span style="color:#00FF66;">${s.xp} / ${s.next_level_xp} XP</span>
          </div>
          <div class="xp-bar"><div class="xp-fill" style="width:${s.progress_pct}%"></div></div>
          <div style="color:#52525B;font-size:10px;letter-spacing:0.1em;margin-top:6px;">${s.progress_pct}% TO NEXT LEVEL</div>
        </div>
      </div>
    </div>

    <div class="grid grid-3" style="margin-bottom:20px;">
      ${statMini('CASH', '$' + (d.player.money||0).toLocaleString())}
      ${statMini('HARVESTED', s.total_harvested)}
      ${statMini('CRAFTED', s.total_crafted)}
      ${statMini('SOLD', s.total_sold)}
      ${statMini('TAXES', '$' + s.taxes_paid.toLocaleString(), 'amber')}
      ${statMini('EARNED', '$' + s.money_earned.toLocaleString())}
    </div>

    <div class="card">
      <div class="section-label">// ACHIEVEMENTS</div>
      <div class="achievements">
        ${achievements.map(a => `<div class="ach ${a.done?'done':''}">${a.done?'✓':'○'} ${a.label}</div>`).join('')}
      </div>
    </div>
  `;
}

function statMini(label, val, klass = '') {
  return `<div class="stat-mini ${klass}">
    <div class="label">${label}</div>
    <div class="val">${val}</div>
  </div>`;
}

// ============================================================================
// NOTIFICATIONS PAGE
// ============================================================================
function renderNotifications(d) {
  const list = d.notifications || [];
  const unread = list.filter(n => !n.is_read).length;

  const ICONS = {
    water_needed: '💧',
    harvest_ready: '🌿',
    harvest_done: '✂',
    factory_complete: '⚙',
    level_up: '🏆',
    trade_sold: '💰',
    insects: '🐛',
    welcome: '✦',
  };

  return `
    <div class="page-header">
      <div class="page-label">// ALERT_LOG</div>
      <div class="page-title">التنبيهات</div>
      <div class="page-subtitle">${unread > 0 ? `<span style="color:#00FF66;">${unread} غير مقروءة</span>` : 'كل التنبيهات مقروءة'}</div>
    </div>
    ${unread > 0 ? `<button class="btn" id="mark-read" style="margin-bottom:14px;">✓ MARK_ALL_READ</button>` : ''}
    ${list.length === 0
      ? emptyState('// NO_ALERTS')
      : list.map(n => `
          <div class="notif ${n.is_read ? 'read' : 'unread'}">
            <div class="icon">${ICONS[n.ntype] || '✦'}</div>
            <div class="msg">${n.message}</div>
            <div class="time">${timeAgo(n.created_at)}</div>
          </div>`).join('')}
  `;
}

function timeAgo(ts) {
  if (!ts) return '';
  const d = new Date(ts.replace(' ', 'T') + 'Z');
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return 'الآن';
  if (diff < 3600) return `قبل ${Math.floor(diff/60)} د`;
  if (diff < 86400) return `قبل ${Math.floor(diff/3600)} س`;
  return `قبل ${Math.floor(diff/86400)} ي`;
}

function emptyState(text) {
  return `<div class="empty">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
    ${text}
  </div>`;
}

// ============================================================================
// Bind handlers after each render
// ============================================================================
function bindPageHandlers() {
  // Plants
  $$('[data-plant-water]').forEach(b => b.onclick = async () => {
    const r = await POST('plantWater', { id: parseInt(b.dataset.plantWater) });
    r.ok ? toast('💧 تم الري') : toast(r.error || 'فشل', 'error');
  });
  $$('[data-plant-treat]').forEach(b => b.onclick = async () => {
    const r = await POST('plantTreat', { id: parseInt(b.dataset.plantTreat) });
    r.ok ? toast('✓ تمت إزالة الحشرات') : toast(r.error || 'فشل', 'error');
  });
  $$('[data-plant-harvest]').forEach(b => b.onclick = async () => {
    const r = await POST('plantHarvest', { id: parseInt(b.dataset.plantHarvest) });
    r.ok ? toast(`🌿 حصدت ${r.yield} × ${r.item}`) : toast(r.error || 'فشل', 'error');
  });
  $$('[data-seed]').forEach(b => b.onclick = async () => {
    const r = await POST('plantSeed', { strain: b.dataset.seed });
    r.ok ? toast('🌱 تمت الزراعة') : toast(r.error || 'فشل', 'error');
  });

  // Factories
  $$('[data-factory]').forEach(b => b.onclick = () => { state.selectedFactory = b.dataset.factory; render(); });
  $$('[data-craft]').forEach(b => b.onclick = async () => {
    if (!state.selectedFactory) return toast('اختر مصنع أولاً', 'error');
    const r = await POST('craft', { recipeId: b.dataset.craft, factoryId: state.selectedFactory });
    r.ok ? toast(`⚙ بدأ التصنيع · ضريبة $${r.taxPaid}`) : toast(r.error || 'فشل', 'error');
  });

  // Market
  $$('[data-market]').forEach(b => b.onclick = () => { state.selectedMarket = b.dataset.market; render(); });
  const sellQty = $('#sell-qty');
  const sellTotal = $('#sell-total');
  if (sellQty && sellTotal && state.data) {
    const sel = state.data.market.find(x => x.id === state.selectedMarket);
    sellQty.oninput = () => { sellTotal.textContent = '$' + ((sel?.currentPrice || 0) * (parseInt(sellQty.value)||0)).toLocaleString(); };
  }
  $$('[data-sell]').forEach(b => b.onclick = async () => {
    const qty = parseInt($('#sell-qty').value) || 1;
    const r = await POST('marketSell', { item: b.dataset.sell, qty });
    r.ok ? toast(`💰 بعت بـ $${r.earned.toLocaleString()}`) : toast(r.error || 'فشل', 'error');
  });

  // Trades
  const tc = $('#trade-create');
  if (tc) tc.onclick = async () => {
    const item = $('#trade-item').value;
    const qty = parseInt($('#trade-qty').value) || 1;
    const price = parseInt($('#trade-price').value) || 1;
    if (!item) return toast('اختر مادة', 'error');
    const r = await POST('tradeCreate', { item, qty, price });
    r.ok ? toast('📦 تم إنشاء العرض') : toast(r.error || 'فشل', 'error');
  };
  $$('[data-trade-buy]').forEach(b => b.onclick = async () => {
    const r = await POST('tradeBuy', { id: parseInt(b.dataset.tradeBuy) });
    r.ok ? toast('✓ تمت الصفقة') : toast(r.error || 'فشل', 'error');
  });
  $$('[data-trade-cancel]').forEach(b => b.onclick = async () => {
    const r = await POST('tradeCancel', { id: parseInt(b.dataset.tradeCancel) });
    r.ok ? toast('✓ تم الإلغاء') : toast(r.error || 'فشل', 'error');
  });

  // Notifications
  const mr = $('#mark-read');
  if (mr) mr.onclick = async () => { await POST('notificationsMarkRead'); toast('✓ تم'); };
}

// ============================================================================
// Timer ticker for factory queue countdowns
// ============================================================================
setInterval(() => {
  $$('[data-finish]').forEach(el => {
    const finish = el.dataset.finish;
    if (!finish) return;
    const finishDate = new Date(finish.replace(' ', 'T') + 'Z');
    const remaining = Math.max(0, Math.floor((finishDate.getTime() - Date.now()) / 1000));
    const m = String(Math.floor(remaining / 60)).padStart(2, '0');
    const s = String(remaining % 60).padStart(2, '0');
    el.textContent = `${m}:${s}`;
  });
}, 1000);
