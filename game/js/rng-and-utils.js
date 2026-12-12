/* EMBERFALL — seeded RNG + small pure helpers (also loaded by the Node tests). */
(function (root) {
  'use strict';
  var EF = root.EF = root.EF || {};

  // Deterministic string seed -> uint32 (xfnv1a-ish).
  EF.hashSeed = function (str) {
    var h = 2166136261 >>> 0;
    str = String(str);
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  };

  // mulberry32 PRNG: tiny, fast, good enough for a card game.
  EF.makeRng = function (seed) {
    var a = (typeof seed === 'number' ? seed : EF.hashSeed(seed)) >>> 0;
    var rng = function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    rng.int = function (min, max) { return min + Math.floor(rng() * (max - min + 1)); };
    rng.pick = function (arr) { return arr[Math.floor(rng() * arr.length)]; };
    rng.chance = function (p) { return rng() < p; };
    rng.shuffle = function (arr) {
      var a2 = arr.slice();
      for (var i = a2.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)); var t = a2[i]; a2[i] = a2[j]; a2[j] = t; }
      return a2;
    };
    rng.sample = function (arr, n) { return rng.shuffle(arr).slice(0, n); };
    return rng;
  };

  EF.clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };

  // Core damage math, shared by combat + simulation tests.
  // attacker: {strength, weak}  defender: {vulnerable, block}
  EF.calcDamage = function (base, attacker, defender) {
    var dmg = base + ((attacker && attacker.strength) || 0);
    if (attacker && attacker.weak > 0) dmg = Math.floor(dmg * 0.75);
    if (defender && defender.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
    dmg = Math.max(0, dmg);
    var blocked = Math.min(dmg, (defender && defender.block) || 0);
    return { total: dmg, blocked: blocked, hpLoss: dmg - blocked };
  };
  EF.calcBlock = function (base, dexterity, frail) {
    var b = base + (dexterity || 0);
    if (frail > 0) b = Math.floor(b * 0.75);
    return Math.max(0, b);
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = EF;
})(typeof window !== 'undefined' ? window : globalThis);
