// TIDEBINDER main: run state, screens and input.
// A run sails a branching chart of rooms — battle, elite, harbor, shop,
// omen, treasure — building a deck and collecting relics until the
// Drowned Cartographer at the top of the map ends it one way or another.
'use strict';
{ // module scope
const TB = window.TB;

const stage = document.getElementById('stage');
const overlay = document.getElementById('overlay');
let run = null;       // the whole run: hp, gold, deck, relics, map
let combat = null;    // active combat, or null between rooms
let screen = 'title'; // title | map | combat | reward | shop | rest | event | treasure | end
let selectedUid = null;
let targetIndex = 0;
let pendingReward = null;
let shopStock = null;
let currentEvent = null;
let lastEvents = [];
let busy = false;

function newRun(seed) {
  const rng = TB.makeRng(seed);
  return { seed, rng, hp: 80, maxHp: 80, gold: 60, deck: TB.starterDeck(),
           relics: [], map: TB.generateMap(rng), currentId: null,
           weak: 0, exposed: 0, floorsCleared: 0, kills: 0, cardsPlayed: 0 };
}

function toast(text) {
  const t = document.getElementById('toast');
  t.textContent = text;
  t.classList.remove('hidden');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => t.classList.add('hidden'), 2600);
}

// ---------- HUD ----------
function renderHud() {
  const stats = document.getElementById('hud-stats');
  const relics = document.getElementById('hud-relics');
  if (!run) { stats.innerHTML = ''; relics.innerHTML = ''; return; }
  const floor = run.currentId ? run.map.byId[run.currentId].row + 1 : 0;
  stats.innerHTML =
    '<span class="hud-stat hp">' + TB.icon('heartSmall', 17) + ' ' + Math.max(0, run.hp) + ' / ' + run.maxHp + '</span>' +
    '<span class="hud-stat gold">' + TB.icon('coin', 17) + ' ' + run.gold + ' gold</span>' +
    '<span class="hud-stat">' + TB.icon('compass', 17) + ' Floor ' + floor + ' / ' + (TB.MAP_ROWS + 1) + '</span>';
  relics.innerHTML = run.relics.length
    ? run.relics.map(TB.relicHtml).join('')
    : '<span class="hud-norelic">No relics yet — elites and treasure hold them</span>';
  document.getElementById('deck-count').textContent = run.deck.length;
}

// ---------- Title ----------
function showTitle() {
  screen = 'title'; combat = null; run = null; renderHud();
  stage.innerHTML =
    '<section class="title-screen">' +
      '<div class="title-hero">' + TB.heroSvg() + '</div>' +
      '<h1 class="game-title">TIDEBINDER</h1>' +
      '<p class="tagline">The sea took the archipelago. You bind its storms into cards,<br>' +
      'sail a chart of drowned rooms, and redraw the coast — or join it.</p>' +
      '<div class="arch-row">' +
        ['surge','salt','ward','echo'].map(a =>
          '<div class="arch-card arch-' + a + '"><strong>' + TB.ARCH_LABEL[a] + '</strong><span>' +
          { surge:'Multi-hits &amp; energy refunds', salt:'Saltrot that melts hulls',
            ward:'Block that bites back', echo:'Draw, discard, replay' }[a] +
          '</span></div>').join('') +
      '</div>' +
      '<button id="btn-start" class="big-btn">Set Sail — Start Run</button>' +
      '<p class="title-help">Click a glowing room on the chart. In combat, click a card, then click its target.<br>' +
      'Keys <b>1–9</b> select cards · <b>Tab</b> switch target · <b>Enter</b> play · <b>Space</b> end turn · <b>D</b> deck · <b>H</b> help</p>' +
    '</section>';
  document.getElementById('btn-start').onclick = () => startRun((Math.random() * 1e9) | 0);
}

function startRun(seed) {
  run = newRun(seed);
  combat = null; selectedUid = null;
  showMap();
  toast('Chart drawn. Choose your first room, lantern-keeper.');
}

// ---------- Map ----------
function availableNodeIds() {
  if (!run.currentId) return run.map.rows[0].map(n => n.id);
  return run.map.byId[run.currentId].next;
}

