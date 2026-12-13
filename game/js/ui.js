// TIDEBINDER rendering helpers: hand-drawn SVG icons, card faces,
// creature portraits and status chips. All art is code — no image files,
// no network, legible at a glance.
'use strict';
{ // module scope
const TB = window.TB;

// Simple bold stroke icons (24x24), one per card/relic/node/intent.
TB.ICON_PATHS = {
  harpoon:'M4 20 L16 8 M16 8 l4-4 M16 8 l-1 5 M16 8 l-5 1 M7 13 l4 4',
  wave:'M2 14 q4-6 8 0 t8 0 M2 19 q4-6 8 0 t8 0',
  lantern:'M9 3 h6 M10 3 v3 M14 3 v3 M8 6 h8 l1 12 H7 Z M12 10 v4 M10 18 h4',
  swirl:'M12 4 a8 8 0 1 1 -8 8 a5 5 0 1 0 5-5 a2.5 2.5 0 1 1 -2.5 2.5',
  hook:'M15 3 v10 a5 5 0 1 1 -10 0 M15 3 l3 3 M15 3 l-3 3',
  gust:'M3 8 h11 a3 3 0 1 0 -3-3 M2 13 h15 a3 3 0 1 1 -3 3 M4 18 h7',
  breaker:'M3 18 q2-10 9-12 q-2 4 1 6 q4-1 6 2 q-8 0-9 4 Z M4 21 h16',
  vortex:'M12 3 a9 9 0 1 1 -9 9 M12 7 a5 5 0 1 0 5 5 M12 12 h.01',
  heart:'M12 20 C6 15 3 12 3 8.5 A4.5 4.5 0 0 1 12 6 a4.5 4.5 0 0 1 9 2.5 C21 12 18 15 12 20Z',
  cap:'M4 16 q8-9 16 0 M7 19 q5-4 10 0',
  chain:'M9 15 l6-6 M10 5 a4 4 0 0 1 6 6 l-2 2 M14 19 a4 4 0 0 1 -6-6 l2-2',
  drop:'M12 3 C12 3 5 11 5 15 a7 7 0 0 0 14 0 C19 11 12 3 12 3Z',
  fog:'M4 9 h16 M2 13 h20 M5 17 h14 M8 21 h8',
  fang:'M7 3 q1 10 5 18 q4-8 5-18 q-5 3-10 0Z',
  crack:'M13 2 L9 9 l4 3 -5 10 M9 9 L4 11 M13 12 l5 2',
  bloom:'M12 21 v-8 M12 13 q-6 0-7-6 q6 0 7 6 M12 13 q6 0 7-6 q-6 0-7 6 M12 13 q0-7 0-10',
  jar:'M8 3 h8 M9 3 v3 l-2 3 v10 a2 2 0 0 0 2 2 h6 a2 2 0 0 0 2-2 V9 l-2-3 V3 M7 14 h10',
  shell:'M4 19 a9 9 0 0 1 16 0 Z M12 10 v9 M7 12 l2 7 M17 12 l-2 7',
  kelp:'M8 21 q-3-6 0-10 q3-4 0-8 M14 21 q3-6 0-10 q-3-4 0-8 M5 21 h14',
  spines:'M12 21 V8 M12 8 L6 3 M12 8 l6-5 M12 14 L5 10 M12 14 l7-4 M6 21 h12',
  reef:'M4 20 l3-9 5 4 4-7 4 12 Z',
  anchor:'M12 3 a2 2 0 1 1 .01 0 M12 5 v14 M5 13 a7 7 0 0 0 14 0 M5 13 l-2-1 M5 13 l1 3 M19 13 l2-1 M19 13 l-1 3 M8 8 h8',
  shell2:'M12 3 a9 9 0 0 1 9 9 c0 5-4 9-9 9 s-9-4-9-9 a9 9 0 0 1 9-9Z M12 8 a4 4 0 1 0 .01 0',
  return:'M4 10 a8 8 0 1 1 2 6 M4 4 v6 h6',
  tower:'M9 21 L10 8 h4 l1 13 M8 8 h8 M10 8 V5 h4 v3 M12 12 h.01 M5 21 h14',
  echo:'M5 12 a7 7 0 0 1 12-5 M19 12 a7 7 0 0 1 -12 5 M17 3 v4 h-4 M7 21 v-4 h4',
  dredge:'M12 3 v8 M12 11 l-6 6 a8 8 0 0 0 12 0 l-6-6 M6 17 l-2 2 M18 17 l2 2',
  siren:'M9 18 V6 l10-2 v11 M9 18 a3 3 0 1 1 -6 0 a3 3 0 0 1 6 0 M19 15 a3 3 0 1 1 -6 0 a3 3 0 0 1 6 0',
  glass:'M4 5 q8-3 16 0 q-1 10-8 15 q-7-5-8-15Z M8 8 l5 6',
  eye:'M2 12 q5-7 10-7 t10 7 q-5 7-10 7 t-10-7Z M12 9 a3 3 0 1 0 .01 0',
  memory:'M12 4 a8 8 0 1 1 -8 8 M12 8 v4 l3 3 M4 4 v5 h5',
  drift:'M3 15 q6-3 9 0 t9 0 M6 11 l4-6 3 4 5-3',
  chart:'M5 3 h11 l3 3 v15 H5 Z M8 9 q3 3 6 0 M8 15 q3-3 6 0',
  barnacle:'M6 20 a7 7 0 0 1 12 0 Z M12 8 a3 3 0 1 0 .01 0 M5 20 h14',
  compass:'M12 3 a9 9 0 1 0 .01 0 M15 9 l-2 6-4-2 2-6Z',
  conch:'M5 18 a8 8 0 1 1 13-6 a5 5 0 1 1 -8 4 a2.5 2.5 0 1 0 3-2',
  pouch:'M9 4 q3 2 6 0 l1 4 q3 3 2 8 a7 6 0 0 1 -12 0 q-1-5 2-8Z M8 8 h8',
  keel:'M4 6 h16 l-3 8 H8 Z M12 14 v6 M7 20 h10',
  feather:'M20 4 q-11 0-15 11 l-1 5 5-1 Q20 15 20 4Z M4 20 q5-7 11-11',
  pearl:'M4 16 a9 7 0 0 1 16 0 q-8 4-16 0Z M12 13 a3 3 0 1 0 .01 0',
  jar2:'M8 3 h8 M9 3 v4 l-2 3 v9 a2 2 0 0 0 2 2 h6 a2 2 0 0 0 2-2 v-9 l-2-3 V3 M10 15 l2-4 2 4-2 2Z',
  case:'M4 7 h16 v12 H4 Z M4 7 l8 6 8-6 M9 4 h6 v3 H9Z',
  hook2:'M15 3 v10 a5 5 0 1 1 -10 0 M12 3 h6 M18 3 l-2 4',
  clock:'M12 4 a8 8 0 1 0 .01 0 M12 8 v4 l3 2 M9 2 h6',
  bone:'M7 7 a3 3 0 1 1 3-3 l4 4 a3 3 0 1 1 3 3 a3 3 0 1 1 -3 3 l-4-4 a3 3 0 1 1 -3-3Z',
  scale:'M12 3 q7 5 7 11 q0 5-7 7 q-7-2-7-7 q0-6 7-11Z M12 8 v9',
  sword:'M5 19 L17 7 M17 7 l2-4-4 2 M7 13 l4 4 M4 20 l2-2',
  swords:'M4 4 l11 11 M20 4 L9 15 M14 14 l6 6 M10 14 l-6 6 M15 3 l2 2 M9 3 L7 5',
  shield:'M12 3 l7 3 v6 q0 6-7 9 q-7-3-7-9 V6Z',
  up:'M12 20 V6 M6 11 l6-6 6 6 M5 21 h14',
  hex:'M12 3 l8 5 v8 l-8 5-8-5 V8Z M9 10 l6 5 M15 10 l-6 5',
  summon:'M12 12 a3 3 0 1 0 .01 0 M12 3 v4 M12 17 v4 M3 12 h4 M17 12 h4 M6 6 l3 3 M15 15 l3 3 M18 6 l-3 3 M9 15 l-3 3',
  skull:'M7 10 a5 6 0 1 1 10 0 q0 4-2 5 v3 H9 v-3 q-2-1-2-5Z M9.5 12 h.01 M14.5 12 h.01 M11 18 v2 M13 18 v2',
  camp:'M12 4 L3 20 h18Z M12 12 L8 20 h8Z',
  coin:'M12 3 a9 9 0 1 0 .01 0 M12 7 v10 M15 9.5 q-1-1.5-3-1.5 q-2.5 0-2.5 2 q0 3.5 5 3.5 q2.5 0 2.5 2 q0 2-3 2 q-2 0-3-1.5',
  omen:'M12 3 l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z',
  chest:'M4 10 h16 v9 H4Z M4 10 a8 6 0 0 1 16 0 M12 13 v4 M4 14 h16',
  crown:'M3 18 L5 8 l5 5 2-8 2 8 5-5 2 10Z M4 21 h16',
  heartSmall:'M12 20 C6 15 3 12 3 8.5 A4.5 4.5 0 0 1 12 6 a4.5 4.5 0 0 1 9 2.5 C21 12 18 15 12 20Z',
  bolt:'M13 2 L5 13 h5 l-1 9 8-11 h-5Z',
  deck:'M7 4 h11 v16 H7Z M4 7 v13 h3 M10 9 h5 M10 13 h5',
  discard:'M7 4 h11 v16 H7Z M10 9 l5 6 M15 9 l-5 6',
};

TB.icon = function (name, size) {
  const path = TB.ICON_PATHS[name] || TB.ICON_PATHS.omen;
  return '<svg class="icon" width="' + (size || 20) + '" height="' + (size || 20) +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + path + '"/></svg>';
};

TB.ARCH_LABEL = { surge:'SURGE', salt:'SALT', ward:'WARD', echo:'ECHO', curse:'CURSE' };

// One card face. Big name, big cost orb, art band with icon, rules text,
// archetype + rarity footer — readable shrunk to a contact sheet.
TB.cardHtml = function (card, opts) {
  opts = opts || {};
  const cost = opts.cost !== undefined ? opts.cost : card.cost;
  const classes = ['card', 'arch-' + card.arch, 'rarity-' + card.rarity];
  if (opts.playable) classes.push('playable');
  if (opts.unplayable) classes.push('dim');
  if (opts.selected) classes.push('selected');
  if (opts.small) classes.push('card-small');
  return '<div class="' + classes.join(' ') + '" data-uid="' + card.uid + '" ' +
    (opts.attrs || '') + ' title="' + card.name + ' — ' + card.text + '">' +
    '<div class="card-cost">' + cost + '</div>' +
    '<div class="card-name">' + card.name + '</div>' +
    '<div class="card-art">' + TB.icon(card.icon, opts.small ? 34 : 46) +
      '<span class="card-type">' + card.type + '</span></div>' +
    '<div class="card-text">' + card.text + '</div>' +
    '<div class="card-foot"><span>' + TB.ARCH_LABEL[card.arch] + '</span>' +
      '<span class="rarity-gem"></span><span>' + card.rarity.toUpperCase() + '</span></div>' +
    (opts.hotkey ? '<div class="card-key">' + opts.hotkey + '</div>' : '') +
  '</div>';
};

TB.hpBarHtml = function (hp, maxHp, block) {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  return '<div class="hpbar"><div class="hpfill" style="width:' + pct + '%"></div>' +
    '<span class="hptext">' + Math.max(0, hp) + ' / ' + maxHp + '</span>' +
    (block > 0 ? '<span class="blockbadge">' + TB.icon('shield', 15) + block + '</span>' : '') +
  '</div>';
};

// Status chips: Saltrot, Weakened, Exposed, Might, Thorns.
TB.statusChipsHtml = function (s) {
  const chips = [];
  if (s.salt > 0) chips.push('<span class="chip chip-salt" title="Saltrot: takes this much damage each turn">' + TB.icon('drop', 13) + 'Saltrot ' + s.salt + '</span>');
  if (s.weak > 0) chips.push('<span class="chip chip-weak" title="Weakened: deals 25% less damage">' + TB.icon('down', 13) + 'Weak ' + s.weak + '</span>');
  if (s.exposed > 0) chips.push('<span class="chip chip-exposed" title="Exposed: takes 50% more damage">' + TB.icon('crack', 13) + 'Exposed ' + s.exposed + '</span>');
  if (s.might > 0) chips.push('<span class="chip chip-might" title="Might: attacks deal more damage">' + TB.icon('up', 13) + 'Might ' + s.might + '</span>');
  if (s.thorns > 0) chips.push('<span class="chip chip-thorns" title="Thorns: attackers take damage">' + TB.icon('spines', 13) + 'Thorns ' + s.thorns + '</span>');
  return chips.length ? '<div class="chips">' + chips.join('') + '</div>' : '';
};
TB.ICON_PATHS.down = 'M12 4 v14 M6 13 l6 6 6-6 M5 3 h14';

// Flat creature portraits drawn from shapes; each species reads differently.
TB.creatureSvg = function (enemy) {
  const c = enemy.hue, dark = '#14242e';
  const eyes = '<circle cx="42" cy="46" r="4.5" fill="' + dark + '"/><circle cx="62" cy="46" r="4.5" fill="' + dark + '"/>' +
               '<circle cx="43.5" cy="44.5" r="1.5" fill="#fff"/><circle cx="63.5" cy="44.5" r="1.5" fill="#fff"/>';
  const bodies = {
    gull: '<ellipse cx="52" cy="58" rx="30" ry="24" fill="' + c + '"/><path d="M24 52 Q4 34 2 16 Q22 22 32 40Z" fill="#7e97ad"/><path d="M80 52 Q100 34 102 16 Q82 22 72 40Z" fill="#7e97ad"/><circle cx="52" cy="36" r="17" fill="#e8eef4"/><path d="M66 38 L86 44 L66 50Z" fill="#e8a33d"/><circle cx="56" cy="33" r="3.5" fill="' + dark + '"/>',
    crab: '<ellipse cx="52" cy="62" rx="34" ry="24" fill="' + c + '"/><circle cx="14" cy="42" r="14" fill="' + c + '"/><circle cx="90" cy="42" r="14" fill="' + c + '"/><path d="M8 34 l14 8 M96 34 L82 42" stroke="#a34a2e" stroke-width="5" stroke-linecap="round"/><path d="M24 80 l-12 10 M80 80 l12 10 M34 84 l-6 10 M70 84 l6 10" stroke="#a34a2e" stroke-width="5" stroke-linecap="round"/>' + eyes,
    eel: '<path d="M14 78 Q34 30 58 44 Q82 58 88 26" fill="none" stroke="' + c + '" stroke-width="19" stroke-linecap="round"/><circle cx="90" cy="20" r="9" fill="#ffe9a3"/><path d="M86 30 Q84 16 90 12" stroke="#d9b45c" stroke-width="3" fill="none"/><circle cx="84" cy="40" r="3.5" fill="' + dark + '"/><path d="M78 50 q6 3 11 0" stroke="' + dark + '" stroke-width="3" fill="none" stroke-linecap="round"/>',
    knight: '<path d="M30 88 V44 a22 22 0 0 1 44 0 V88Z" fill="' + c + '"/><path d="M30 60 h44 M38 88 V52 M66 88 V52" stroke="#8a7a33" stroke-width="4"/><circle cx="42" cy="48" r="4" fill="' + dark + '"/><circle cx="62" cy="48" r="4" fill="' + dark + '"/><path d="M84 88 L92 22 M92 22 l-7 12 M92 22 l6 10" stroke="#d8d8d8" stroke-width="5" stroke-linecap="round"/><circle cx="26" cy="70" r="7" fill="#e5d9a0"/><circle cx="78" cy="76" r="6" fill="#e5d9a0"/>',
    shepherd: '<path d="M34 90 Q30 44 52 30 Q74 44 70 90Z" fill="' + c + '"/><circle cx="52" cy="34" r="15" fill="#e6ddf5"/><path d="M36 30 Q52 8 68 30 Q52 22 36 30Z" fill="#6b5b95"/><circle cx="46" cy="34" r="3" fill="' + dark + '"/><circle cx="58" cy="34" r="3" fill="' + dark + '"/><path d="M82 90 V30 a8 8 0 0 1 14 4" stroke="#8a6d3b" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="24" cy="66" r="6" fill="#ffe9a3"/>',
    kelp: '<path d="M30 92 Q22 58 34 34 Q40 58 38 92Z" fill="' + c + '"/><path d="M52 92 Q46 44 58 18 Q66 50 62 92Z" fill="#4c8a52"/><path d="M72 92 Q80 60 70 38 Q84 60 80 92Z" fill="' + c + '"/><circle cx="47" cy="50" r="4" fill="#eaffea"/><circle cx="63" cy="50" r="4" fill="#eaffea"/><path d="M46 64 q9 6 18 0" stroke="#eaffea" stroke-width="3.5" fill="none" stroke-linecap="round"/>',
    wraith: '<path d="M28 88 Q24 40 52 26 Q80 40 76 88 L66 78 L57 88 L48 78 L38 88Z" fill="' + c + '" opacity="0.92"/><circle cx="42" cy="48" r="5" fill="#0e2a3d"/><circle cx="62" cy="48" r="5" fill="#0e2a3d"/><ellipse cx="52" cy="64" rx="6" ry="9" fill="#0e2a3d"/>',
    urchin: '<circle cx="52" cy="56" r="27" fill="' + c + '"/><path d="M52 20 V6 M30 30 L20 18 M74 30 L84 18 M24 52 H8 M80 52 h16 M32 78 L22 90 M72 78 l10 12 M52 84 v12" stroke="' + c + '" stroke-width="6" stroke-linecap="round"/><circle cx="43" cy="52" r="4" fill="#fff"/><circle cx="61" cy="52" r="4" fill="#fff"/><path d="M42 68 q10-6 20 0" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round"/>',
    leviathan: '<ellipse cx="52" cy="60" rx="38" ry="27" fill="' + c + '"/><path d="M86 52 Q104 38 102 18 Q88 28 80 42Z" fill="#2f6390"/><path d="M30 84 q-8 10-18 10 q6-12 14-16Z" fill="#2f6390"/><path d="M18 62 q14 8 30 2" stroke="#fff" stroke-width="4" fill="none"/><path d="M24 68 l5 8 5-7 5 8 5-7" stroke="#fff" stroke-width="3.5" fill="none"/><circle cx="36" cy="48" r="4.5" fill="' + dark + '"/><path d="M46 34 q8-12 20-12 q-4 10-12 14Z" fill="#2f6390"/>',
    admiral: '<path d="M32 90 V52 a20 20 0 0 1 40 0 V90Z" fill="' + c + '"/><circle cx="52" cy="40" r="16" fill="#d9cdea"/><path d="M30 32 Q52 12 74 32 L68 38 Q52 28 36 38Z" fill="#3a2d5c"/><circle cx="46" cy="42" r="3.2" fill="' + dark + '"/><circle cx="58" cy="42" r="3.2" fill="' + dark + '"/><path d="M44 56 q8 5 16 0" stroke="' + dark + '" stroke-width="3" fill="none"/><path d="M78 84 L94 40 M94 40 l-10 4 M94 40 l-2 11" stroke="#d8d8d8" stroke-width="5" stroke-linecap="round"/><circle cx="52" cy="70" r="5" fill="#e8b34b"/>',
    boss: '<path d="M26 92 Q20 38 52 22 Q84 38 78 92 L66 80 L56 92 L46 80 L36 92Z" fill="#274b63"/><circle cx="52" cy="40" r="19" fill="#e8dcc0"/><path d="M30 34 Q52 6 74 34 L66 40 Q52 30 38 40Z" fill="' + c + '"/><circle cx="45" cy="42" r="3.6" fill="' + dark + '"/><circle cx="59" cy="42" r="3.6" fill="' + dark + '"/><path d="M43 56 q9 6 18 0" stroke="' + dark + '" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M84 92 L96 34" stroke="#8a6d3b" stroke-width="6" stroke-linecap="round"/><circle cx="97" cy="28" r="9" fill="#ffe9a3"/><path d="M16 66 q10-6 18 2 M88 66 q-8-8-16-2" stroke="#e8b34b" stroke-width="4" fill="none"/>',
  };
  return '<svg class="creature" viewBox="0 0 104 100" aria-hidden="true">' +
    '<ellipse cx="52" cy="93" rx="34" ry="6" fill="rgba(0,0,0,0.35)"/>' +
    (bodies[enemy.art] || bodies.wraith) + '</svg>';
};

// The lantern-keeper you play: oilskin coat, big lantern, harpoon.
TB.heroSvg = function () {
  return '<svg class="creature hero" viewBox="0 0 104 100" aria-hidden="true">' +
    '<ellipse cx="52" cy="93" rx="32" ry="6" fill="rgba(0,0,0,0.35)"/>' +
    '<path d="M34 92 L38 52 a14 14 0 0 1 28 0 L70 92Z" fill="#c65b39"/>' +
    '<path d="M38 70 h28" stroke="#8a3b22" stroke-width="5"/>' +
    '<circle cx="52" cy="38" r="15" fill="#f2c99a"/>' +
    '<path d="M34 34 Q52 16 70 34 L64 38 Q52 30 40 38Z" fill="#e8b34b"/>' +
    '<circle cx="47" cy="39" r="2.8" fill="#14242e"/><circle cx="57" cy="39" r="2.8" fill="#14242e"/>' +
    '<path d="M46 48 q6 4 12 0" stroke="#14242e" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    '<path d="M70 58 L84 66" stroke="#f2c99a" stroke-width="7" stroke-linecap="round"/>' +
    '<rect x="78" y="60" width="17" height="22" rx="3" fill="#3a2d1c"/>' +
    '<rect x="81" y="64" width="11" height="14" rx="2" fill="#ffe9a3"/>' +
    '<path d="M28 92 L20 30 M20 30 l-5 11 M20 30 l7 9" stroke="#cfd8dc" stroke-width="4.5" stroke-linecap="round"/>' +
  '</svg>';
};

TB.relicHtml = function (relicId) {
  const r = TB.relicById(relicId);
  return '<span class="relic" title="' + r.name + ' — ' + r.text + '">' + TB.icon(r.icon, 19) +
    '<span class="relic-name">' + r.name + '</span></span>';
};

TB.el = function (html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
};
TB.esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
} // end module scope
