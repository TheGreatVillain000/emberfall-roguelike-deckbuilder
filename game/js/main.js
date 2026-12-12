/* EMBERFALL — boot, input wiring, keyboard controls, screenshot demo states (?shot=…). */
(function () {
  'use strict';
  var EF = window.EF, ui = EF.ui, $ = ui.$;

  // ambient rising embers
  (function embers() {
    var host = $('bg-embers');
    for (var i = 0; i < 26; i++) {
      var s = document.createElement('i');
      var size = 3 + Math.random() * 6;
      s.style.width = s.style.height = size + 'px';
      s.style.left = Math.random() * 100 + 'vw';
      s.style.animationDuration = (7 + Math.random() * 9) + 's';
      s.style.animationDelay = (-Math.random() * 12) + 's';
      host.appendChild(s);
    }
  })();

  function startRun(seed) {
    EF.newRun(seed);
    ui.showMap();
    ui.toast('🗺️ Act I — choose your first room, Ember Knight.');
  }

  $('btn-start').addEventListener('click', function () { startRun($('seed-input').value); });
  $('seed-input').addEventListener('keydown', function (e) { if (e.key === 'Enter') startRun(this.value); });
  $('btn-howto').addEventListener('click', ui.showHelp);
  $('btn-help').addEventListener('click', ui.showHelp);
  $('btn-mute').addEventListener('click', function () {
    EF.muted = !EF.muted;
    this.textContent = EF.muted ? '🔇' : '🔊';
  });
  $('btn-abandon').addEventListener('click', function () {
    if (confirm('Abandon this run and return to the menu?')) ui.showScreen('menu');
  });
  $('btn-again').addEventListener('click', function () { startRun(''); });
  $('btn-menu').addEventListener('click', function () { ui.showScreen('menu'); });
  $('btn-endturn').addEventListener('click', function () { EF.endTurn(); });
  $('tb-deck').addEventListener('click', function () { if (EF.G) ui.showDeckList('Your Deck', EF.G.deck); });
  $('modal-close').addEventListener('click', ui.closeModal);
  $('modal-backdrop').addEventListener('click', function (e) { if (e.target === this) ui.closeModal(); });
  $('pile-draw').addEventListener('click', function () { if (EF.G.combat) ui.showDeckList('Draw Pile', EF.G.combat.draw); });
  $('pile-discard').addEventListener('click', function () { if (EF.G.combat) ui.showDeckList('Discard Pile', EF.G.combat.discard); });
  $('pile-exhaust').addEventListener('click', function () { if (EF.G.combat) ui.showDeckList('Exhaust Pile', EF.G.combat.exhaust); });
  window.addEventListener('resize', function () { if (EF.G && EF.G.screen === 'map') ui.drawMapLines(); });

  document.addEventListener('keydown', function (e) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    var k = e.key.toLowerCase();
    if (k === 'escape') {
      if (!$('modal-backdrop').classList.contains('hidden')) ui.closeModal();
      else if (EF.G && EF.G.combat && EF.G.combat.selected >= 0) { EF.G.combat.selected = -1; ui.renderCombat(); }
      return;
    }
    if (k === 'h') { ui.showHelp(); return; }
    if (!EF.G) return;
    if (k === 'd') { ui.showDeckList('Your Deck', EF.G.deck); return; }
    if (EF.G.screen !== 'combat' || !EF.G.combat) return;
    if (k === 'e') { EF.endTurn(); return; }
    var n = parseInt(k, 10);
    if (n >= 1 && n <= 9 && EF.G.combat.hand[n - 1]) ui.clickHandCard(n - 1);
  });

  /* ---- screenshot / demo states: ?shot=battle|map|shop|reward|boss|event ---- */
  function enrichRun() {
    var G = EF.G;
    G.hp = 54; G.maxHp = 78; G.gold = 187; G.floor = 6;
    ['twin', 'venom', 'shockwave', 'rage', 'adrenaline', 'ironwall', 'flurry', 'drain']
      .forEach(function (id, i) { G.deck.push({ id: id, up: i % 3 === 0 }); });
    ['emberheart', 'lantern', 'aegis', 'warhorn'].forEach(function (id) { EF.gainRelic(EF.RELIC_BY_ID[id]); });
    G.potions = ['fire', 'block', 'energy'];
  }
  function shotState(kind) {
    EF.newRun('EMBERFALL');
    enrichRun();
    var G = EF.G;
    if (kind === 'map') {
      // mark a believable path through the first three rows
      var node = G.map[0][0];
      for (var r = 0; r < 3; r++) {
        G.visited[node.id] = true;
        G.lastNodeId = node.id;
        var nextId = node.next[0];
        node = EF.nodeById(nextId);
      }
      G.currentRow = 3;
      ui.showMap();
    } else if (kind === 'shop') { ui.showScreen('choice'); EF.openShop(); }
    else if (kind === 'event') { ui.showEvent(EF.EVENTS[0]); }
    else if (kind === 'reward') {
      ui.showReward('elite', { gold: 58, cards: EF.randomCardReward(3), relic: EF.randomRelic(), potion: EF.POTIONS[0] });
    } else { // battle / boss
      ui.showScreen('combat');
      if (kind === 'boss') { G.act = 2; EF.startCombat('boss'); }
      else {
        var saved = EF.ENCOUNTERS[1];
        EF.ENCOUNTERS[1] = [['knight', 'witch']];
        EF.startCombat('fight');
        EF.ENCOUNTERS[1] = saved;
      }
      var C = G.combat;
      C.hand = [
        { id: 'shockwave', up: true }, { id: 'twin', up: false }, { id: 'ironwall', up: false },
        { id: 'venom', up: true }, { id: 'adrenaline', up: false }
      ];
      C.player.block = 9; C.player.strength = 2;
      if (C.enemies[0]) { C.enemies[0].poison = 4; C.enemies[0].vuln = 2; }
      if (C.enemies[1]) { C.enemies[1].hp = Math.floor(C.enemies[1].maxHp * 0.62); }
      ui.log(kind === 'boss' ? '👑 The Ember Sovereign unfurls burning wings…'
                              : '⚔️ Turn 3 — the Knight winds up a heavy blow. Block, poison, or burst?');
      ui.renderCombat(); ui.renderTopbar();
    }
  }
  var shot = new URLSearchParams(window.location.search).get('shot');
  if (shot) { document.body.classList.add('shot-mode'); shotState(shot); }
  else ui.showScreen('menu');
})();