function showMap() {
  screen = 'map'; combat = null; renderHud();
  const avail = new Set(availableNodeIds());
  const W = 100, H = 100;
  const pos = n => ({ x: 6 + n.x * 88, y: 94 - (n.row / TB.MAP_ROWS) * 88 });
  let edges = '';
  const all = [...run.map.rows.flat(), run.map.boss];
  for (const n of all) for (const nextId of n.next) {
    const a = pos(n), b = pos(run.map.byId[nextId]);
    const live = run.currentId === n.id && avail.has(nextId);
    edges += '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y +
      '" class="map-edge' + (live ? ' map-edge-live' : '') + (n.visited ? ' map-edge-done' : '') + '"/>';
  }
  const nodes = all.map(n => {
    const p = pos(n);
    const meta = TB.NODE_TYPES[n.type];
    const cls = ['map-node', 'node-' + n.type,
      avail.has(n.id) ? 'node-avail' : '',
      n.visited ? 'node-visited' : '',
      run.currentId === n.id ? 'node-current' : ''].join(' ');
    const showLabel = n.type !== 'battle' || avail.has(n.id) || run.currentId === n.id;
    return '<button class="' + cls + '" data-node="' + n.id + '" ' +
      'style="left:' + p.x + '%;top:' + p.y + '%" ' +
      (avail.has(n.id) ? '' : 'disabled') +
      ' title="' + meta.label + ' — ' + meta.blurb + '">' +
      TB.icon(meta.icon, n.type === 'boss' ? 34 : 21) +
      (showLabel ? '<span class="node-label">' + meta.label + '</span>' : '') + '</button>';
  }).join('');
  const legend = ['battle','elite','rest','shop','event','treasure','boss'].map(t =>
    '<span class="legend-item node-' + t + '">' + TB.icon(TB.NODE_TYPES[t].icon, 16) + ' ' +
    TB.NODE_TYPES[t].label + '</span>').join('');
  stage.innerHTML =
    '<section class="map-screen">' +
      '<div class="map-head"><h2>The Drowned Chart</h2>' +
      '<p>Sail upward. Glowing rooms are within reach — the Cartographer waits at the top.</p></div>' +
      '<div class="map-board"><svg class="map-edges" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none">' +
        edges + '</svg>' + nodes + '</div>' +
      '<div class="map-legend">' + legend + '</div>' +
    '</section>';
  stage.querySelectorAll('[data-node]').forEach(btn => {
    btn.onclick = () => enterNode(btn.dataset.node);
  });
}

function enterNode(id) {
  const node = run.map.byId[id];
  run.currentId = id;
  node.visited = true;
  run.floorsCleared = Math.max(run.floorsCleared, node.row + 1);
  run.weak = 0; run.exposed = 0;
  renderHud();
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    combat = TB.startCombat(run, node);
    lastEvents = [];
    showCombat();
  } else if (node.type === 'rest') showRest();
  else if (node.type === 'shop') showShop();
  else if (node.type === 'event') showEvent();
  else if (node.type === 'treasure') showTreasure();
}

