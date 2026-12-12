/* EMBERFALL — node flow: battles, rewards, shop, rest, events, act transitions. */
(function (root) {
  'use strict';
  var EF = root.EF = root.EF || {};

  EF.enterNode = function (node) {
    var G = EF.G;
    G.visited[node.id] = true; G.lastNodeId = node.id; G.floor++;
    if (EF.sfx) EF.sfx.click();
    if (node.type === 'fight' || node.type === 'elite' || node.type === 'boss') {
      EF.ui.showScreen('combat');
      EF.startCombat(node.type);
    } else if (node.type === 'shop') EF.openShop();
    else if (node.type === 'rest') EF.openRest();
    else if (node.type === 'event') EF.openEvent();
  };

  EF.advance = function () {
    var G = EF.G;
    G.currentRow++;
    if (G.currentRow >= G.map.length) { // boss beaten
      if (G.act === 1) {
        G.act = 2; G.currentRow = 0; G.lastNodeId = null; G.map = EF.genMap(2);
        EF.heal(Math.floor(G.maxHp * 0.5));
        EF.ui.toast('🌋 Act II — The Sovereign\'s Court. You recover some strength.');
        EF.ui.showMap();
      } else EF.ui.showEnd(true);
      return;
    }
    EF.ui.showMap();
  };

  EF.onCombatWin = function (kind) {
    var G = EF.G, rng = G.rng;
    var base = kind === 'boss' ? rng.int(90, 120) : kind === 'elite' ? rng.int(45, 65) : rng.int(18, 32);
    var gold = Math.round(base * (1 + EF.relicFx('goldBonus')));
    EF.gainGold(gold);
    if (EF.sfx) EF.sfx.gold();
    var reward = { gold: gold, cards: EF.randomCardReward(3), relic: null, potion: null };
    if (kind === 'elite' || kind === 'boss') reward.relic = EF.randomRelic();
    if (rng.chance(kind === 'fight' ? 0.35 : 0.6) && G.potions.length < G.potionSlots)
      reward.potion = rng.pick(EF.POTIONS);
    setTimeout(function () { EF.ui.showReward(kind, reward); }, 650);
  };

  EF.onDefeat = function () {
    if (EF.sfx) EF.sfx.lose();
    setTimeout(function () { EF.ui.showEnd(false); }, 800);
  };

  EF.takeRewardCard = function (card) {
    if (card) EF.G.deck.push({ id: card.id, up: false });
  };

  /* ---------- shop ---------- */
  EF.openShop = function () {
    var G = EF.G, rng = G.rng, discount = 1 - EF.relicFx('shopDiscount');
    function price(base) { return Math.max(1, Math.round(base * discount)); }
    var shop = {
      cards: EF.randomCardReward(4).map(function (c) {
        return { card: c, price: price(c.rarity === 'rare' ? 150 : c.rarity === 'uncommon' ? 95 : 55), sold: false };
      }),
      relic: (function () { var r = EF.randomRelic(); return r ? { relic: r, price: price(160), sold: false } : null; })(),
      potion: { potion: rng.pick(EF.POTIONS), price: price(50), sold: false },
      removePrice: price(75), removeUsed: false
    };
    EF.G.shop = shop;
    EF.ui.showShop(shop);
  };
  EF.shopBuyCard = function (i) {
    var G = EF.G, item = G.shop.cards[i];
    if (!item || item.sold || G.gold < item.price) return false;
    G.gold -= item.price; item.sold = true;
    G.deck.push({ id: item.card.id, up: false });
    if (EF.sfx) EF.sfx.gold();
    return true;
  };
  EF.shopBuyRelic = function () {
    var G = EF.G, item = G.shop.relic;
    if (!item || item.sold || G.gold < item.price) return false;
    G.gold -= item.price; item.sold = true; EF.gainRelic(item.relic);
    if (EF.sfx) EF.sfx.gold();
    return true;
  };
  EF.shopBuyPotion = function () {
    var G = EF.G, item = G.shop.potion;
    if (!item || item.sold || G.gold < item.price || G.potions.length >= G.potionSlots) return false;
    G.gold -= item.price; item.sold = true; G.potions.push(item.potion.id);
    if (EF.sfx) EF.sfx.gold();
    return true;
  };

  /* ---------- rest ---------- */
  EF.openRest = function () { EF.ui.showRest(); };
  EF.restHeal = function () {
    var n = Math.floor(EF.G.maxHp * 0.3);
    EF.heal(n);
    if (EF.sfx) EF.sfx.heal();
    return n;
  };

  /* ---------- events ---------- */
  EF.openEvent = function () {
    var ev = EF.G.rng.pick(EF.EVENTS);
    EF.ui.showEvent(ev);
  };
  // Returns a result message; may ask UI for card removal via callback.
  EF.applyEventChoice = function (ev, choice, done) {
    var G = EF.G, fx = choice.fx, msgs = [];
    if (choice.needGold && G.gold < choice.needGold) { done('Not enough gold.'); return; }
    if (fx.gamble) {
      if (G.rng.chance(0.5)) { EF.gainGold(120); msgs.push('🎲 The dice blaze gold — +120 gold!'); }
      else { G.hp -= 12; msgs.push('🎲 Ash. You lose 12 HP.'); }
    }
    if (fx.gold) { if (fx.gold > 0) EF.gainGold(fx.gold); else G.gold += fx.gold; msgs.push((fx.gold > 0 ? '+' : '') + fx.gold + ' gold.'); }
    if (fx.heal) { EF.heal(fx.heal); msgs.push('Healed ' + fx.heal + ' HP.'); }
    if (fx.hp) { G.hp += fx.hp; msgs.push(fx.hp + ' HP.'); }
    if (fx.maxHp) { G.maxHp += fx.maxHp; G.hp += fx.maxHp; msgs.push('+' + fx.maxHp + ' Max HP.'); }
    if (fx.relic) { var r = EF.gainRelic(EF.randomRelic()); if (r) msgs.push('Gained relic: ' + r.icon + ' ' + r.name + '!'); }
    if (fx.potion && G.potions.length < G.potionSlots) { var p = G.rng.pick(EF.POTIONS); G.potions.push(p.id); msgs.push('Gained ' + p.icon + ' ' + p.name + '.'); }
    if (fx.cardRandom) { var c = EF.randomCardReward(1)[0]; G.deck.push({ id: c.id, up: false }); msgs.push('Added ' + c.name + ' to your deck.'); }
    if (fx.cardRare) { var rc = EF.randomCardReward(1, true)[0]; G.deck.push({ id: rc.id, up: false }); msgs.push('Added rare ' + rc.name + ' to your deck!'); }
    if (fx.curse) { G.deck.push({ id: fx.curse, up: false }); msgs.push('A ' + EF.CARD_BY_ID[fx.curse].name + ' curse joins your deck…'); }
    if (fx.upgradeRandom) {
      var n = typeof fx.upgradeRandom === 'number' ? fx.upgradeRandom : 1;
      var cand = G.deck.filter(function (c) { return !c.up && EF.CARD_BY_ID[c.id].up; });
      var picked = G.rng.sample(cand, Math.min(n, cand.length));
      picked.forEach(function (c) { c.up = true; msgs.push('Upgraded ' + EF.CARD_BY_ID[c.id].name + '.'); });
      if (!picked.length) msgs.push('Nothing left to upgrade.');
    }
    if (G.hp <= 0) { G.hp = 0; EF.onDefeat(); return; }
    if (fx.removeCard) {
      EF.ui.pickCardToRemove(function (removed) {
        if (removed) msgs.push('Removed ' + removed + ' from your deck.');
        done(msgs.join(' '));
      });
      return;
    }
    done(msgs.join(' ') || 'Nothing happens.');
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = EF;
})(typeof window !== 'undefined' ? window : globalThis);
