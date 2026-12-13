// TIDEBINDER chart generation: a branching sea-chart of rooms.
// Twelve rows of sailing, then the Drowned Cartographer waits at the top.
// Every node links to one or two nodes in the next row, so each run is a
// route-planning problem: safe harbors, or the elite that pays a relic?
'use strict';
{ // module scope
const TB = window.TB;

TB.NODE_TYPES = {
  battle:   { icon:'sword',  label:'Battle',   blurb:'A fight. Win gold and a card.' },
  elite:    { icon:'skull',  label:'Elite',    blurb:'A brutal fight. Win a relic.' },
  rest:     { icon:'camp',   label:'Harbor',   blurb:'Rest to heal, or temper a card.' },
  shop:     { icon:'coin',   label:'Shop',     blurb:'Buy cards and relics. Remove a card.' },
  event:    { icon:'omen',   label:'Omen',     blurb:'Something strange on the water.' },
  treasure: { icon:'chest',  label:'Treasure', blurb:'A wreck full of salvage. A free relic.' },
  boss:     { icon:'crown',  label:'THE DROWNED CARTOGRAPHER', blurb:'The end of the chart. End the run, or be erased from it.' },
};

TB.MAP_ROWS = 12;

// Deterministic-ish seeded RNG so a chart can be shared by seed.
TB.makeRng = function (seed) {
  let s = (seed >>> 0) || 1;
  return function () {
    s |= 0; s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

TB.generateMap = function (rng) {
  const rows = [];
  for (let r = 0; r < TB.MAP_ROWS; r++) {
    const count = r === 0 ? 3 : 3 + Math.floor(rng() * 3); // 3-5 harbors per row
    const row = [];
    for (let c = 0; c < count; c++) {
      row.push({ id: 'n' + r + '-' + c, row: r, col: c,
                 x: (c + 0.5) / count + (rng() - 0.5) * 0.06,
                 type: 'battle', next: [], visited: false });
    }
    rows.push(row);
  }
  // Room flavour: early rows are mostly fights; the middle opens up;
  // a guaranteed harbor before the boss lets you patch the hull.
  for (let r = 0; r < TB.MAP_ROWS; r++) {
    for (const node of rows[r]) {
      if (r === 0) { node.type = 'battle'; continue; }
      if (r === TB.MAP_ROWS - 1) { node.type = rng() < 0.6 ? 'rest' : 'shop'; continue; }
      const roll = rng();
      if (r >= 3 && roll < 0.12) node.type = 'elite';
      else if (roll < 0.24) node.type = 'event';
      else if (roll < 0.36) node.type = 'rest';
      else if (roll < 0.46) node.type = 'shop';
      else if (r >= 4 && roll < 0.52) node.type = 'treasure';
      else node.type = 'battle';
    }
  }
  // Guarantee at least one elite and one treasure somewhere mid-chart.
  rows[5][Math.floor(rng() * rows[5].length)].type = 'elite';
  rows[7][Math.floor(rng() * rows[7].length)].type = 'treasure';
  // Edges: each node sails to the nearest one or two nodes above it,
  // and every node above keeps at least one incoming route.
  for (let r = 0; r < TB.MAP_ROWS - 1; r++) {
    for (const node of rows[r]) {
      const sorted = [...rows[r + 1]].sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng() < 0.55) node.next.push(sorted[1].id);
    }
    for (const above of rows[r + 1]) {
      if (!rows[r].some(n => n.next.includes(above.id))) {
        const nearest = [...rows[r]].sort((a, b) => Math.abs(a.x - above.x) - Math.abs(b.x - above.x))[0];
        nearest.next.push(above.id);
      }
    }
  }
  const boss = { id:'boss', row: TB.MAP_ROWS, col: 0, x: 0.5, type:'boss', next: [], visited:false };
  for (const node of rows[TB.MAP_ROWS - 1]) node.next = ['boss'];
  return { rows, boss, byId: Object.fromEntries([...rows.flat(), boss].map(n => [n.id, n])) };
};
} // end module scope
