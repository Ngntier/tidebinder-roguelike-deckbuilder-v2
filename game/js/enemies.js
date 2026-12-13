// TIDEBINDER bestiary: the drowned archipelago's residents.
// Each foe has a readable intent cycle: attack, multi-hit, guard, buff,
// debuff or summon, shown above its head before it acts so you can plan.
'use strict';
{ // module scope
const TB = window.TB;

// move: {kind:'attack'|'multi'|'guard'|'buff'|'debuff'|'summon', dmg, hits, block, might, weak, exposed, salt, label}
TB.ENEMIES = {
  gull: { name:'Gloom Gull', hp:[14,18], art:'gull', hue:'#9fb4c7', scale:0.9, moves:[
    {kind:'attack', dmg:6, label:'Peck'}, {kind:'attack', dmg:8, label:'Divebomb'},
    {kind:'debuff', weak:1, label:'Shriek'} ] },
  crab: { name:'Cinder Crab', hp:[22,28], art:'crab', hue:'#d96f4e', scale:1.0, moves:[
    {kind:'attack', dmg:7, label:'Snap'}, {kind:'guard', block:9, label:'Shell Up'},
    {kind:'multi', dmg:3, hits:3, label:'Scuttle Frenzy'} ] },
  eel: { name:'Lantern Eel', hp:[18,24], art:'eel', hue:'#7fd4c1', scale:1.0, moves:[
    {kind:'attack', dmg:9, label:'Lure Bite'}, {kind:'debuff', exposed:1, label:'Blinding Glow'},
    {kind:'attack', dmg:6, label:'Coil Strike'} ] },
  barnacle: { name:'Barnacle Knight', hp:[34,42], art:'knight', hue:'#c9b458', scale:1.1, moves:[
    {kind:'guard', block:12, label:'Raise Reefshield'}, {kind:'attack', dmg:11, label:'Coral Lance'},
    {kind:'buff', might:2, label:'Tide Oath'} ] },
  shepherd: { name:'Fog Shepherd', hp:[26,32], art:'shepherd', hue:'#b8a9d9', scale:1.05, moves:[
    {kind:'debuff', weak:2, label:'Muffle the Bell'}, {kind:'attack', dmg:8, label:'Crook Hook'},
    {kind:'summon', label:'Call the Flock'} ] },
  kelp: { name:'Kelp Revenant', hp:[30,38], art:'kelp', hue:'#5da864', scale:1.1, moves:[
    {kind:'multi', dmg:4, hits:2, label:'Grasping Fronds'}, {kind:'attack', dmg:12, label:'Drowning Grip'},
    {kind:'guard', block:8, label:'Sway Aside'} ] },
  wraith: { name:'Tide Wraith', hp:[24,30], art:'wraith', hue:'#6fb7e8', scale:1.05, moves:[
    {kind:'attack', dmg:10, label:'Cold Grasp'}, {kind:'debuff', exposed:2, label:'Name Your Drowning'},
    {kind:'multi', dmg:4, hits:3, label:'Many Hands'} ] },
  urchin: { name:'Urchin Brute', hp:[40,48], art:'urchin', hue:'#4a4e69', scale:1.15, moves:[
    {kind:'attack', dmg:13, label:'Spine Slam'}, {kind:'buff', might:2, label:'Bristle'},
    {kind:'guard', block:10, label:'Curl Tight'} ] },
  // elites
  leviathan: { name:'Pocket Leviathan', hp:[72,82], art:'leviathan', hue:'#3e7cb1', scale:1.35, elite:true, moves:[
    {kind:'multi', dmg:5, hits:3, label:'Tail Sweep'}, {kind:'attack', dmg:16, label:'Swallow the Light'},
    {kind:'guard', block:14, label:'Deep Breath'} ] },
  admiral: { name:'The Sunken Admiral', hp:[66,76], art:'admiral', hue:'#8e6cc8', scale:1.3, elite:true, moves:[
    {kind:'buff', might:3, label:'All Hands, Drown!'}, {kind:'attack', dmg:14, label:'Cutlass of Wrecks'},
    {kind:'summon', label:'Raise the Crew'} ] },
  // the boss at the end of the chart
  cartographer: { name:'The Drowned Cartographer', hp:[150,150], art:'boss', hue:'#e8b34b', scale:1.34, boss:true, moves:[
    {kind:'attack', dmg:15, label:'Redraw Your Coast'}, {kind:'debuff', weak:2, exposed:1, label:'Erase the Harbor'},
    {kind:'multi', dmg:6, hits:3, label:'A Thousand Shorelines'}, {kind:'guard', block:18, label:'Fold the Map'},
    {kind:'buff', might:2, label:'Ink the Deep'} ] },
};

// Which packs haunt which depth of the chart (row = how far you have sailed).
TB.encounterFor = function (rng, row, kind) {
  const pick = arr => arr[Math.floor(rng() * arr.length)];
  if (kind === 'boss') return ['cartographer'];
  if (kind === 'elite') return [pick(['leviathan','admiral'])];
  if (row <= 1) return pick([['gull'],['gull','gull'],['crab'],['eel']]);
  if (row <= 4) return pick([['crab','gull'],['eel','eel'],['barnacle'],['shepherd','gull'],['kelp']]);
  if (row <= 8) return pick([['wraith','eel'],['barnacle','gull'],['urchin'],['kelp','shepherd'],['crab','crab','gull']]);
  return pick([['urchin','wraith'],['barnacle','kelp'],['wraith','wraith','gull'],['shepherd','urchin']]);
};

TB.makeEnemy = function (rng, typeId, row) {
  const base = TB.ENEMIES[typeId];
  const depthBonus = base.boss || base.elite ? 0 : Math.floor(row * 0.8);
  const hp = base.hp[0] + Math.floor(rng() * (base.hp[1] - base.hp[0] + 1)) + depthBonus;
  return { uid: Math.random().toString(36).slice(2), type: typeId, name: base.name,
           art: base.art, hue: base.hue, scale: base.scale, elite: !!base.elite, boss: !!base.boss,
           hp, maxHp: hp, block: 0, salt: 0, weak: 0, exposed: 0, might: 0,
           moveIndex: Math.floor(rng() * base.moves.length), intent: null, flash: 0 };
};

// The intent an enemy shows this turn; damage already includes Might and
// the Weakened discount so the number on screen is the number you take.
TB.intentOf = function (enemy) {
  const move = TB.ENEMIES[enemy.type].moves[enemy.moveIndex % TB.ENEMIES[enemy.type].moves.length];
  const intent = Object.assign({}, move);
  if (move.dmg) {
    let dmg = move.dmg + enemy.might;
    if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
    intent.shownDmg = Math.max(1, dmg);
  }
  return intent;
};

TB.intentLabel = function (intent) {
  switch (intent.kind) {
    case 'attack': return { icon:'sword', text: String(intent.shownDmg), cls:'intent-attack' };
    case 'multi': return { icon:'swords', text: intent.shownDmg + 'x' + intent.hits, cls:'intent-attack' };
    case 'guard': return { icon:'shield', text: String(intent.block), cls:'intent-guard' };
    case 'buff': return { icon:'up', text: '+' + intent.might, cls:'intent-buff' };
    case 'debuff': return { icon:'hex', text: intent.weak ? 'Weak ' + intent.weak : 'Exposed ' + intent.exposed, cls:'intent-debuff' };
    case 'summon': return { icon:'summon', text: 'Summon', cls:'intent-buff' };
    default: return { icon:'hex', text:'?', cls:'intent-debuff' };
  }
};
} // end module scope
