/* EMBERFALL — headless logic tests + greedy-bot balance simulation.
   Run: node tests/simulate.js   (exit code 0 = all checks passed) */
'use strict';
const path = require('path');
const js = f => require(path.join(__dirname, '..', 'game', 'js', f));
js('rng-and-utils.js'); js('data-cards.js'); js('data-enemies.js');
js('data-relics-events-potions.js'); js('run-state.js'); js('combat.js');
const EF = globalThis.EF;

let failures = 0;
function check(name, cond) {
  console.log((cond ? 'PASS' : 'FAIL') + '  ' + name);
  if (!cond) failures++;
}

/* ---- content counts ---- */
check('at least 35 distinct cards (' + EF.CARDS.length + ')', EF.CARDS.length >= 35);
check('at least 10 enemy types (' + EF.ENEMIES.length + ')', EF.ENEMIES.length >= 10);
check('at least 12 relics (' + EF.RELICS.length + ')', EF.RELICS.length >= 12);
check('2 bosses', EF.ENEMIES.filter(e => e.boss).length === 2);
check('every card has text/cost/type/icon', EF.CARDS.every(c => c.text && c.cost >= 0 && c.type && c.icon));
check('every enemy has an intent pattern', EF.ENEMIES.every(e => e.moves.length >= 3));
check('reward pool excludes starters/curses',
  EF.REWARD_POOL.every(c => ['common', 'uncommon', 'rare'].includes(c.rarity)));

/* ---- RNG determinism ---- */
const a = EF.makeRng('EMBERFALL'), b = EF.makeRng('EMBERFALL');
check('seeded RNG is deterministic', [0,0,0,0,0].every(() => a() === b()));

/* ---- damage math ---- */
let r = EF.calcDamage(10, { strength: 2, weak: 0 }, { vulnerable: 1, block: 5 });
check('damage: (10+2)*1.5=18, 5 blocked, 13 through', r.total === 18 && r.blocked === 5 && r.hpLoss === 13);
r = EF.calcDamage(10, { strength: 0, weak: 1 }, { vulnerable: 0, block: 99 });
check('damage: weak cuts to 7, fully blocked', r.total === 7 && r.hpLoss === 0);
check('block: dex + frail', EF.calcBlock(10, 2, 1) === 9);

/* ---- map generation ---- */
EF.newRun('MAPTEST');
check('map has 8 rows + boss row', EF.G.map.length === 9);
check('boss row is a single boss node', EF.G.map[8].length === 1 && EF.G.map[8][0].type === 'boss');
check('every non-boss node connects upward',
  EF.G.map.slice(0, 8).every(row => row.every(n => n.next.length >= 1)));
check('row 0 is always a fight', EF.G.map[0].every(n => n.type === 'fight'));

/* ---- greedy bot full-run simulation ---- */
EF.onCombatWin = function () {};
EF.onDefeat = function () {};

