/* EMBERFALL — relics (14), potions, and story events. */
(function (root) {
  'use strict';
  var EF = root.EF = root.EF || {};
  function r(id, name, icon, desc, fx) { return { id: id, name: name, icon: icon, desc: desc, fx: fx }; }
  EF.RELICS = [
    r('emberheart','Ember Heart','❤️‍🔥','Heal 6 HP after every battle.',{healAfterCombat:6}),
    r('warhorn','War Horn','📯','Start each battle with 1 Strength.',{strength:1}),
    r('swiftboots','Swift Boots','🥾','Start each battle with 1 Dexterity.',{dex:1}),
    r('phoenixfeather','Phoenix Feather','🪶','The first time you would die, revive at 30% HP instead.',{revive:true}),
    r('goldtooth','Golden Tooth','🦷','Gain 35% more gold from battles.',{goldBonus:0.35}),
    r('lantern','Ash Lantern','🏮','Draw 1 extra card on the first turn of each battle.',{firstTurnDraw:1}),
    r('battery','Storm Battery','🔋','Gain 1 extra Energy every turn.',{startEnergy:1}),
    r('aegis','Aegis Shard','🔷','Start each battle with 10 Block.',{startBlock:10}),
    r('bloodvial','Blood Vial','🩸','Heal 2 HP at the start of each turn.',{healPerTurn:2}),
    r('whetstone','Whetstone','🪨','Upgrade 2 random cards when picked up.',{upgradeOnPickup:2}),
    r('merchantseal','Merchant Seal','🪙','Shop prices are 25% cheaper.',{shopDiscount:0.25}),
    r('ironheart','Iron Heart','🫀','+18 Max HP and heal 18 when picked up.',{maxHp:18}),
    r('venomsac','Venom Sac','☠️','Start each battle: apply 4 Poison to ALL foes.',{startPoisonAll:4}),
    r('hourglass','Ember Hourglass','⏳','Every 3rd turn, draw 2 extra cards.',{drawEvery3:2})
  ];
  EF.RELIC_BY_ID = {};
  EF.RELICS.forEach(function (x) { EF.RELIC_BY_ID[x.id] = x; });

  EF.POTIONS = [
    { id:'fire', name:'Fire Potion', icon:'🧨', desc:'Deal 20 damage to a foe (or the first foe).', fx:{dmg:20} },
    { id:'block', name:'Stone Potion', icon:'🪨', desc:'Gain 14 Block.', fx:{block:14} },
    { id:'energy', name:'Spark Potion', icon:'⚡', desc:'Gain 2 Energy.', fx:{energy:2} },
    { id:'heal', name:'Ember Tonic', icon:'🍶', desc:'Heal 16 HP.', fx:{heal:16} },
    { id:'strength', name:'Rage Potion', icon:'😡', desc:'Gain 3 Strength for this battle.', fx:{strength:3} }
  ];
  EF.POTION_BY_ID = {};
  EF.POTIONS.forEach(function (x) { EF.POTION_BY_ID[x.id] = x; });

  EF.EVENTS = [
    { id:'shrine', icon:'⛩️', title:'Shrine of Cinders',
      text:'A shrine smoulders in a hollow of black glass. Offerings of gold have melted into bright rivers. The flame seems to be waiting.',
      choices:[
        { label:'🙏 Pray — heal 14 HP', fx:{heal:14} },
        { label:'💰 Melt your purse — lose 40 gold, gain a relic', fx:{gold:-40, relic:true}, needGold:40 },
        { label:'🔥 Feed it a memory — remove a card from your deck', fx:{removeCard:true} }
      ]},
    { id:'merchantghost', icon:'👻', title:'The Ghost Merchant',
      text:'A translucent merchant polishes wares that no longer exist. "One bargain, traveller. I insist."',
      choices:[
        { label:'🃏 Buy a mystery card — 45 gold', fx:{gold:-45, cardRandom:true}, needGold:45 },
        { label:'🧪 Take a free potion (he insists)', fx:{potion:true} },
        { label:'🚶 Walk away', fx:{} }
      ]},
    { id:'forge', icon:'⚒️', title:'Abandoned Forge',
      text:'The forge is still warm. Tools hang in perfect order, as if the smith stepped out a century ago.',
      choices:[
        { label:'⬆️ Reforge a card — upgrade a random card', fx:{upgradeRandom:true} },
        { label:'💪 Train — gain 6 Max HP', fx:{maxHp:6} },
        { label:'🔥 Stare into the coals — gain a curse, gain 90 gold', fx:{curse:'doubt', gold:90} }
      ]},
    { id:'wounded', icon:'🦊', title:'Wounded Ember Fox',
      text:'A fox made of living coals limps toward you, one paw raised. Its eyes are small, bright, and hopeful.',
      choices:[
        { label:'🩹 Tend its paw — lose 6 HP, gain a relic', fx:{hp:-6, relic:true} },
        { label:'🍞 Share your rations — heal 10 HP', fx:{heal:10} },
        { label:'🏃 Leave it', fx:{} }
      ]},
    { id:'gamble', icon:'🎲', title:'Dice of the Deep',
      text:'Two dice carved from obsidian sit on a scorched table. A note reads: "Double or ash."',
      choices:[
        { label:'🎲 Roll — 50% gain 120 gold, 50% lose 12 HP', fx:{gamble:true} },
        { label:'🪙 Take the 30 gold under the table', fx:{gold:30} }
      ]},
    { id:'library', icon:'📚', title:'Burning Library',
      text:'Books burn without being consumed, whispering their contents as they curl. You can save one lesson.',
      choices:[
        { label:'📖 Learn — add a rare card to your deck', fx:{cardRare:true} },
        { label:'🧠 Study — upgrade 2 random cards', fx:{upgradeRandom:2} },
        { label:'💨 Breathe the smoke — heal 18 HP', fx:{heal:18} }
      ]}
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = EF;
})(typeof window !== 'undefined' ? window : globalThis);