// ---------- Combat ----------
function showCombat() {
  screen = 'combat'; renderHud();
  const c = combat;
  const alive = c.enemies.filter(e => e.hp > 0);
  const selected = c.hand.find(card => card.uid === selectedUid);
  const needsTarget = selected && TB.cardNeedsTarget(selected);
  const enemiesHtml = c.enemies.map((e, i) => {
    if (e.hp <= 0) return '<div class="enemy enemy-dead"><div class="enemy-name">' + e.name + '</div>' +
      '<div class="sunk">SUNK</div></div>';
    const intent = TB.intentLabel(e.intent || TB.intentOf(e));
    const targetable = needsTarget;
    const isTarget = targetable && alive[targetIndex] === e;
    return '<div class="enemy' + (e.boss ? ' enemy-boss' : e.elite ? ' enemy-elite' : '') +
      (targetable ? ' targetable' : '') + (isTarget ? ' targeted' : '') +
      (e.flash ? ' flash' : '') + '" data-enemy="' + i + '" style="--scale:' + e.scale + '">' +
      '<div class="intent ' + intent.cls + '" title="' + (e.intent ? e.intent.label : '') + '">' +
        TB.icon(intent.icon, 20) + '<span>' + intent.text + '</span></div>' +
      '<div class="intent-name">' + (e.intent ? e.intent.label : '') + '</div>' +
      '<div class="creature-wrap">' + TB.creatureSvg(e) + floatersFor(e.uid) + '</div>' +
      '<div class="enemy-name">' + e.name + (e.elite ? ' <span class="elite-tag">ELITE</span>' : '') +
        (e.boss ? ' <span class="elite-tag boss-tag">BOSS</span>' : '') + '</div>' +
      TB.hpBarHtml(e.hp, e.maxHp, e.block) +
      TB.statusChipsHtml(e) +
    '</div>';
  }).join('');
  const handHtml = c.hand.map((card, i) => {
    const cost = TB.cardCost(c, card);
    return TB.cardHtml(card, {
      cost, hotkey: i + 1,
      playable: TB.canPlay(c, card),
      unplayable: !TB.canPlay(c, card),
      selected: card.uid === selectedUid,
      attrs: 'data-hand="' + card.uid + '"',
    });
  }).join('');
  const orbs = Array.from({ length: Math.max(c.maxEnergy, c.energy) }, (_, i) =>
    '<span class="orb' + (i < c.energy ? ' orb-full' : '') + '">' + TB.icon('bolt', 16) + '</span>').join('');
  const logLines = lastEvents.filter(e => e.text && e.kind !== 'played').slice(-3)
    .map(e => '<div>' + TB.esc(e.text) + '</div>').join('');
  stage.innerHTML =
    '<section class="combat-screen">' +
      '<div class="combat-top">' +
        '<div class="hero-panel">' +
          '<div class="creature-wrap">' + TB.heroSvg() + floatersFor('player') + '</div>' +
          '<div class="enemy-name">You — Lantern-Keeper</div>' +
          TB.hpBarHtml(run.hp, run.maxHp, c.block) +
          TB.statusChipsHtml({ salt:0, weak:run.weak, exposed:run.exposed, might:c.might, thorns:c.thorns }) +
          (c.retainBlock ? '<div class="chips"><span class="chip chip-ward">Anchored Block</span></div>' : '') +
        '</div>' +
        '<div class="enemies">' + enemiesHtml + '</div>' +
        '<div class="combat-side">' +
          '<div class="turn-banner">TURN ' + c.turn + '</div>' +
          '<div class="combat-log">' + logLines + '</div>' +
          '<div class="pile-row">' +
            '<span class="pile" title="Draw pile">' + TB.icon('deck', 20) + '<b>' + c.drawPile.length + '</b><small>DECK</small></span>' +
            '<span class="pile" title="Discard pile">' + TB.icon('discard', 20) + '<b>' + c.discardPile.length + '</b><small>DISCARD</small></span>' +
            '<span class="pile" title="Exhausted">' + TB.icon('fog', 20) + '<b>' + c.exhaustPile.length + '</b><small>EXHAUST</small></span>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="combat-bottom">' +
        '<div class="energy-box"><div class="energy-orbs">' + orbs + '</div>' +
          '<div class="energy-num">' + c.energy + ' / ' + c.maxEnergy + ' ENERGY</div></div>' +
        '<div class="hand">' + (handHtml || '<div class="hand-empty">Hand empty — end your turn.</div>') + '</div>' +
        '<button id="btn-end" class="end-btn"' + (busy ? ' disabled' : '') + '>END<br>TURN<span>Space</span></button>' +
      '</div>' +
      (needsTarget ? '<div class="target-hint">Choose a target for <b>' + selected.name + '</b> — click an enemy, or Tab + Enter. Esc cancels.</div>' : '') +
    '</section>';
  c.enemies.forEach(e => { e.flash = 0; });
  stage.querySelectorAll('[data-hand]').forEach(el => {
    el.onclick = () => clickCard(Number(el.dataset.hand));
  });
  stage.querySelectorAll('[data-enemy]').forEach(el => {
    el.onclick = () => clickEnemy(Number(el.dataset.enemy));
  });
  document.getElementById('btn-end').onclick = endTurn;
}

function floatersFor(targetUid) {
  return lastEvents
    .filter(e => (e.kind === 'hit' && e.target === targetUid) ||
                 (e.kind === 'playerHit' && targetUid === 'player'))
    .map((e, i) => '<span class="floater floater-' + e.tone + '" style="animation-delay:' +
      (i * 0.14) + 's;left:' + (26 + i * 22) + '%;top:' + (2 + i * 17) + '%">' + e.text + '</span>').join('');
}

function clickCard(uid) {
  if (busy || !combat || combat.over) return;
  const card = combat.hand.find(c => c.uid === uid);
  if (!card) return;
  if (!TB.canPlay(combat, card)) {
    toast(card.fx.unplayable ? card.name + ' is unplayable — it only weighs the boat down.'
                             : 'Not enough Energy for ' + card.name + '.');
    return;
  }
  if (TB.cardNeedsTarget(card)) {
    selectedUid = selectedUid === uid ? null : uid;
    targetIndex = 0;
    showCombat();
  } else {
    resolvePlay(card, null);
  }
}

function clickEnemy(index) {
  if (busy || !combat || combat.over || selectedUid === null) return;
  const card = combat.hand.find(c => c.uid === selectedUid);
  const enemy = combat.enemies[index];
  if (card && enemy && enemy.hp > 0) resolvePlay(card, enemy);
}

function resolvePlay(card, target) {
  selectedUid = null;
  run.cardsPlayed += 1;
  lastEvents = TB.playCard(run, combat, card, target);
  run.kills += lastEvents.filter(e => e.kind === 'death').length;
  showCombat();
  afterCombatEvents();
}

