// TIDEBINDER combat engine: turns, energy, Block, status effects and
// enemy intents. The engine mutates run/combat state and reports what
// happened as events so the UI can float damage numbers and shake sprites.
'use strict';
{ // module scope
const TB = window.TB;

TB.startCombat = function (run, node) {
  const kind = node.type === 'boss' ? 'boss' : node.type === 'elite' ? 'elite' : 'battle';
  const enemies = TB.encounterFor(run.rng, node.row, kind)
    .map(type => TB.makeEnemy(run.rng, type, node.row));
  const combat = {
    kind, node, turn: 0, energy: 3, maxEnergy: 3, energyNext: 0,
    hand: [], drawPile: TB.shuffle(run.rng, [...run.deck]), discardPile: [], exhaustPile: [],
    enemies, block: 0, might: 0, thorns: 0, retainBlock: false,
    saltAura: 0, blockAura: 0, drawAura: 0, firstAttackFree: run.relics.includes('gullfeather'),
    log: [], over: false, won: false,
  };
  if (run.relics.includes('ironkeel')) combat.block += 4;
  if (run.relics.includes('mirrorfin')) combat.thorns += 2;
  if (run.relics.includes('stormjar')) enemies.forEach(e => { e.salt += 2; });
  TB.beginPlayerTurn(run, combat, []);
  return combat;
};

TB.shuffle = function (rng, arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

TB.drawCards = function (run, combat, n, events) {
  for (let i = 0; i < n; i++) {
    if (!combat.drawPile.length) {
      if (!combat.discardPile.length) return;
      combat.drawPile = TB.shuffle(run.rng, combat.discardPile);
      combat.discardPile = [];
      events.push({ kind:'note', text:'Discard shuffled into deck' });
    }
    if (combat.hand.length >= 10) return;
    combat.hand.push(combat.drawPile.pop());
  }
};

TB.beginPlayerTurn = function (run, combat, events) {
  combat.turn += 1;
  combat.energy = combat.maxEnergy + combat.energyNext;
  combat.energyNext = 0;
  if (combat.turn === 1 && run.relics.includes('compass')) combat.energy += 1;
  if (combat.turn % 3 === 0 && run.relics.includes('tideclock')) combat.energy += 1;
  if (!combat.retainBlock) combat.block = 0;
  if (combat.blockAura) combat.block += combat.blockAura;
  if (combat.saltAura) combat.enemies.forEach(e => { if (e.hp > 0) e.salt += combat.saltAura; });
  // Saltrot melts at the start of your turn, then fades by one stack.
  for (const e of combat.enemies) {
    if (e.hp > 0 && e.salt > 0) {
      TB.damageEnemy(run, combat, e, e.salt, events, 'salt');
      e.salt = Math.max(0, e.salt - 1);
    }
  }
  let draw = 5 + combat.drawAura;
  if (combat.turn === 1 && run.relics.includes('conch')) draw += 1;
  TB.drawCards(run, combat, draw, events);
  combat.enemies.forEach(e => { e.intent = TB.intentOf(e); });
  TB.checkCombatEnd(run, combat, events);
};

TB.damageEnemy = function (run, combat, enemy, amount, events, source) {
  if (enemy.hp <= 0 || amount <= 0) return 0;
  let dmg = amount;
  if (source === 'attack') {
    dmg += combat.might;
    if (run.weak > 0) dmg = Math.floor(dmg * 0.75);
  }
  if (enemy.exposed > 0 && source !== 'salt') dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const dealt = dmg - blocked;
  enemy.hp -= dealt;
  enemy.flash = 1;
  events.push({ kind:'hit', target: enemy.uid, amount: dealt, blocked,
                text: blocked && !dealt ? 'Blocked' : '-' + dealt, tone: source === 'salt' ? 'salt' : 'dmg' });
  if (enemy.hp <= 0) events.push({ kind:'death', target: enemy.uid, text: enemy.name + ' sinks!' });
  return dealt;
};

TB.damagePlayer = function (run, combat, amount, events, attacker) {
  let dmg = amount;
  if (run.exposed > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(combat.block, dmg);
  combat.block -= blocked;
  const dealt = dmg - blocked;
  run.hp -= dealt;
  events.push({ kind:'playerHit', amount: dealt, blocked,
                text: blocked && !dealt ? 'Blocked!' : '-' + dealt, tone:'hurt' });
  if (attacker && combat.thorns > 0 && attacker.hp > 0) {
    TB.damageEnemy(run, combat, attacker, combat.thorns, events, 'thorns');
  }
  return dealt;
};

TB.cardNeedsTarget = function (card) {
  const fx = card.fx;
  return !!(fx.dmg || fx.salt || fx.weak || fx.exposed || fx.dmgPerSalt || fx.dmgPerBlock);
};

TB.cardCost = function (combat, card) {
  if (card.type === 'Attack' && combat.firstAttackFree) return 0;
  return card.cost;
};

TB.canPlay = function (combat, card) {
  return !combat.over && !card.fx.unplayable && TB.cardCost(combat, card) <= combat.energy;
};

// Play a card from hand onto target (enemy or null). Returns events.
TB.playCard = function (run, combat, card, target) {
  const events = [];
  const fx = card.fx;
  combat.energy -= TB.cardCost(combat, card);
  if (card.type === 'Attack') combat.firstAttackFree = false;
  combat.hand = combat.hand.filter(c => c.uid !== card.uid);
  const alive = () => combat.enemies.filter(e => e.hp > 0);
  const saltBonus = run.relics.includes('saltpouch') ? 1 : 0;
  let killed = false;
  const strike = (enemy, amount) => {
    const wasAlive = enemy.hp > 0;
    TB.damageEnemy(run, combat, enemy, amount, events, 'attack');
    if (wasAlive && enemy.hp <= 0) killed = true;
  };
  if (fx.dmg) {
    const hits = fx.hits || 1;
    for (let i = 0; i < hits; i++) {
      const victim = fx.randomHits ? alive()[Math.floor(run.rng() * alive().length)] : target;
      if (victim && victim.hp > 0) strike(victim, fx.dmg);
    }
  }
  if (fx.all) alive().forEach(e => strike(e, fx.all));
  if (fx.dmgPerSalt && target) strike(target, fx.dmgPerSalt * target.salt);
  if (fx.block) combat.block += fx.block;
  if (fx.dmgPerBlock && target) strike(target, combat.block * fx.dmgPerBlock);
  if (fx.salt && target && target.hp > 0) target.salt += fx.salt + saltBonus;
  if (fx.saltAll) alive().forEach(e => { e.salt += fx.saltAll + saltBonus; });
  if (fx.weak && target) target.weak += fx.weak;
  if (fx.weakAll) alive().forEach(e => { e.weak += fx.weakAll; });
  if (fx.exposed && target) target.exposed += fx.exposed;
  if (fx.might) combat.might += fx.might;
  if (fx.thorns) combat.thorns += fx.thorns;
  if (fx.heal) run.hp = Math.min(run.maxHp, run.hp + fx.heal);
  if (fx.energy) combat.energy += fx.energy;
  if (fx.energyNext) combat.energyNext += fx.energyNext;
  if (fx.retainBlock) combat.retainBlock = true;
  if (fx.saltAura) combat.saltAura += fx.saltAura;
  if (fx.blockAura) combat.blockAura += fx.blockAura;
  if (fx.drawAura) combat.drawAura += fx.drawAura;
  if (fx.discardDraw) {
    const n = combat.hand.length + fx.discardDraw;
    combat.discardPile.push(...combat.hand);
    combat.hand = [];
    TB.drawCards(run, combat, n, events);
  }
  if (fx.draw) TB.drawCards(run, combat, fx.draw, events);
  if (killed && fx.killEnergy) combat.energy += fx.killEnergy;
  if (killed && fx.killDraw) TB.drawCards(run, combat, fx.killDraw, events);
  events.push({ kind:'played', text: card.name, tone:'played' });
  if (card.type === 'Power' || fx.exhaustSelf) combat.exhaustPile.push(card);
  else combat.discardPile.push(card);
  TB.checkCombatEnd(run, combat, events);
  return events;
};

TB.endPlayerTurn = function (run, combat) {
  const events = [];
  for (const card of combat.hand) {
    if (card.fx.endTurnPain) TB.damagePlayer(run, combat, card.fx.endTurnPain, events, null);
  }
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  // Enemies act on the intents they showed.
  for (const enemy of combat.enemies) {
    if (enemy.hp <= 0 || run.hp <= 0) continue;
    enemy.block = 0;
    const intent = enemy.intent || TB.intentOf(enemy);
    events.push({ kind:'enemyAct', target: enemy.uid, text: enemy.name + ': ' + intent.label, tone:'enemy' });
    if (intent.kind === 'attack' || intent.kind === 'multi') {
      const hits = intent.hits || 1;
      for (let i = 0; i < hits && run.hp > 0; i++) {
        TB.damagePlayer(run, combat, intent.shownDmg, events, enemy);
      }
    } else if (intent.kind === 'guard') enemy.block += intent.block;
    else if (intent.kind === 'buff') enemy.might += intent.might;
    else if (intent.kind === 'debuff') {
      if (intent.weak) run.weak += intent.weak;
      if (intent.exposed) run.exposed += intent.exposed;
    } else if (intent.kind === 'summon' && combat.enemies.filter(e => e.hp > 0).length < 4) {
      const pup = TB.makeEnemy(run.rng, enemy.type === 'admiral' ? 'wraith' : 'gull', combat.node.row);
      pup.intent = TB.intentOf(pup);
      combat.enemies.push(pup);
      events.push({ kind:'note', text: pup.name + ' joins the fight!' });
    }
    enemy.moveIndex += 1;
    if (enemy.weak > 0) enemy.weak -= 1;
    if (enemy.exposed > 0) enemy.exposed -= 1;
  }
  if (run.weak > 0) run.weak -= 1;
  if (run.exposed > 0) run.exposed -= 1;
  if (run.hp > 0) TB.beginPlayerTurn(run, combat, events);
  TB.checkCombatEnd(run, combat, events);
  return events;
};

TB.checkCombatEnd = function (run, combat, events) {
  if (combat.over) return;
  if (run.hp <= 0) { combat.over = true; combat.won = false; run.hp = 0; }
  else if (combat.enemies.every(e => e.hp <= 0)) { combat.over = true; combat.won = true; }
  if (combat.over) events.push({ kind:'combatOver', won: combat.won });
};

TB.combatRewards = function (run, combat) {
  const base = combat.kind === 'elite' ? 55 : combat.kind === 'boss' ? 120 : 22;
  let gold = base + Math.floor(run.rng() * 18) + combat.node.row * 2;
  if (run.relics.includes('goldenhook')) gold = Math.floor(gold * 1.25);
  const choices = run.relics.includes('chartcase') ? 4 : 3;
  return { gold,
           cards: TB.rollRewardCards(run.rng, choices, combat.kind === 'elite' ? 0.12 : 0),
           relic: combat.kind === 'elite' || combat.kind === 'boss'
             ? TB.rollRelic(run.rng, run.relics) : null };
};
} // end module scope
