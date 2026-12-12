/* EMBERFALL — card pool (40 cards). fx keys are interpreted by combat.js.
   Text uses {dmg} {block} {draw} … placeholders filled from fx, so upgrades stay truthful. */
(function (root) {
  'use strict';
  var EF = root.EF = root.EF || {};
  // c(id,name,cost,type,rarity,icon,target,text,fx,upFx)
  function c(id, name, cost, type, rarity, icon, target, text, fx, up) {
    return { id: id, name: name, cost: cost, type: type, rarity: rarity, icon: icon, target: target, text: text, fx: fx, up: up || null };
  }
  EF.CARDS = [
    // --- starters ---
    c('strike','Ember Strike',1,'attack','starter','🗡️','enemy','Deal <b>{dmg}</b> damage.',{dmg:6},{dmg:9}),
    c('guard','Ash Guard',1,'skill','starter','🛡️','self','Gain <b>{block}</b> Block.',{block:5},{block:8}),
    c('slam','Cinder Slam',2,'attack','starter','🔨','enemy','Deal <b>{dmg}</b> damage. Apply <b>{vuln}</b> Vulnerable.',{dmg:8,vuln:2},{dmg:11,vuln:3}),
    // --- commons ---
    c('jab','Spark Jab',0,'attack','common','✨','enemy','Deal <b>{dmg}</b> damage. Draw <b>{draw}</b> card.',{dmg:3,draw:1},{dmg:5,draw:1}),
    c('twin','Twin Fangs',1,'attack','common','🐺','enemy','Deal <b>{dmg}</b> damage twice.',{dmg:4,hits:2},{dmg:5,hits:2}),
    c('sweep','Cinder Sweep',1,'attack','common','🌪️','all','Deal <b>{dmg}</b> damage to ALL foes.',{dmg:5},{dmg:8}),
    c('brace','Brace',1,'skill','common','🧱','self','Gain <b>{block}</b> Block. Draw <b>{draw}</b> card.',{block:6,draw:1},{block:9,draw:1}),
    c('kindle','Kindle',0,'skill','common','🕯️','self','Gain <b>{energy}</b> Energy.',{energy:1,exhaust:true},{energy:2,exhaust:true}),
    c('venom','Venom Tip',1,'attack','common','🧪','enemy','Deal <b>{dmg}</b> damage. Apply <b>{poison}</b> Poison.',{dmg:4,poison:3},{dmg:6,poison:5}),
    c('trip','Tripwire',1,'skill','common','🪢','enemy','Apply <b>{weak}</b> Weak and <b>{vuln}</b> Vulnerable.',{weak:2,vuln:1},{weak:3,vuln:2}),
    c('shrug','Shrug It Off',1,'skill','common','🤷','self','Gain <b>{block}</b> Block. Draw <b>{draw}</b> card.',{block:8,draw:1},{block:11,draw:1}),
    c('pommel','Pommel Bash',1,'attack','common','🥊','enemy','Deal <b>{dmg}</b> damage. Draw <b>{draw}</b> cards.',{dmg:7,draw:1},{dmg:9,draw:2}),
    c('ward','Ember Ward',2,'skill','common','🔆','self','Gain <b>{block}</b> Block.',{block:13},{block:17}),
    c('lunge','Reckless Lunge',1,'attack','common','💥','enemy','Deal <b>{dmg}</b> damage. Lose <b>{selfDmg}</b> HP.',{dmg:12,selfDmg:2},{dmg:16,selfDmg:2}),
    c('focus','Battle Focus',1,'skill','common','🎯','self','Draw <b>{draw}</b> cards.',{draw:2},{draw:3}),
    c('needle','Needle Rain',1,'attack','common','🌧️','all','Deal <b>{dmg}</b> damage to ALL foes <b>{hits}</b> times.',{dmg:2,hits:2},{dmg:3,hits:2}),
    // --- uncommons ---
    c('uppercut','Magma Uppercut',2,'attack','uncommon','🌋','enemy','Deal <b>{dmg}</b> damage. Apply <b>{weak}</b> Weak, <b>{vuln}</b> Vulnerable.',{dmg:13,weak:1,vuln:1},{dmg:16,weak:2,vuln:2}),
    c('flurry','Flurry of Sparks',2,'attack','uncommon','🎆','enemy','Deal <b>{dmg}</b> damage <b>{hits}</b> times.',{dmg:4,hits:3},{dmg:5,hits:3}),
    c('bulwark','Bulwark',2,'skill','uncommon','🏰','self','Gain <b>{block}</b> Block. Gain <b>{dex}</b> Dexterity.',{block:10,dex:1},{block:13,dex:1}),
    c('rage','Smoldering Rage',1,'power','uncommon','😤','self','<b>Power:</b> Gain <b>{strength}</b> Strength.',{strength:2},{strength:3}),
    c('footwork','Ashen Footwork',1,'power','uncommon','👣','self','<b>Power:</b> Gain <b>{dex}</b> Dexterity.',{dex:2},{dex:3}),
    c('toxic','Toxic Cloud',2,'skill','uncommon','☁️','all','Apply <b>{poison}</b> Poison to ALL foes.',{poison:5},{poison:8}),
    c('drain','Soul Drain',2,'attack','uncommon','🩸','enemy','Deal <b>{dmg}</b> damage. Heal <b>{heal}</b> HP.',{dmg:10,heal:4},{dmg:13,heal:6}),
    c('secondwind','Second Wind',1,'skill','uncommon','🍃','self','Heal <b>{heal}</b> HP. Exhaust.',{heal:7,exhaust:true},{heal:11,exhaust:true}),
    c('adrenaline','Adrenaline',0,'skill','uncommon','⚡','self','Gain <b>{energy}</b> Energy. Draw <b>{draw}</b> cards. Exhaust.',{energy:1,draw:2,exhaust:true},{energy:2,draw:2,exhaust:true}),
    c('intimidate','Intimidate',0,'skill','uncommon','😱','all','Apply <b>{weak}</b> Weak to ALL foes. Exhaust.',{weak:2,exhaust:true},{weak:3,exhaust:true}),
    c('shockwave','Shockwave',2,'attack','uncommon','🌊','all','Deal <b>{dmg}</b> damage to ALL. Apply <b>{vuln}</b> Vulnerable to ALL.',{dmg:7,vuln:2},{dmg:10,vuln:3}),
    c('ironwall','Iron Wall',2,'skill','uncommon','⛓️','self','Gain <b>{block}</b> Block. Draw <b>{draw}</b> card.',{block:15,draw:1},{block:19,draw:1}),
    c('executioner','Executioner',2,'attack','uncommon','🪓','enemy','Deal <b>{dmg}</b> damage. Double damage if the foe is below half HP.',{dmg:12,execute:true},{dmg:16,execute:true}),
    c('glasscannon','Glass Cannon',1,'attack','uncommon','🔮','enemy','Deal <b>{dmg}</b> damage. Gain <b>{frail}</b> Frail.',{dmg:15,frail:2},{dmg:20,frail:2}),
    c('meditate','Meditate',1,'skill','uncommon','🧘','self','Draw <b>{draw}</b> cards. Gain <b>{energy}</b> Energy.',{draw:2,energy:1},{draw:3,energy:1}),
    // --- rares ---
    c('inferno','INFERNO',3,'attack','rare','🔥','all','Deal <b>{dmg}</b> damage to ALL foes. Exhaust.',{dmg:21,exhaust:true},{dmg:28,exhaust:true}),
    c('phoenix','Phoenix Heart',2,'power','rare','🦅','self','<b>Power:</b> Heal <b>{heal}</b> HP at the start of each turn.',{powerHeal:3},{powerHeal:5}),
    c('demonform','Ember Ascendant',3,'power','rare','👹','self','<b>Power:</b> Gain <b>{strength}</b> Strength at the start of each turn.',{powerStrength:2},{powerStrength:3}),
    c('barricade','Eternal Bulwark',3,'power','rare','♾️','self','<b>Power:</b> Your Block no longer expires.',{powerBarricade:true},null),
    c('bladestorm','Bladestorm',2,'attack','rare','🌀','all','Deal <b>{dmg}</b> damage to ALL foes <b>{hits}</b> times.',{dmg:6,hits:2},{dmg:8,hits:2}),
    c('limitbreak','Limit Break',1,'skill','rare','💪','self','Double your Strength. Exhaust.',{doubleStrength:true,exhaust:true},{doubleStrength:true}),
    c('offering','Blood Offering',0,'skill','rare','🩸','self','Lose <b>{selfDmg}</b> HP. Gain <b>{energy}</b> Energy. Draw <b>{draw}</b> cards. Exhaust.',{selfDmg:6,energy:2,draw:3,exhaust:true},{selfDmg:6,energy:2,draw:5,exhaust:true}),
    c('corruption','Ashen Pact',2,'power','rare','📜','self','<b>Power:</b> Skills cost 0. Gain <b>{strength}</b> Strength.',{powerFreeSkills:true,strength:1},{powerFreeSkills:true,strength:2}),
    // --- curse / status (added by foes & events, never offered as rewards) ---
    c('burn','Burn',0,'curse','curse','🔥','self','<b>Unplayable.</b> At end of turn, take <b>2</b> damage.',{unplayable:true,endTurnDmg:2},null),
    c('wound','Wound',0,'curse','curse','🩹','self','<b>Unplayable.</b>',{unplayable:true},null),
    c('doubt','Doubt',0,'curse','curse','❔','self','<b>Unplayable.</b> Gain <b>1</b> Weak at end of turn.',{unplayable:true,endTurnWeak:1},null)
  ];
  EF.CARD_BY_ID = {};
  EF.CARDS.forEach(function (card) { EF.CARD_BY_ID[card.id] = card; });
  EF.REWARD_POOL = EF.CARDS.filter(function (card) {
    return card.rarity === 'common' || card.rarity === 'uncommon' || card.rarity === 'rare';
  });
  // Effective fx/cost for an instance {id, up}
  EF.cardFx = function (inst) {
    var base = EF.CARD_BY_ID[inst.id];
    if (!inst.up || !base.up) return base.fx;
    var merged = {}; for (var k in base.fx) merged[k] = base.fx[k];
    for (var k2 in base.up) merged[k2] = base.up[k2];
    return merged;
  };
  EF.cardText = function (inst) {
    var base = EF.CARD_BY_ID[inst.id], fx = EF.cardFx(inst);
    return base.text.replace(/\{(\w+)\}/g, function (m, key) {
      if (key === 'heal' && fx.powerHeal) return fx.powerHeal;
      if (key === 'strength' && fx.powerStrength) return fx.powerStrength;
      return fx[key] !== undefined ? fx[key] : m;
    });
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = EF;
})(typeof window !== 'undefined' ? window : globalThis);