function incomingDamage() {
  const C = EF.G.combat;
  return C.enemies.filter(e => !e.dead).reduce((sum, e) => {
    const mv = e.def.moves[e.moveIdx % e.def.moves.length];
    if (!mv.dmg) return sum;
    let d = mv.dmg + e.strength;
    if (e.weak > 0) d = Math.floor(d * 0.75);
    return sum + d * (mv.hits || 1);
  }, 0);
}
function botTurn() {
  const C = EF.G.combat;
  // drink a potion when in real danger
  const danger = incomingDamage() - C.player.block >= EF.G.hp || EF.G.hp <= 22;
  if (danger && EF.G.potions.length) EF.usePotion(0);
  let guard = 0;
  while (!C.over && guard++ < 30) {
    const alive = C.enemies.map((e, i) => ({ e, i })).filter(x => !x.e.dead);
    if (!alive.length) break;
    const lowest = alive.slice().sort((x, y) => x.e.hp - y.e.hp)[0];
    const incoming = incomingDamage();
    // score each playable card
    let best = -1, bestScore = 0.5;
    C.hand.forEach((inst, i) => {
      if (!EF.canPlay(i)) return;
      const base = EF.CARD_BY_ID[inst.id], fx = EF.cardFx(inst);
      let s = 0;
      if (fx.dmg) s += fx.dmg * (fx.hits || 1) * (base.target === 'all' ? alive.length : 1);
      if (fx.block) s += Math.min(fx.block, Math.max(0, incoming - C.player.block)) * 1.1 + 1;
      if (fx.poison) s += fx.poison * 1.6;
      if (fx.vuln) s += 5; if (fx.weak) s += 5;
      if (fx.strength) s += 7; if (fx.dex) s += 6;
      if (fx.draw) s += fx.draw * 3; if (fx.energy) s += 4;
      if (fx.heal) s += Math.min(fx.heal, EF.G.maxHp - EF.G.hp) * 0.9;
      if (fx.powerStrength || fx.powerHeal || fx.powerBarricade || fx.powerFreeSkills) s += 12;
      if (fx.selfDmg) s -= fx.selfDmg * 1.2;
      s -= EF.cardCost(inst) * 0.4;
      if (s > bestScore) { bestScore = s; best = i; }
    });
    if (best < 0) break;
    const base = EF.CARD_BY_ID[C.hand[best].id];
    if (!EF.playCard(best, base.target === 'enemy' ? lowest.i : undefined)) break;
  }
  if (!C.over) EF.endTurn();
}
function botFight(kind) {
  EF.startCombat(kind);
  let turns = 0;
  while (!EF.G.combat.over && turns++ < 80 && EF.G.hp > 0) botTurn();
  return EF.G.hp > 0;
}
function draftScore(card) {
  const fx = card.fx;
  let s = (fx.dmg || 0) * (fx.hits || 1) + (fx.block || 0) * 0.8 + (fx.poison || 0) * 1.6
    + (fx.strength || 0) * 6 + (fx.dex || 0) * 5 + (fx.draw || 0) * 3 + (fx.energy || 0) * 4
    + (fx.heal || 0) + (fx.vuln || 0) * 4 + (fx.weak || 0) * 4
    + (fx.powerStrength || fx.powerHeal || fx.powerBarricade || fx.powerFreeSkills ? 14 : 0)
    - card.cost * 2 - (fx.selfDmg || 0);
  if (card.rarity === 'rare') s += 4;
  return s;
}
function simulateRun(seed) {
  EF.newRun(seed);
  const G = EF.G;
  for (let act = 1; act <= 2; act++) {
    G.act = act;
    // a realistic path: fights, one elite, rests, shop-ish upgrade, boss
    const plan = ['fight', 'fight', 'fight', 'rest', 'elite', 'fight', 'rest', 'boss'];
    for (const kind of plan) {
      if (kind === 'rest') {
        if (G.hp < G.maxHp * 0.65) EF.heal(Math.floor(G.maxHp * 0.3));
        else { const c = G.deck.find(c => !c.up && EF.CARD_BY_ID[c.id].up); if (c) c.up = true; }
        continue;
      }
      if (!botFight(kind)) return { won: false, act, kind };
      const offers = EF.randomCardReward(3);
      const pick = offers.slice().sort((x, y) => draftScore(y) - draftScore(x))[0];
      if (draftScore(pick) > 4) G.deck.push({ id: pick.id, up: false });
      if (kind === 'elite' || kind === 'boss') EF.gainRelic(EF.randomRelic());
      if (G.rng.chance(0.3) && G.potions.length < G.potionSlots) G.potions.push(G.rng.pick(EF.POTIONS).id);
    }
    if (act === 1) EF.heal(Math.floor(G.maxHp * 0.5));
  }
  return { won: true, hp: G.hp };
}
const N = 300;
let wins = 0; const deaths = {};
for (let i = 0; i < N; i++) {
  const res = simulateRun('SIM-' + i);
  if (res.won) wins++; else deaths[res.act + ':' + res.kind] = (deaths[res.act + ':' + res.kind] || 0) + 1;
}
console.log('\nGreedy-bot simulation: ' + wins + '/' + N + ' full runs won (' +
  Math.round(wins / N * 100) + '%). Deaths by stage:', JSON.stringify(deaths));
check('game is winnable by a competent bot (>15% wins)', wins / N > 0.15);
check('game is losable (<92% wins)', wins / N < 0.92);

console.log(failures ? '\n' + failures + ' CHECK(S) FAILED' : '\nALL CHECKS PASSED');
process.exit(failures ? 1 : 0);