function endTurn() {
  if (busy || !combat || combat.over) return;
  selectedUid = null;
  busy = true;
  lastEvents = TB.endPlayerTurn(run, combat);
  run.kills += lastEvents.filter(e => e.kind === 'death').length;
  showCombat();
  setTimeout(() => { busy = false; if (screen === 'combat') showCombat(); }, 650);
  afterCombatEvents();
}

function afterCombatEvents() {
  if (!combat || !combat.over) return;
  busy = true;
  setTimeout(() => {
    busy = false;
    if (!combat.won) return showEnd(false);
    if (combat.kind === 'boss') return showEnd(true);
    if (run.relics.includes('deeppearl')) run.hp = Math.min(run.maxHp, run.hp + 4);
    pendingReward = TB.combatRewards(run, combat);
    showReward();
  }, 1100);
}

// ---------- Reward ----------
function showReward() {
  screen = 'reward'; renderHud();
  const r = pendingReward;
  stage.innerHTML =
    '<section class="panel-screen">' +
      '<h2 class="panel-title">Victory — the water settles</h2>' +
      '<div class="reward-loot"><span class="loot-chip">' + TB.icon('coin', 20) + ' +' + r.gold + ' gold</span>' +
      (r.relic ? '<span class="loot-chip relic-loot">' + TB.icon(TB.relicById(r.relic).icon, 20) +
        ' Relic: <b>' + TB.relicById(r.relic).name + '</b> — ' + TB.relicById(r.relic).text + '</span>' : '') +
      '</div>' +
      '<p class="panel-sub">Bind one card into your deck (' + run.deck.length + ' cards), or sail on lean.</p>' +
      '<div class="card-row">' + r.cards.map(card =>
        TB.cardHtml(card, { playable: true, attrs: 'data-reward="' + card.uid + '"' })).join('') +
      '</div>' +
      '<button id="btn-skip" class="big-btn ghost">Skip — keep the deck lean</button>' +
      '<div class="deck-summary">' + deckSummaryHtml() + '</div>' +
    '</section>';
  stage.querySelectorAll('[data-reward]').forEach(el => {
    el.onclick = () => {
      const card = r.cards.find(c => c.uid === Number(el.dataset.reward));
      claimReward(card);
    };
  });
  document.getElementById('btn-skip').onclick = () => claimReward(null);
}

// Archetype mix of the current deck, so reward picks are informed picks.
function deckSummaryHtml() {
  const counts = {};
  run.deck.forEach(c => { counts[c.arch] = (counts[c.arch] || 0) + 1; });
  const parts = ['surge','salt','ward','echo','curse'].filter(a => counts[a])
    .map(a => '<span class="summary-chip arch-chip-' + a + '">' + TB.ARCH_LABEL[a] + ' x' + counts[a] + '</span>');
  return '<span class="summary-label">Your deck (' + run.deck.length + '):</span>' + parts.join('') +
    '<span class="summary-label">Relics: ' + run.relics.length + ' · HP ' + run.hp + '/' + run.maxHp + '</span>';
}

function claimReward(card) {
  const r = pendingReward;
  run.gold += r.gold;
  if (r.relic) gainRelic(r.relic);
  if (card) { run.deck.push(card); toast(card.name + ' bound into your deck.'); }
  pendingReward = null; combat = null;
  showMap();
}

function gainRelic(id) {
  run.relics.push(id);
  if (id === 'whalebone') { run.maxHp += 12; run.hp += 12; }
  toast('Relic gained: ' + TB.relicById(id).name);
  renderHud();
}

