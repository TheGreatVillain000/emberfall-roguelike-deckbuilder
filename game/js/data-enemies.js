/* EMBERFALL — foes. Each foe cycles a readable intent pattern so planning matters.
   Intent fields (all optional): dmg, hits, block, strength, weak, vuln, frail, heal, addCard. */
(function (root) {
  'use strict';
  var EF = root.EF = root.EF || {};
  function e(id, name, icon, hp, moves, opts) {
    opts = opts || {};
    return { id: id, name: name, icon: icon, hp: hp, moves: moves, elite: !!opts.elite, boss: !!opts.boss };
  }
  EF.ENEMIES = [
    e('imp','Cinder Imp','👺',[28,34],[{dmg:6},{dmg:5,hits:2},{weak:1,dmg:3}]),
    e('slime','Ash Slime','🟢',[34,42],[{dmg:7},{block:8},{dmg:9}]),
    e('cultist','Ember Cultist','🧙',[36,44],[{strength:2},{dmg:7},{dmg:10}]),
    e('bat','Soot Bat','🦇',[24,30],[{dmg:4,hits:2},{dmg:8},{vuln:1,dmg:4}]),
    e('golem','Basalt Golem','🗿',[52,62],[{block:12},{dmg:12},{dmg:8,block:6}]),
    e('witch','Hex Witch','🧹',[40,48],[{frail:2},{dmg:9},{weak:2},{dmg:12}]),
    e('hound','Hellhound','🐺',[38,46],[{dmg:6,hits:2},{dmg:11},{strength:1,dmg:7}]),
    e('knight','Fallen Knight','♞',[56,66],[{dmg:11},{block:14,strength:1},{dmg:7,hits:2}]),
    e('spitter','Venom Spitter','🐸',[42,50],[{addCard:'wound',dmg:5},{dmg:10},{vuln:2}]),
    e('wraith','Smoke Wraith','👻',[44,54],[{dmg:9},{weak:2,dmg:5},{dmg:6,hits:2}]),
    e('brute','Magma Brute','🦍',[62,72],[{dmg:12},{strength:2},{dmg:9,hits:2}],{elite:true}),
    e('sentinel','Obsidian Sentinel','🗽',[70,82],[{block:14},{dmg:12},{vuln:2,dmg:8},{dmg:15}],{elite:true}),
    e('pyromancer','Pyromancer Adept','🔥',[56,66],[{addCard:'burn',dmg:6},{dmg:8,hits:2},{strength:2,dmg:8}],{elite:true}),
    e('boss1','PYRE WARDEN','👑',[104,104],[{dmg:12},{block:16,strength:1},{dmg:7,hits:3},{vuln:2,dmg:9},{dmg:16}],{boss:true}),
    e('boss2','THE EMBER SOVEREIGN','🐉',[162,162],[{dmg:14},{addCard:'burn',dmg:8},{strength:2,block:14},{dmg:9,hits:3},{weak:2,dmg:11},{dmg:20}],{boss:true})
  ];
  EF.ENEMY_BY_ID = {};
  EF.ENEMIES.forEach(function (en) { EF.ENEMY_BY_ID[en.id] = en; });
  // Encounter groups per act (ids). Elites and bosses are separate.
  EF.ENCOUNTERS = {
    1: [['imp'],['slime'],['imp','bat'],['cultist'],['bat','bat'],['slime','imp'],['golem'],['hound']],
    2: [['knight'],['witch','bat'],['hound','hound'],['spitter'],['wraith'],['golem','imp'],['knight','witch'],['wraith','hound']]
  };
  EF.ELITES = { 1: ['brute','pyromancer'], 2: ['sentinel','brute','pyromancer'] };
  EF.BOSSES = { 1: 'boss1', 2: 'boss2' };
  EF.intentLabel = function (mv) {
    if (mv.dmg) return { icon: '⚔️', text: mv.hits > 1 ? mv.dmg + '×' + mv.hits : String(mv.dmg), kind: 'Attack' };
    if (mv.block && mv.strength) return { icon: '🛡️💪', text: mv.block + '', kind: 'Defend+Buff' };
    if (mv.block) return { icon: '🛡️', text: String(mv.block), kind: 'Defend' };
    if (mv.strength) return { icon: '💪', text: '+' + mv.strength, kind: 'Buff' };
    if (mv.addCard) return { icon: '🃏', text: 'Curse', kind: 'Hex' };
    return { icon: '🌀', text: 'Hex', kind: 'Debuff' };
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = EF;
})(typeof window !== 'undefined' ? window : globalThis);
