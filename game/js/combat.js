/* EMBERFALL — combat engine: piles, energy, statuses, intents, potions.
   UI hooks (EF.ui.*) are optional so the Node simulation can run headless. */
(function (root) {
  'use strict';
  var EF = root.EF = root.EF || {};
  EF.ui = EF.ui || {};
  function log(msg) { if (EF.ui.log) EF.ui.log(msg); }
  function floater(target, text, color) { if (EF.ui.floater) EF.ui.floater(target, text, color); }
  function render() { if (EF.ui.renderCombat) EF.ui.renderCombat(); if (EF.ui.renderTopbar) EF.ui.renderTopbar(); }

  EF.startCombat = function (kind) {
    var G = EF.G, rng = G.rng, ids;
    if (kind === 'boss') ids = [EF.BOSSES[G.act]];
    else if (kind === 'elite') ids = [rng.pick(EF.ELITES[G.act])];
    else ids = rng.pick(EF.ENCOUNTERS[G.act]).slice();
    // gentle act scaling so act 2 bites harder
    var scale = G.act === 2 ? 1.08 : 1;
    var enemies = ids.map(function (id, i) {
      var def = EF.ENEMY_BY_ID[id];
      var hp = Math.round(rng.int(def.hp[0], def.hp[1]) * scale);
      return { def: def, hp: hp, maxHp: hp, block: 0, strength: 0, weak: 0, vuln: 0, poison: 0,
               moveIdx: rng.int(0, def.moves.length - 1), uid: 'e' + i };
    });
    var C = G.combat = {
      kind: kind, enemies: enemies, turn: 0, over: false, selected: -1,
      draw: rng.shuffle(G.deck.map(function (c) { return { id: c.id, up: c.up }; })),
      hand: [], discard: [], exhaust: [],
      player: { block: EF.relicFx('startBlock'), energy: 3, maxEnergy: 3 + EF.relicFx('startEnergy'),
                strength: EF.relicFx('strength'), dex: EF.relicFx('dex'),
                weak: 0, vuln: 0, frail: 0, powers: {} }
    };
    var poisonAll = EF.relicFx('startPoisonAll');
    if (poisonAll) enemies.forEach(function (e) { e.poison += poisonAll; });
    G.stats.battles++;
    if (kind === 'elite') G.stats.elites++;
    if (kind === 'boss') G.stats.bosses++;
    log(kind === 'boss' ? '👑 ' + enemies[0].def.name + ' bars the way!'
      : kind === 'elite' ? '💀 An elite foe approaches…' : '⚔️ Battle begins!');
    if (EF.ui.banner) EF.ui.banner(kind==='boss'?'👑 BOSS BATTLE':kind==='elite'?'💀 ELITE BATTLE':'⚔️ BATTLE');
    EF.startTurn(true);
    render();
    return C;
  };

  EF.startTurn = function (first) {
    var G = EF.G, C = G.combat, P = C.player;
    C.turn++; G.stats.turns++;
    if (!P.powers.barricade) P.block = 0;
    P.energy = P.maxEnergy;
    if (P.powers.strength) { P.strength += P.powers.strength; log('👹 Ember Ascendant: +' + P.powers.strength + ' Strength.'); }
    if (P.powers.heal) { EF.heal(P.powers.heal); floater('player', '+' + P.powers.heal + ' HP', '#7be495'); }
    var healTurn = EF.relicFx('healPerTurn');
    if (healTurn && !first) EF.heal(healTurn);
    var drawN = 5 + (first ? EF.relicFx('firstTurnDraw') : 0)
              + (EF.relicFx('drawEvery3') && C.turn % 3 === 0 ? EF.relicFx('drawEvery3') : 0);
    EF.drawCards(drawN);
    if (EF.sfx && !first) EF.sfx.turn();
    render();
  };

  EF.drawCards = function (n) {
    var C = EF.G.combat;
    for (var i = 0; i < n; i++) {
      if (C.hand.length >= 10) break;
      if (!C.draw.length) {
        if (!C.discard.length) break;
        C.draw = EF.G.rng.shuffle(C.discard); C.discard = [];
        log('♻️ Discard shuffled into draw pile.');
      }
      C.hand.push(C.draw.pop());
    }
  };

  EF.cardCost = function (inst) {
    var base = EF.CARD_BY_ID[inst.id], C = EF.G.combat;
    if (C && C.player.powers.freeSkills && base.type === 'skill') return 0;
    return base.cost;
  };
  EF.canPlay = function (idx) {
    var C = EF.G.combat; if (!C || C.over) return false;
    var inst = C.hand[idx]; if (!inst) return false;
    if (EF.cardFx(inst).unplayable) return false;
    return EF.cardCost(inst) <= C.player.energy;
  };

  function damageEnemy(e, base, opts) {
    opts = opts || {};
    var G = EF.G, C = G.combat;
    var dmgBase = base;
    if (opts.execute && e.hp <= e.maxHp / 2) dmgBase *= 2;
    var res = EF.calcDamage(dmgBase, { strength: opts.noStrength ? 0 : C.player.strength, weak: C.player.weak },
                             { vulnerable: e.vuln, block: e.block });
    e.block -= res.blocked; e.hp -= res.hpLoss;
    G.stats.damageDealt += res.hpLoss;
    floater(e.uid, '-' + res.total, res.hpLoss ? '#ffd27a' : '#9fd8ff');
    if (EF.sfx) EF.sfx.hit();
    if (EF.ui.shake) EF.ui.shake(e.uid);
    if (e.hp <= 0 && !e.dead) { e.dead = true; e.hp = 0; log('💀 ' + e.def.name + ' is reduced to ash!'); }
    return res;
  }
  EF.damageEnemy = damageEnemy;

  function damagePlayer(base, attacker) {
    var G = EF.G, C = G.combat, P = C.player;
    var res = EF.calcDamage(base, attacker || {}, { vulnerable: P.vuln, block: P.block });
    P.block -= res.blocked; G.hp -= res.hpLoss; G.stats.damageTaken += res.hpLoss;
    floater('player', res.hpLoss ? '-' + res.hpLoss + ' HP' : 'Blocked!', res.hpLoss ? '#ff8a8a' : '#9fd8ff');
    if (res.hpLoss && EF.sfx) EF.sfx.hurt(); else if (EF.sfx) EF.sfx.block();
    if (EF.ui.shake) EF.ui.shake('player');
    if (G.hp <= 0) {
      if (EF.hasRelic('phoenixfeather') && !G.reviveUsed) {
        G.reviveUsed = true; G.hp = Math.max(1, Math.floor(G.maxHp * 0.3));
        log('🪶 Phoenix Feather flares — you rise from the ash!');
        floater('player', 'REVIVED!', '#ffb347');
      } else { G.hp = 0; C.over = true; if (EF.onDefeat) EF.onDefeat(); }
    }
    return res;
  }
  EF.damagePlayer = damagePlayer;

  EF.playCard = function (idx, targetIdx) {
    var G = EF.G, C = G.combat, P = C.player;
    if (!EF.canPlay(idx)) return false;
    var inst = C.hand[idx], base = EF.CARD_BY_ID[inst.id], fx = EF.cardFx(inst);
    var alive = C.enemies.filter(function (e) { return !e.dead; });
    if (base.target === 'enemy' && (targetIdx === undefined || !C.enemies[targetIdx] || C.enemies[targetIdx].dead)) {
      if (alive.length === 1) targetIdx = C.enemies.indexOf(alive[0]); else return false;
    }
    P.energy -= EF.cardCost(inst);
    C.hand.splice(idx, 1); C.selected = -1; G.stats.cardsPlayed++;
    if (EF.sfx) EF.sfx.play();
    log('🃏 ' + base.name + (inst.up ? '+' : '') + '.');

    var targets = base.target === 'all' ? alive
                : base.target === 'enemy' ? [C.enemies[targetIdx]] : [];
    if (fx.dmg) {
      var hits = fx.hits || 1;
      for (var h = 0; h < hits; h++) targets.forEach(function (e) { if (!e.dead) damageEnemy(e, fx.dmg, fx); });
    }
    targets.forEach(function (e) {
      if (fx.vuln) e.vuln += fx.vuln;
      if (fx.weak) e.weak += fx.weak;
      if (fx.poison) { e.poison += fx.poison; floater(e.uid, '☠️+' + fx.poison, '#a6e34d'); }
    });
    if (fx.block) { var b = EF.calcBlock(fx.block, P.dex, P.frail); P.block += b; floater('player', '🛡️+' + b, '#9fd8ff'); if (EF.sfx) EF.sfx.block(); }
    if (fx.strength) P.strength += fx.strength;
    if (fx.dex) P.dex += fx.dex;
    if (fx.frail) P.frail += fx.frail;
    if (fx.energy) P.energy += fx.energy;
    if (fx.heal) { EF.heal(fx.heal); floater('player', '+' + fx.heal + ' HP', '#7be495'); if (EF.sfx) EF.sfx.heal(); }
    if (fx.selfDmg) damagePlayer(fx.selfDmg, { strength: 0, weak: 0 });
    if (fx.doubleStrength) P.strength *= 2;
    if (fx.powerHeal) P.powers.heal = (P.powers.heal || 0) + fx.powerHeal;
    if (fx.powerStrength) P.powers.strength = (P.powers.strength || 0) + fx.powerStrength;
    if (fx.powerBarricade) P.powers.barricade = true;
    if (fx.powerFreeSkills) P.powers.freeSkills = true;
    if (fx.draw) EF.drawCards(fx.draw);

    if (base.type === 'power' || fx.exhaust) C.exhaust.push(inst); else C.discard.push(inst);
    EF.checkCombatEnd();
    render();
    return true;
  };

  EF.usePotion = function (potionIdx, targetIdx) {
    var G = EF.G, C = G.combat;
    if (!C || C.over || !G.potions[potionIdx]) return false;
    var pot = EF.POTION_BY_ID[G.potions[potionIdx]];
    G.potions.splice(potionIdx, 1);
    log('🧪 Drank ' + pot.name + '.');
    if (pot.fx.dmg) {
      var alive = C.enemies.filter(function (e) { return !e.dead; });
      var t = (targetIdx !== undefined && C.enemies[targetIdx] && !C.enemies[targetIdx].dead)
        ? C.enemies[targetIdx] : alive[0];
      if (t) damageEnemy(t, pot.fx.dmg, { noStrength: true });
    }
    if (pot.fx.block) C.player.block += pot.fx.block;
    if (pot.fx.energy) C.player.energy += pot.fx.energy;
    if (pot.fx.heal) { EF.heal(pot.fx.heal); floater('player', '+' + pot.fx.heal + ' HP', '#7be495'); }
    if (pot.fx.strength) C.player.strength += pot.fx.strength;
    EF.checkCombatEnd(); render();
    return true;
  };

  EF.checkCombatEnd = function () {
    var C = EF.G.combat;
    if (C && !C.over && C.enemies.every(function (e) { return e.dead; })) {
      C.over = true;
      var heal = EF.relicFx('healAfterCombat');
      if (heal) EF.heal(heal);
      if (EF.sfx) EF.sfx.win();
      if (EF.onCombatWin) EF.onCombatWin(C.kind);
      return true;
    }
    return false;
  };

  EF.endTurn = function () {
    var G = EF.G, C = G.combat, P = C.player;
    if (!C || C.over) return;
    // end-of-turn hand effects (Burn / Doubt), then discard hand
    C.hand.forEach(function (inst) {
      var fx = EF.cardFx(inst);
      if (fx.endTurnDmg) { log('🔥 Burn sears you for ' + fx.endTurnDmg + '.'); damagePlayer(fx.endTurnDmg, {}); }
      if (fx.endTurnWeak) P.weak += fx.endTurnWeak;
    });
    C.discard = C.discard.concat(C.hand); C.hand = []; C.selected = -1;
    if (C.over) { render(); return; }
    // foes act
    C.enemies.forEach(function (e) {
      if (e.dead || C.over) return;
      if (e.poison > 0) {
        e.hp -= e.poison; floater(e.uid, '☠️-' + e.poison, '#a6e34d');
        log('☠️ Poison ticks on ' + e.def.name + ' for ' + e.poison + '.');
        e.poison = Math.max(0, e.poison - 1);
        if (e.hp <= 0) { e.dead = true; e.hp = 0; log('💀 ' + e.def.name + ' melts away!'); return; }
      }
      e.block = 0;
      var mv = e.def.moves[e.moveIdx % e.def.moves.length];
      e.moveIdx++;
      if (mv.block) e.block += mv.block;
      if (mv.strength) { e.strength += mv.strength; log('💪 ' + e.def.name + ' grows stronger.'); }
      if (mv.weak) { P.weak += mv.weak; log('🌀 ' + e.def.name + ' weakens you.'); }
      if (mv.vuln) { P.vuln += mv.vuln; log('🎯 ' + e.def.name + ' exposes you.'); }
      if (mv.frail) { P.frail += mv.frail; log('🌀 ' + e.def.name + ' frays your guard.'); }
      if (mv.addCard) { C.discard.push({ id: mv.addCard, up: false }); log('🃏 ' + e.def.name + ' shuffles a ' + EF.CARD_BY_ID[mv.addCard].name + ' into your discard!'); }
      if (mv.dmg) {
        var hits = mv.hits || 1;
        for (var h = 0; h < hits && !C.over; h++)
          damagePlayer(mv.dmg, { strength: e.strength, weak: e.weak });
      }
      if (e.weak > 0) e.weak--;
      if (e.vuln > 0) e.vuln--;
    });
    if (P.weak > 0) P.weak--;
    if (P.vuln > 0) P.vuln--;
    if (P.frail > 0) P.frail--;
    if (EF.checkCombatEnd()) { render(); return; }
    if (!C.over) EF.startTurn(false);
    render();
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = EF;
})(typeof window !== 'undefined' ? window : globalThis);