// ---------- Shop ----------
function showShop() {
  screen = 'shop'; renderHud();
  if (!shopStock) {
    shopStock = {
      cards: TB.rollRewardCards(run.rng, 4, 0.05).map(card => ({
        card, price: card.rarity === 'rare' ? 150 : card.rarity === 'uncommon' ? 95 : 55 })),
      relic: TB.rollRelic(run.rng, run.relics),
      relicPrice: 160, removePrice: 75, healPrice: 45, removed: false, healed: false,
    };
  }
  const s = shopStock;
  stage.innerHTML =
    '<section class="panel-screen">' +
      '<h2 class="panel-title">The Wreck-Market</h2>' +
      '<p class="panel-sub">A gull in a waistcoat runs this place. Prices are firm. You hold <b>' + run.gold + ' gold</b>.</p>' +
      '<div class="card-row shop-row">' + s.cards.map((item, i) =>
        '<div class="shop-item">' + (item.sold ? '<div class="sold-out">SOLD</div>'
          : TB.cardHtml(item.card, { playable: run.gold >= item.price, unplayable: run.gold < item.price,
              attrs: 'data-buy="' + i + '"' })) +
        '<div class="price">' + TB.icon('coin', 16) + ' ' + item.price + '</div></div>').join('') +
      '</div>' +
      '<div class="shop-services">' +
        (s.relic ? '<button class="service-btn" id="buy-relic"' + (run.gold < s.relicPrice ? ' disabled' : '') + '>' +
          TB.icon(TB.relicById(s.relic).icon, 20) + ' <b>' + TB.relicById(s.relic).name + '</b> — ' +
          TB.relicById(s.relic).text + ' <span class="price">' + s.relicPrice + 'g</span></button>' : '') +
        '<button class="service-btn" id="buy-remove"' + (s.removed || run.gold < s.removePrice ? ' disabled' : '') + '>' +
          TB.icon('crack', 20) + ' <b>Cut a card from your deck</b> <span class="price">' + s.removePrice + 'g</span></button>' +
        '<button class="service-btn" id="buy-heal"' + (s.healed || run.gold < s.healPrice || run.hp >= run.maxHp ? ' disabled' : '') + '>' +
          TB.icon('heartSmall', 20) + ' <b>Hot soup: heal 25 HP</b> <span class="price">' + s.healPrice + 'g</span></button>' +
      '</div>' +
      '<button id="btn-leave" class="big-btn">Sail On</button>' +
    '</section>';
  stage.querySelectorAll('[data-buy]').forEach(el => {
    el.onclick = () => {
      const item = s.cards[Number(el.dataset.buy)];
      if (run.gold < item.price) return toast('Not enough gold.');
      run.gold -= item.price; item.sold = true;
      run.deck.push(item.card);
      toast(item.card.name + ' added to your deck.');
      showShop();
    };
  });
  const relicBtn = document.getElementById('buy-relic');
  if (relicBtn) relicBtn.onclick = () => {
    run.gold -= s.relicPrice; gainRelic(s.relic); s.relic = null; showShop();
  };
  document.getElementById('buy-remove').onclick = () => {
    pickCardFromDeck('Cut which card from your deck?', card => {
      run.gold -= s.removePrice; s.removed = true;
      run.deck = run.deck.filter(c => c.uid !== card.uid);
      toast(card.name + ' cut from the deck.');
      showShop();
    });
  };
  document.getElementById('buy-heal').onclick = () => {
    run.gold -= s.healPrice; s.healed = true;
    run.hp = Math.min(run.maxHp, run.hp + 25);
    showShop();
  };
  document.getElementById('btn-leave').onclick = () => { shopStock = null; showMap(); };
}

// ---------- Rest / harbor ----------
function showRest() {
  screen = 'rest'; renderHud();
  const heal = Math.floor(run.maxHp * 0.3);
  stage.innerHTML =
    '<section class="panel-screen">' +
      '<div class="rest-art">' + TB.icon('camp', 72) + '</div>' +
      '<h2 class="panel-title">A Quiet Harbor</h2>' +
      '<p class="panel-sub">Dry socks. Hot tea. The lantern burns steady for once. HP ' + run.hp + ' / ' + run.maxHp + '.</p>' +
      '<div class="choice-row">' +
        '<button class="choice-btn" id="rest-heal">' + TB.icon('heartSmall', 26) +
          '<b>Rest</b><span>Heal ' + heal + ' HP</span></button>' +
        '<button class="choice-btn" id="rest-upgrade">' + TB.icon('up', 26) +
          '<b>Temper a Card</b><span>Upgrade one card permanently</span></button>' +
      '</div>' +
    '</section>';
  document.getElementById('rest-heal').onclick = () => {
    run.hp = Math.min(run.maxHp, run.hp + heal);
    toast('Rested. +' + heal + ' HP.');
    showMap();
  };
  document.getElementById('rest-upgrade').onclick = () => {
    const upgradable = run.deck.filter(c => !c.upgraded && c.rarity !== 'curse');
    if (!upgradable.length) return toast('Nothing left to temper.');
    pickCardFromDeck('Temper which card?', card => {
      const idx = run.deck.findIndex(c => c.uid === card.uid);
      run.deck[idx] = TB.makeCard(card.id, true);
      toast(run.deck[idx].name + ' tempered!');
      showMap();
    }, upgradable);
  };
}

