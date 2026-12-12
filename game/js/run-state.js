/* EMBERFALL — run state, map generation, relic/potion bookkeeping. */
(function (root) {
  'use strict';
  var EF = root.EF = root.EF || {};
  EF.G = null; // active run

  EF.newRun = function (seedStr) {
    var seed = seedStr && String(seedStr).trim() ? String(seedStr).trim()
      : Math.random().toString(36).slice(2, 8).toUpperCase();
    var rng = EF.makeRng(seed);
    var deck = [];
    ['strike','strike','strike','strike','strike','guard','guard','guard','guard','slam']
      .forEach(function (id) { deck.push({ id: id, up: false }); });
    EF.G = {
      seed: seed, rng: rng, act: 1, floor: 0,
      hp: 80, maxHp: 80, gold: 99, deck: deck,
      relics: [], potions: ['fire'], potionSlots: 3,
      map: null, currentRow: 0, lastNodeId: null, visited: {},
      combat: null, screen: 'menu', reviveUsed: false,
      stats: { battles: 0, elites: 0, bosses: 0, cardsPlayed: 0, damageDealt: 0, damageTaken: 0, goldEarned: 0, turns: 0 }
    };
    EF.G.map = EF.genMap(1);
    return EF.G;
  };

  EF.genMap = function (act) {
    var rng = EF.G.rng, rows = [], ROWS = 8;
    for (var r = 0; r < ROWS; r++) {
      var n = r === 0 ? 2 : 3, row = [];
      for (var i = 0; i < n; i++) {
        var type;
        if (r === 0) type = 'fight';
        else if (r === ROWS - 1) type = i === 1 ? 'rest' : (rng.chance(.5) ? 'shop' : 'fight');
        else {
          var roll = rng();
          type = roll < .42 ? 'fight' : roll < .56 ? 'event' : roll < .68 ? 'elite'
               : roll < .80 ? 'rest' : roll < .90 ? 'shop' : 'fight';
          if (r < 2 && type === 'elite') type = 'fight';
        }
        row.push({ id: 'a' + act + 'r' + r + 'n' + i, row: r, col: i, cols: n, type: type, next: [] });
      }
      rows.push(row);
    }
    rows.push([{ id: 'a' + act + 'boss', row: ROWS, col: 0, cols: 1, type: 'boss', next: [] }]);
    // connections: each node -> nearest 1-2 nodes in next row; ensure every next node reachable
    for (var r2 = 0; r2 < rows.length - 1; r2++) {
      var cur = rows[r2], nxt = rows[r2 + 1];
      cur.forEach(function (node) {
        var x = (node.col + 1) / (node.cols + 1);
        var sorted = nxt.slice().sort(function (a, b) {
          return Math.abs((a.col + 1) / (a.cols + 1) - x) - Math.abs((b.col + 1) / (b.cols + 1) - x);
        });
        node.next = [sorted[0].id];
        if (sorted[1] && rng.chance(.55)) node.next.push(sorted[1].id);
      });
      nxt.forEach(function (node) {
        var reachable = cur.some(function (c) { return c.next.indexOf(node.id) >= 0; });
        if (!reachable) {
          var x = (node.col + 1) / (node.cols + 1);
          var best = cur.slice().sort(function (a, b) {
            return Math.abs((a.col + 1) / (a.cols + 1) - x) - Math.abs((b.col + 1) / (b.cols + 1) - x);
          })[0];
          best.next.push(node.id);
        }
      });
    }
    return rows;
  };

  EF.nodeById = function (id) {
    var found = null;
    EF.G.map.forEach(function (row) { row.forEach(function (n) { if (n.id === id) found = n; }); });
    return found;
  };
  EF.nodeAvailable = function (node) {
    var G = EF.G;
    if (node.row !== G.currentRow) return false;
    if (!G.lastNodeId) return true;
    var last = EF.nodeById(G.lastNodeId);
    return last && last.next.indexOf(node.id) >= 0;
  };

  EF.relicFx = function (key) {
    var total = 0;
    EF.G.relics.forEach(function (id) { var fx = EF.RELIC_BY_ID[id].fx; if (typeof fx[key] === 'number') total += fx[key]; });
    return total;
  };
  EF.hasRelic = function (id) { return EF.G.relics.indexOf(id) >= 0; };
  EF.randomRelic = function () {
    var pool = EF.RELICS.filter(function (r) { return !EF.hasRelic(r.id); });
    return pool.length ? EF.G.rng.pick(pool) : null;
  };
  EF.gainRelic = function (relic) {
    var G = EF.G;
    if (!relic || EF.hasRelic(relic.id)) return null;
    G.relics.push(relic.id);
    if (relic.fx.maxHp) { G.maxHp += relic.fx.maxHp; G.hp += relic.fx.maxHp; }
    if (relic.fx.upgradeOnPickup) {
      var cand = G.deck.filter(function (c) { return !c.up && EF.CARD_BY_ID[c.id].up; });
      EF.G.rng.sample(cand, Math.min(relic.fx.upgradeOnPickup, cand.length))
        .forEach(function (c) { c.up = true; });
    }
    return relic;
  };
  EF.gainGold = function (n) {
    EF.G.gold += n;
    if (n > 0) EF.G.stats.goldEarned += n;
  };
  EF.heal = function (n) { EF.G.hp = Math.min(EF.G.maxHp, EF.G.hp + n); };
  EF.randomCardReward = function (count, rareOnly) {
    var rng = EF.G.rng, out = [], guard = 0;
    while (out.length < count && guard++ < 200) {
      var roll = rng();
      var rarity = rareOnly ? 'rare' : roll < .58 ? 'common' : roll < .88 ? 'uncommon' : 'rare';
      var pool = EF.REWARD_POOL.filter(function (c) { return c.rarity === rarity; });
      var card = rng.pick(pool);
      if (!out.some(function (c) { return c.id === card.id; })) out.push(card);
    }
    return out;
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = EF;
})(typeof window !== 'undefined' ? window : globalThis);
