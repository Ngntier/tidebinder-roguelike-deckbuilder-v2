// TIDEBINDER card library: four archetypes that interlock.
//  SURGE  - cheap multi-hits and energy refunds; rewards playing many cards.
//  SALT   - Saltrot stacks that melt enemies every turn; rewards patience.
//  WARD   - Block that bites back (Thorns) and converts into damage.
//  ECHO   - draw, discard and replay; rewards a lean, cycling deck.
// Every card is data: an fx bag the combat engine interprets, plus an
// upgraded fx bag used when the card is tempered at a rest site.
'use strict';
{ // module scope: TB is the shared namespace on window
const TB = window.TB = window.TB || {};

// fx keys: dmg, hits, all (damage to all), block, draw, energy, salt (Saltrot),
// weak (enemy deals 25% less), exposed (enemy takes 50% more), might (+damage),
// thorns, heal, maxHp, gold, discardDraw, exhaustSelf, retainBlock, vulnerableSelf
TB.CARDS = [
  // ---- starter deck ----
  { id:'harpoon', name:'Harpoon Cast', cost:1, type:'Attack', arch:'surge', rarity:'starter', icon:'harpoon',
    text:'Deal 6 damage.', fx:{dmg:6}, up:{dmg:9}, upText:'Deal 9 damage.' },
  { id:'tidewall', name:'Tidewall', cost:1, type:'Skill', arch:'ward', rarity:'starter', icon:'wave',
    text:'Gain 5 Block.', fx:{block:5}, up:{block:8}, upText:'Gain 8 Block.' },
  { id:'lantern', name:'Raise the Lantern', cost:1, type:'Skill', arch:'echo', rarity:'starter', icon:'lantern',
    text:'Draw 2 cards.', fx:{draw:2}, up:{draw:3}, upText:'Draw 3 cards.' },

  // ---- SURGE ----
  { id:'riptide', name:'Riptide Flurry', cost:1, type:'Attack', arch:'surge', rarity:'common', icon:'swirl',
    text:'Deal 3 damage 3 times.', fx:{dmg:3,hits:3}, up:{dmg:4,hits:3}, upText:'Deal 4 damage 3 times.' },
  { id:'undertow', name:'Undertow', cost:0, type:'Attack', arch:'surge', rarity:'common', icon:'hook',
    text:'Deal 4 damage. Draw 1 card.', fx:{dmg:4,draw:1}, up:{dmg:6,draw:1}, upText:'Deal 6 damage. Draw 1 card.' },
  { id:'secondwind', name:'Second Wind', cost:0, type:'Skill', arch:'surge', rarity:'common', icon:'gust',
    text:'Gain 1 Energy. Exhaust.', fx:{energy:1,exhaustSelf:1}, up:{energy:2,exhaustSelf:1}, upText:'Gain 2 Energy. Exhaust.' },
  { id:'breaker', name:'Breaker Wave', cost:2, type:'Attack', arch:'surge', rarity:'uncommon', icon:'breaker',
    text:'Deal 9 damage to ALL enemies.', fx:{all:9}, up:{all:13}, upText:'Deal 13 damage to ALL enemies.' },
  { id:'maelstrom', name:'Maelstrom', cost:2, type:'Attack', arch:'surge', rarity:'rare', icon:'vortex',
    text:'Deal 5 damage 4 times to random enemies.', fx:{dmg:5,hits:4,randomHits:1}, up:{dmg:7,hits:4,randomHits:1}, upText:'Deal 7 damage 4 times to random enemies.' },
  { id:'stormheart', name:'Stormheart', cost:1, type:'Power', arch:'surge', rarity:'rare', icon:'heart',
    text:'Gain 2 Might. Your attacks hit like weather.', fx:{might:2}, up:{might:3}, upText:'Gain 3 Might. Your attacks hit like weather.' },
  { id:'whitecap', name:'Whitecap Jab', cost:0, type:'Attack', arch:'surge', rarity:'common', icon:'cap',
    text:'Deal 5 damage.', fx:{dmg:5}, up:{dmg:8}, upText:'Deal 8 damage.' },
  { id:'surgechain', name:'Chain of Squalls', cost:1, type:'Attack', arch:'surge', rarity:'uncommon', icon:'chain',
    text:'Deal 7 damage. If this kills, gain 1 Energy and draw 1.', fx:{dmg:7,killEnergy:1,killDraw:1}, up:{dmg:10,killEnergy:1,killDraw:1}, upText:'Deal 10 damage. If this kills, gain 1 Energy and draw 1.' },

  // ---- SALT ----
  { id:'brine', name:'Brine Splash', cost:1, type:'Attack', arch:'salt', rarity:'common', icon:'drop',
    text:'Deal 4 damage. Apply 3 Saltrot.', fx:{dmg:4,salt:3}, up:{dmg:5,salt:5}, upText:'Deal 5 damage. Apply 5 Saltrot.' },
  { id:'saltfog', name:'Salt Fog', cost:1, type:'Skill', arch:'salt', rarity:'common', icon:'fog',
    text:'Apply 4 Saltrot to ALL enemies.', fx:{saltAll:4}, up:{saltAll:6}, upText:'Apply 6 Saltrot to ALL enemies.' },
  { id:'rustbite', name:'Rustbite', cost:1, type:'Attack', arch:'salt', rarity:'uncommon', icon:'fang',
    text:'Deal damage equal to twice the target\u2019s Saltrot.', fx:{dmgPerSalt:2}, up:{dmgPerSalt:3}, upText:'Deal damage equal to 3x the target\u2019s Saltrot.' },
  { id:'corrode', name:'Corrode the Hull', cost:1, type:'Skill', arch:'salt', rarity:'uncommon', icon:'crack',
    text:'Apply 2 Exposed and 2 Weakened.', fx:{exposed:2,weak:2}, up:{exposed:3,weak:3}, upText:'Apply 3 Exposed and 3 Weakened.' },
  { id:'deadsea', name:'Dead Sea Bloom', cost:2, type:'Power', arch:'salt', rarity:'rare', icon:'bloom',
    text:'At the start of each turn, apply 3 Saltrot to ALL enemies.', fx:{saltAura:3}, up:{saltAura:5}, upText:'At the start of each turn, apply 5 Saltrot to ALL enemies.' },
  { id:'pickling', name:'Pickling Jar', cost:0, type:'Skill', arch:'salt', rarity:'common', icon:'jar',
    text:'Apply 5 Saltrot. Exhaust.', fx:{salt:5,exhaustSelf:1}, up:{salt:8,exhaustSelf:1}, upText:'Apply 8 Saltrot. Exhaust.' },
  { id:'barnaclebite', name:'Barnacle Bite', cost:1, type:'Attack', arch:'salt', rarity:'common', icon:'shell',
    text:'Deal 7 damage. Apply 1 Weakened.', fx:{dmg:7,weak:1}, up:{dmg:10,weak:2}, upText:'Deal 10 damage. Apply 2 Weakened.' },

  // ---- WARD ----
  { id:'bulwark', name:'Bulwark of Kelp', cost:2, type:'Skill', arch:'ward', rarity:'common', icon:'kelp',
    text:'Gain 12 Block.', fx:{block:12}, up:{block:17}, upText:'Gain 17 Block.' },
  { id:'spinewall', name:'Spinewall', cost:1, type:'Skill', arch:'ward', rarity:'uncommon', icon:'spines',
    text:'Gain 6 Block and 3 Thorns.', fx:{block:6,thorns:3}, up:{block:9,thorns:5}, upText:'Gain 9 Block and 5 Thorns.' },
  { id:'reefslam', name:'Reef Slam', cost:2, type:'Attack', arch:'ward', rarity:'uncommon', icon:'reef',
    text:'Deal damage equal to your Block.', fx:{dmgPerBlock:1}, up:{dmgPerBlock:1,block:6}, upText:'Gain 6 Block. Deal damage equal to your Block.' },
  { id:'anchorhold', name:'Anchorhold', cost:1, type:'Power', arch:'ward', rarity:'rare', icon:'anchor',
    text:'Your Block no longer expires at end of turn.', fx:{retainBlock:1}, up:{retainBlock:1,block:8}, upText:'Gain 8 Block. Your Block no longer expires.' },
  { id:'shellguard', name:'Shellguard', cost:1, type:'Skill', arch:'ward', rarity:'common', icon:'shell2',
    text:'Gain 7 Block. Draw 1 card.', fx:{block:7,draw:1}, up:{block:10,draw:1}, upText:'Gain 10 Block. Draw 1 card.' },
  { id:'tidalreturn', name:'Tidal Return', cost:1, type:'Attack', arch:'ward', rarity:'common', icon:'return',
    text:'Deal 6 damage. Gain 6 Block.', fx:{dmg:6,block:6}, up:{dmg:9,block:9}, upText:'Deal 9 damage. Gain 9 Block.' },
  { id:'lighthouse', name:'Lighthouse Stance', cost:2, type:'Power', arch:'ward', rarity:'rare', icon:'tower',
    text:'At the start of each turn, gain 6 Block.', fx:{blockAura:6}, up:{blockAura:9}, upText:'At the start of each turn, gain 9 Block.' },

  // ---- ECHO ----
  { id:'echoes', name:'Echoes Below', cost:1, type:'Skill', arch:'echo', rarity:'common', icon:'echo',
    text:'Discard your hand, then draw that many +1.', fx:{discardDraw:1}, up:{discardDraw:2}, upText:'Discard your hand, then draw that many +2.' },
  { id:'dredge', name:'Dredge the Deep', cost:1, type:'Skill', arch:'echo', rarity:'uncommon', icon:'dredge',
    text:'Draw 3 cards. Gain 1 Energy next turn.', fx:{draw:3,energyNext:1}, up:{draw:4,energyNext:1}, upText:'Draw 4 cards. Gain 1 Energy next turn.' },
  { id:'siren', name:'Siren\u2019s Verse', cost:1, type:'Skill', arch:'echo', rarity:'uncommon', icon:'siren',
    text:'Apply 2 Weakened to ALL enemies. Draw 1.', fx:{weakAll:2,draw:1}, up:{weakAll:3,draw:1}, upText:'Apply 3 Weakened to ALL enemies. Draw 1.' },
  { id:'glasssea', name:'Glass Sea', cost:0, type:'Skill', arch:'echo', rarity:'rare', icon:'glass',
    text:'Draw 2 cards. Gain 1 Energy. Exhaust.', fx:{draw:2,energy:1,exhaustSelf:1}, up:{draw:3,energy:1,exhaustSelf:1}, upText:'Draw 3 cards. Gain 1 Energy. Exhaust.' },
  { id:'fathom', name:'Fathomless Gaze', cost:1, type:'Attack', arch:'echo', rarity:'common', icon:'eye',
    text:'Deal 8 damage. Apply 1 Exposed.', fx:{dmg:8,exposed:1}, up:{dmg:11,exposed:2}, upText:'Deal 11 damage. Apply 2 Exposed.' },
  { id:'undertide', name:'Undertide Memory', cost:2, type:'Power', arch:'echo', rarity:'rare', icon:'memory',
    text:'Draw 1 extra card at the start of each turn.', fx:{drawAura:1}, up:{drawAura:1,energy:1}, upText:'Gain 1 Energy. Draw 1 extra card each turn.' },
  { id:'driftwood', name:'Driftwood Charm', cost:0, type:'Skill', arch:'echo', rarity:'common', icon:'drift',
    text:'Gain 4 Block. Draw 1 card.', fx:{block:4,draw:1}, up:{block:7,draw:1}, upText:'Gain 7 Block. Draw 1 card.' },

  // ---- curses & specials (never offered as rewards) ----
  { id:'soggy', name:'Soggy Chart', cost:1, type:'Curse', arch:'curse', rarity:'curse', icon:'chart',
    text:'Unplayable. It only weighs the boat down.', fx:{unplayable:1} },
  { id:'barnaclecurse', name:'Barnacle Curse', cost:1, type:'Curse', arch:'curse', rarity:'curse', icon:'barnacle',
    text:'Unplayable. At end of turn, take 2 damage.', fx:{unplayable:1,endTurnPain:2} },
];

TB.cardById = function (id) { return TB.CARDS.find(c => c.id === id); };

// A fresh copy of a card for a deck; uid keeps duplicates distinct.
let cardUid = 1;
TB.makeCard = function (id, upgraded) {
  const base = TB.cardById(id);
  return { uid: cardUid++, id, upgraded: !!upgraded,
           name: base.name + (upgraded ? '+' : ''),
           cost: base.cost, type: base.type, arch: base.arch,
           rarity: base.rarity, icon: base.icon,
           text: upgraded && base.upText ? base.upText : base.text,
           fx: upgraded && base.up ? base.up : base.fx };
};

TB.starterDeck = function () {
  const ids = ['harpoon','harpoon','harpoon','harpoon','tidewall','tidewall','tidewall','tidewall','lantern','undertow'];
  return ids.map(id => TB.makeCard(id));
};

// Weighted reward pool: commons often, rares as a treat.
TB.rollRewardCards = function (rng, count, rareBoost) {
  const pool = TB.CARDS.filter(c => ['common','uncommon','rare'].includes(c.rarity));
  const picked = [];
  let guard = 0;
  while (picked.length < count && guard++ < 200) {
    const roll = rng();
    const want = roll < 0.10 + (rareBoost || 0) ? 'rare' : roll < 0.42 ? 'uncommon' : 'common';
    const options = pool.filter(c => c.rarity === want && !picked.includes(c.id));
    if (!options.length) continue;
    picked.push(options[Math.floor(rng() * options.length)].id);
  }
  return picked.map(id => TB.makeCard(id));
};

// Relics: run-long passive rules that bend a build around them.
TB.RELICS = [
  { id:'compass', name:'Brass Compass', icon:'compass', text:'Start each combat with 1 extra Energy on turn one.' },
  { id:'conch', name:'Listening Conch', icon:'conch', text:'Draw 1 extra card on the first turn of combat.' },
  { id:'saltpouch', name:'Salt Pouch', icon:'pouch', text:'Your Saltrot applies +1 stack.' },
  { id:'ironkeel', name:'Iron Keel', icon:'keel', text:'Gain 4 Block at the start of each combat.' },
  { id:'gullfeather', name:'Gull Feather', icon:'feather', text:'The first Attack each combat costs 0.' },
  { id:'deeppearl', name:'Deep Pearl', icon:'pearl', text:'Heal 4 HP after every combat.' },
  { id:'stormjar', name:'Storm in a Jar', icon:'jar2', text:'Enemies start combat with 2 Saltrot.' },
  { id:'chartcase', name:'Chart Case', icon:'case', text:'Card rewards offer 4 choices instead of 3.' },
  { id:'goldenhook', name:'Golden Hook', icon:'hook2', text:'Gain 25% more gold from combat.' },
  { id:'tideclock', name:'Tide Clock', icon:'clock', text:'Every 3rd turn, gain 1 extra Energy.' },
  { id:'whalebone', name:'Whalebone Charm', icon:'bone', text:'+12 Max HP. Heal 12 now.' },
  { id:'mirrorfin', name:'Mirrorfin Scale', icon:'scale', text:'Start each combat with 2 Thorns.' },
];
TB.relicById = function (id) { return TB.RELICS.find(r => r.id === id); };
TB.rollRelic = function (rng, owned) {
  const options = TB.RELICS.filter(r => !owned.includes(r.id));
  if (!options.length) return null;
  return options[Math.floor(rng() * options.length)].id;
};
} // end module scope