// ---------- Events & treasure ----------
const EVENTS = [
  { title:'The Singing Wreck', icon:'siren',
    text:'A hull hums a tune you almost remember. Something glints in the rigging.',
    choices:[
      { label:'Climb for the glint', sub:'Gain a relic, take 8 damage', apply(r){ const id = TB.rollRelic(r.rng, r.relics); if (id) gainRelic(id); r.hp -= 8; return 'Scraped and bleeding, but richer.'; } },
      { label:'Hum along and sail', sub:'Heal 10 HP', apply(r){ r.hp = Math.min(r.maxHp, r.hp + 10); return 'The tune stays with you. So does the calm.'; } } ] },
  { title:'A Chart in a Bottle', icon:'chart',
    text:'The bottle\u2019s chart shows your own boat, drawn from above. The ink is still wet.',
    choices:[
      { label:'Study it', sub:'Add a rare card, gain a Soggy Chart curse', apply(r){ const c = TB.rollRewardCards(r.rng, 1, 1)[0]; r.deck.push(c); r.deck.push(TB.makeCard('soggy')); return c.name + ' learned — and something soggy besides.'; } },
      { label:'Throw it back', sub:'Gain 50 gold', apply(r){ r.gold += 50; return 'The sea pays for its secrets back.'; } } ] },
  { title:'The Tolling Buoy', icon:'omen',
    text:'A buoy rings though there is no wind. It rings in your name, almost.',
    choices:[
      { label:'Pay the toll', sub:'Lose 40 gold, upgrade a random card', apply(r){ if (r.gold < 40) return 'You cannot pay. The buoy rings on, disappointed.'; r.gold -= 40; const opts = r.deck.filter(c => !c.upgraded && c.rarity !== 'curse'); if (opts.length) { const c = opts[Math.floor(r.rng() * opts.length)]; r.deck[r.deck.indexOf(c)] = TB.makeCard(c.id, true); } return 'The ringing stops. A card feels heavier, better.'; } },
      { label:'Ring it back', sub:'Fight whatever answers', fight:true, apply(){ return ''; } } ] },
];

function showEvent() {
  screen = 'event'; renderHud();
  if (!currentEvent) currentEvent = EVENTS[Math.floor(run.rng() * EVENTS.length)];
  const ev = currentEvent;
  stage.innerHTML =
    '<section class="panel-screen">' +
      '<div class="rest-art omen-art">' + TB.icon(ev.icon, 72) + '</div>' +
      '<h2 class="panel-title">' + ev.title + '</h2>' +
      '<p class="panel-sub event-text">' + ev.text + '</p>' +
      '<div class="choice-row">' + ev.choices.map((ch, i) =>
        '<button class="choice-btn" data-choice="' + i + '"><b>' + ch.label + '</b><span>' + ch.sub + '</span></button>').join('') +
      '</div>' +
    '</section>';
  stage.querySelectorAll('[data-choice]').forEach(btn => {
    btn.onclick = () => {
      const ch = ev.choices[Number(btn.dataset.choice)];
      currentEvent = null;
      if (ch.fight) {
        const node = run.map.byId[run.currentId];
        combat = TB.startCombat(run, Object.assign({}, node, { type:'battle' }));
        lastEvents = [];
        return showCombat();
      }
      const result = ch.apply(run);
      if (run.hp <= 0) return showEnd(false);
      toast(result);
      showMap();
    };
  });
}

function showTreasure() {
  screen = 'treasure'; renderHud();
  const relic = TB.rollRelic(run.rng, run.relics);
  const gold = 40 + Math.floor(run.rng() * 40);
  stage.innerHTML =
    '<section class="panel-screen">' +
      '<div class="rest-art treasure-art">' + TB.icon('chest', 84) + '</div>' +
      '<h2 class="panel-title">Salvage!</h2>' +
      '<p class="panel-sub">A captain\u2019s strongbox, barnacled but sound.</p>' +
      '<div class="reward-loot"><span class="loot-chip">' + TB.icon('coin', 20) + ' +' + gold + ' gold</span>' +
      (relic ? '<span class="loot-chip relic-loot">' + TB.icon(TB.relicById(relic).icon, 20) +
        ' <b>' + TB.relicById(relic).name + '</b> — ' + TB.relicById(relic).text + '</span>' : '') + '</div>' +
      '<button id="btn-loot" class="big-btn">Take It All</button>' +
    '</section>';
  document.getElementById('btn-loot').onclick = () => {
    run.gold += gold;
    if (relic) gainRelic(relic);
    showMap();
  };
}

// ---------- End screens ----------
function showEnd(won) {
  screen = 'end'; renderHud();
  stage.innerHTML =
    '<section class="panel-screen end-screen">' +
      '<div class="rest-art">' + TB.icon(won ? 'crown' : 'skull', 84) + '</div>' +
      '<h2 class="panel-title">' + (won ? 'THE COAST IS REDRAWN' : 'THE SEA KEEPS YOU') + '</h2>' +
      '<p class="panel-sub">' + (won
        ? 'The Drowned Cartographer folds his chart and bows. Somewhere, a harbor bell rings in daylight.'
        : 'Your lantern sinks, still lit, into the green dark. The chart keeps a space for you.') + '</p>' +
      '<div class="run-stats">' +
        '<span>Floors sailed<b>' + run.floorsCleared + '</b></span>' +
        '<span>Foes sunk<b>' + run.kills + '</b></span>' +
        '<span>Cards played<b>' + run.cardsPlayed + '</b></span>' +
        '<span>Deck size<b>' + run.deck.length + '</b></span>' +
        '<span>Relics<b>' + run.relics.length + '</b></span>' +
        '<span>Gold held<b>' + run.gold + '</b></span>' +
      '</div>' +
      '<button id="btn-again" class="big-btn">Sail Again — New Run</button>' +
    '</section>';
  document.getElementById('btn-again').onclick = () => startRun((Math.random() * 1e9) | 0);
}

// ---------- Overlays: deck viewer, card picker, help ----------
function openOverlay(html) {
  overlay.innerHTML = '<div class="overlay-box">' + html +
    '<button class="overlay-close" id="overlay-close">Close (Esc)</button></div>';
  overlay.classList.remove('hidden');
  document.getElementById('overlay-close').onclick = closeOverlay;
  overlay.onclick = e => { if (e.target === overlay) closeOverlay(); };
}
function closeOverlay() { overlay.classList.add('hidden'); overlay.innerHTML = ''; }

function deckGridHtml(cards, attr) {
  const sorted = [...cards].sort((a, b) =>
    a.arch.localeCompare(b.arch) || a.cost - b.cost || a.name.localeCompare(b.name));
  return '<div class="deck-grid">' + sorted.map(card =>
    TB.cardHtml(card, { small: true, playable: !!attr, attrs: attr ? attr + '="' + card.uid + '"' : '' })).join('') + '</div>';
}

function showDeck() {
  if (!run) return;
  openOverlay('<h2>Your Deck — ' + run.deck.length + ' cards</h2>' + deckGridHtml(run.deck));
}

function pickCardFromDeck(title, onPick, subset) {
  openOverlay('<h2>' + title + '</h2>' + deckGridHtml(subset || run.deck, 'data-pick'));
  overlay.querySelectorAll('[data-pick]').forEach(el => {
    el.onclick = () => {
      const card = run.deck.find(c => c.uid === Number(el.dataset.pick));
      closeOverlay();
      if (card) onPick(card);
    };
  });
}

function showHelp() {
  openOverlay(
    '<h2>How to play TIDEBINDER</h2><div class="help-text">' +
    '<p><b>The run:</b> sail the chart upward through battles, elites, harbors, shops and omens. ' +
    'Beat the Drowned Cartographer at the top. Death ends the run; every chart is different.</p>' +
    '<p><b>Combat:</b> each turn you gain <b>3 Energy</b> and draw 5 cards. Click a card, then click its target. ' +
    'Enemy <b>intents</b> above their heads show exactly what they will do — block the big hits, race the buffs.</p>' +
    '<p><b>Statuses:</b> <b>Block</b> absorbs damage for one turn. <b>Saltrot</b> melts enemies each turn. ' +
    '<b>Weakened</b> deals 25% less damage. <b>Exposed</b> takes 50% more. <b>Might</b> strengthens attacks. <b>Thorns</b> punishes attackers.</p>' +
    '<p><b>Builds:</b> SURGE chains cheap multi-hits, SALT stacks Saltrot, WARD turns Block into damage, ' +
    'ECHO cycles the deck. Elites and treasure grant <b>relics</b> that bend the rules. Harbors heal or temper (upgrade) a card; ' +
    'the Wreck-Market sells cards, relics and card removal. A lean deck beats a fat one.</p>' +
    '<p><b>Keys:</b> 1–9 select a card · Tab switch target · Enter play · Space end turn · D deck · H help · Esc cancel.</p></div>');
}

// ---------- Input ----------
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (!overlay.classList.contains('hidden')) return closeOverlay();
    if (selectedUid !== null) { selectedUid = null; showCombat(); }
    return;
  }
  if (!overlay.classList.contains('hidden')) return;
  if (e.key === 'd' || e.key === 'D') return showDeck();
  if (e.key === 'h' || e.key === 'H') return showHelp();
  if (screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault(); return startRun((Math.random() * 1e9) | 0);
  }
  if (screen !== 'combat' || busy || !combat || combat.over) return;
  if (e.key === ' ' || e.key === 'e' || e.key === 'E') { e.preventDefault(); return endTurn(); }
  if (e.key === 'Tab') {
    e.preventDefault();
    const alive = combat.enemies.filter(en => en.hp > 0);
    if (alive.length) { targetIndex = (targetIndex + 1) % alive.length; showCombat(); }
    return;
  }
  if (e.key === 'Enter' && selectedUid !== null) {
    const card = combat.hand.find(c => c.uid === selectedUid);
    const alive = combat.enemies.filter(en => en.hp > 0);
    if (card && alive[targetIndex]) resolvePlay(card, alive[targetIndex]);
    return;
  }
  const n = parseInt(e.key, 10);
  if (n >= 1 && n <= combat.hand.length) clickCard(combat.hand[n - 1].uid);
});

document.getElementById('btn-deck').onclick = showDeck;
document.getElementById('btn-help').onclick = showHelp;
document.getElementById('btn-restart').onclick = () => {
  if (screen === 'title') return;
  shopStock = null; currentEvent = null; pendingReward = null;
  startRun((Math.random() * 1e9) | 0);
};

// ---------- Screenshot / demo states (?shot=map|combat|reward|boss) ----------
// Real game states with a mid-run deck, so the game's own screenshots show
// what a run actually looks like a few floors in.
function demoRun() {
  const r = newRun(20261212);
  r.hp = 54; r.maxHp = 80; r.gold = 137;
  r.deck = ['harpoon','harpoon','tidewall','tidewall','lantern','undertow','riptide',
            'brine','saltfog','spinewall','breaker','echoes','fathom','shellguard']
    .map((id, i) => TB.makeCard(id, i === 6 || i === 10));
  r.relics = ['compass','saltpouch','deeppearl'];
  r.currentId = r.map.rows[3][1].id;
  r.map.rows.flat().forEach(n => { if (n.row < 3) n.visited = true; });
  r.map.byId[r.currentId].visited = true;
  r.floorsCleared = 4; r.kills = 9; r.cardsPlayed = 41;
  return r;
}

function bootShot(kind) {
  run = demoRun();
  if (kind === 'map') return showMap();
  if (kind === 'reward') {
    combat = null;
    pendingReward = { gold: 48, relic: 'stormjar',
      cards: ['maelstrom','anchorhold','rustbite'].map(id => TB.makeCard(id)) };
    return showReward();
  }
  const node = kind === 'boss' ? run.map.boss
    : Object.assign({}, run.map.rows[4][0], { type: 'battle' });
  if (kind === 'boss') { run.currentId = 'boss'; run.hp = 61; }
  combat = TB.startCombat(run, node);
  if (kind === 'combat') {
    // A real mid-fight moment: three foes, Saltrot ticking, Block up.
    combat.enemies = ['crab','eel','gull'].map(t => TB.makeEnemy(run.rng, t, 4));
    combat.enemies[0].moveIndex = 2; // Scuttle Frenzy 3x3
    combat.enemies[1].moveIndex = 0; // Lure Bite 9
    combat.enemies[2].moveIndex = 2; // Shriek (Weak)
    combat.enemies.forEach(e => { e.intent = TB.intentOf(e); });
    combat.turn = 3;
    combat.enemies[0].salt = 6;
    combat.enemies.forEach((e, i) => { if (i > 0) e.salt = 3; });
    combat.block = 11; combat.might = 1; combat.thorns = 3;
    combat.hand = ['riptide','brine','spinewall','breaker','glasssea']
      .map((id, i) => TB.makeCard(id, i === 0));
    combat.energy = 3;
    const target = combat.enemies[0];
    target.hp = Math.max(4, target.hp - 13);
    target.exposed = 2;
    lastEvents = [
      { kind:'hit', target: target.uid, amount: 13, blocked: 0, text:'-13', tone:'dmg' },
      { kind:'hit', target: target.uid, amount: 6, blocked: 0, text:'Saltrot -6', tone:'salt' },
      { kind:'enemyAct', text: target.name + ' is Exposed — strike now!', tone:'enemy' },
    ];
  }
  if (kind === 'boss') {
    combat.block = 14; combat.might = 2; combat.thorns = 3;
    combat.enemies[0].moveIndex = 2; // A Thousand Shorelines 6x3
    combat.enemies[0].intent = TB.intentOf(combat.enemies[0]);
    combat.enemies[0].salt = 9; combat.enemies[0].hp -= 38;
    combat.hand = ['breaker','rustbite','anchorhold','maelstrom','dredge']
      .map((id, i) => TB.makeCard(id, i === 1));
    combat.energy = 4; combat.turn = 5;
    lastEvents = [
      { kind:'hit', target: combat.enemies[0].uid, amount: 18, blocked: 0, text:'-18', tone:'dmg' },
      { kind:'enemyAct', text:'The Drowned Cartographer: A Thousand Shorelines', tone:'enemy' },
    ];
  }
  showCombat();
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) bootShot(shot); else showTitle();
} // end module scope
