/* EMBERFALL — all DOM rendering: top bar, map, battle, cards, choice screens, modals. */
(function (root) {
  'use strict';
  var EF = root.EF = root.EF || {};
  var ui = EF.ui = EF.ui || {};
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  ui.$ = $;

  ui.showScreen = function (name) {
    ['menu', 'map', 'combat', 'choice', 'end'].forEach(function (s) {
      $('screen-' + s).classList.toggle('hidden', s !== name);
    });
    $('topbar').classList.toggle('hidden', name === 'menu' || name === 'end');
    if (EF.G) EF.G.screen = name;
    ui.renderTopbar();
    window.scrollTo(0, 0);
  };

  ui.renderTopbar = function () {
    var G = EF.G; if (!G) return;
    $('tb-act').textContent = 'Act ' + G.act + (G.act === 1 ? ' · Ashen Stair' : ' · Sovereign\'s Court') + ' · Floor ' + G.floor;
    $('tb-seed').textContent = 'Seed ' + G.seed;
    $('tb-hp').innerHTML = '❤️ ' + G.hp + '/' + G.maxHp;
    $('tb-gold').innerHTML = '🪙 ' + G.gold;
    $('tb-deck').innerHTML = '🃏 Deck ' + G.deck.length;
    $('tb-relics').innerHTML = G.relics.map(function (id) {
      var r = EF.RELIC_BY_ID[id];
      return '<span title="' + esc(r.name + ' — ' + r.desc) + '">' + r.icon + '</span>';
    }).join('');
    var potHtml = '';
    for (var i = 0; i < G.potionSlots; i++) {
      if (G.potions[i]) {
        var p = EF.POTION_BY_ID[G.potions[i]];
        potHtml += '<span data-potion="' + i + '" title="' + esc(p.name + ' — ' + p.desc + ' (click in battle to drink)') + '">' + p.icon + '</span>';
      } else potHtml += '<span class="empty" title="Empty potion slot">·</span>';
    }
    $('tb-potions').innerHTML = potHtml;
    Array.prototype.forEach.call($('tb-potions').querySelectorAll('[data-potion]'), function (el) {
      el.addEventListener('click', function () {
        if (EF.G.screen === 'combat') { EF.usePotion(parseInt(el.getAttribute('data-potion'), 10)); }
        else ui.toast('Potions can be drunk in battle.');
      });
    });
  };

  /* ---------- cards ---------- */
  ui.cardEl = function (inst, opts) {
    opts = opts || {};
    var base = EF.CARD_BY_ID[inst.id];
    var el = document.createElement('div');
    el.className = 'card ' + base.type + (base.rarity === 'rare' ? ' rare' : '') + (opts.static ? ' static' : '');
    if (opts.unplayable) el.classList.add('unplayable');
    if (opts.selected) el.classList.add('selected');
    var cost = EF.G && EF.G.combat && !opts.static ? EF.cardCost(inst) : base.cost;
    el.innerHTML =
      '<div class="card-cost">' + (EF.cardFx(inst).unplayable ? '✕' : cost) + '</div>' +
      '<div class="card-name">' + esc(base.name) + (inst.up ? ' <span class="up">+</span>' : '') + '</div>' +
      '<div class="card-art">' + base.icon + '</div>' +
      '<div class="card-type">' + base.type + ' · ' + base.rarity + '</div>' +
      '<div class="card-text">' + EF.cardText(inst) + '</div>' +
      (opts.keyHint ? '<div class="card-key">' + opts.keyHint + '</div>' : '') +
      (opts.price !== undefined ? '<div class="price">🪙 ' + opts.price + '</div>' : '');
    el.setAttribute('role', 'listitem');
    el.title = base.name + (inst.up ? '+' : '') + ' — ' + base.type;
    return el;
  };

  /* ---------- map ---------- */
  var NODE_META = {
    fight: ['⚔️', 'Fight'], elite: ['💀', 'Elite'], event: ['❓', 'Event'],
    shop: ['🛒', 'Shop'], rest: ['🔥', 'Rest'], boss: ['👑', 'BOSS']
  };
  ui.showMap = function () {
    var G = EF.G;
    ui.showScreen('map');
    $('map-title').textContent = G.act === 1 ? '🗺️ Act I — The Ashen Stair' : '🗺️ Act II — The Sovereign\'s Court';
    $('map-sub').textContent = 'Choose your path upward. Glowing rooms are reachable — elites guard relics, rest sites mend or sharpen.';
    var wrap = $('map-nodes'); wrap.innerHTML = '';
    G.map.forEach(function (row) {
      var rowEl = document.createElement('div'); rowEl.className = 'map-row';
      row.forEach(function (node) {
        var b = document.createElement('button');
        var avail = EF.nodeAvailable(node), done = !!G.visited[node.id];
        b.className = 'map-node' + (node.type === 'boss' ? ' boss-node' : node.type === 'elite' ? ' elite-node' : '')
          + (avail ? ' available' : done ? ' done' : ' locked');
        b.id = 'node-' + node.id;
        b.innerHTML = '<span class="ic">' + NODE_META[node.type][0] + '</span><span class="lb">' + NODE_META[node.type][1] + '</span>';
        b.disabled = !avail;
        b.title = NODE_META[node.type][1] + (avail ? ' — click to enter' : '');
        if (avail) b.addEventListener('click', function () { EF.enterNode(node); });
        rowEl.appendChild(b);
      });
      wrap.appendChild(rowEl);
    });
    requestAnimationFrame(ui.drawMapLines); setTimeout(ui.drawMapLines,60); setTimeout(ui.drawMapLines,350);
  };
  ui.drawMapLines = function () {
    var G = EF.G, svg = $('map-lines'), wrap = $('map-wrap');
    if (!G || !svg || !wrap) return;
    var wr = wrap.getBoundingClientRect();
    svg.setAttribute('viewBox', '0 0 ' + wr.width + ' ' + wr.height);
    var html = '';
    G.map.forEach(function (row) {
      row.forEach(function (node) {
        var a = $('node-' + node.id); if (!a) return;
        var ar = a.getBoundingClientRect();
        var x1 = ar.left - wr.left + ar.width / 2, y1 = ar.top - wr.top + ar.height / 2;
        node.next.forEach(function (nid) {
          var b = $('node-' + nid); if (!b) return;
          var br = b.getBoundingClientRect();
          var x2 = br.left - wr.left + br.width / 2, y2 = br.top - wr.top + br.height / 2;
          var taken = G.visited[node.id] && G.visited[nid];
          html += '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"' + (taken ? ' class="taken"' : '') + '/>';
        });
      });
    });
    svg.innerHTML = html;
  };

  /* ---------- combat ---------- */
  ui.log = function (msg) { var el = $('combat-log'); if (el) el.textContent = msg; };
  ui.banner = function (msg) {
    var b = $('combat-banner');
    b.textContent = msg; b.classList.remove('hidden');
    setTimeout(function () { b.classList.add('hidden'); }, 1600);
  };
  ui.floater = function (target, text, color) {
    var host = $('floaters'); if (!host) return;
    var anchor = target === 'player' ? $('player-zone') : document.querySelector('[data-uid="' + target + '"]');
    var bf = $('battlefield');
    if (!anchor || !bf) return;
    var ar = anchor.getBoundingClientRect(), br = bf.getBoundingClientRect();
    var f = document.createElement('div');
    f.className = 'floater'; f.textContent = text; f.style.color = color || '#ffd27a';
    f.style.left = (ar.left - br.left + ar.width / 2 - 30 + Math.random() * 40) + 'px';
    f.style.top = (ar.top - br.top + 30) + 'px';
    host.appendChild(f);
    setTimeout(function () { f.remove(); }, 1100);
  };
  ui.shake = function (target) {
    var el = target === 'player' ? $('player-sprite')
      : document.querySelector('[data-uid="' + target + '"] .sprite');
    if (!el) return;
    el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit');
  };
  function badges(o, isPlayer) {
    var out = [];
    if (o.block > 0) out.push('<span class="badge block">🛡️ ' + o.block + ' Block</span>');
    if (o.strength) out.push('<span class="badge buff">💪 ' + o.strength + ' Str</span>');
    if (isPlayer && o.dex) out.push('<span class="badge buff">👣 ' + o.dex + ' Dex</span>');
    if (o.weak > 0) out.push('<span class="badge debuff">🌀 ' + o.weak + ' Weak</span>');
    if (o.vuln > 0) out.push('<span class="badge debuff">🎯 ' + o.vuln + ' Vuln</span>');
    if (isPlayer && o.frail > 0) out.push('<span class="badge debuff">🍂 ' + o.frail + ' Frail</span>');
    if (!isPlayer && o.poison > 0) out.push('<span class="badge poison">☠️ ' + o.poison + ' Poison</span>');
    if (isPlayer && o.powers) {
      if (o.powers.heal) out.push('<span class="badge buff">🦅 Regen ' + o.powers.heal + '</span>');
      if (o.powers.strength) out.push('<span class="badge buff">👹 +' + o.powers.strength + ' Str/turn</span>');
      if (o.powers.barricade) out.push('<span class="badge buff">♾️ Barricade</span>');
      if (o.powers.freeSkills) out.push('<span class="badge buff">📜 Free Skills</span>');
    }
    return out.join('');
  }
  ui.renderCombat = function () {
    var G = EF.G; if (!G || !G.combat) return;
    var C = G.combat, P = C.player;
    $('player-hpfill').style.width = Math.max(0, G.hp / G.maxHp * 100) + '%';
    $('player-hptext').textContent = '❤️ ' + G.hp + ' / ' + G.maxHp;
    $('player-badges').innerHTML = badges(P, true);
    $('energy-num').textContent = P.energy + '/' + P.maxEnergy;
    $('draw-count').textContent = C.draw.length;
    $('discard-count').textContent = C.discard.length;
    $('exhaust-count').textContent = C.exhaust.length;
    $('btn-endturn').disabled = C.over;

    var zone = $('enemy-zone'); zone.innerHTML = '';
    C.enemies.forEach(function (e, i) {
      var mv = e.def.moves[e.moveIdx % e.def.moves.length];
      var intent = EF.intentLabel(mv);
      var dmgShown = mv.dmg ? (mv.dmg + e.strength) : null;
      if (mv.dmg && e.weak > 0) dmgShown = Math.floor(dmgShown * 0.75);
      var intentText = mv.dmg ? (mv.hits > 1 ? dmgShown + '×' + mv.hits : dmgShown) : intent.text;
      var el = document.createElement('div');
      el.className = 'enemy' + (e.def.boss ? ' boss' : '') + (e.dead ? ' dead' : '')
        + (C.selected >= 0 && !e.dead ? ' targetable' : '');
      el.setAttribute('data-uid', e.uid);
      el.innerHTML =
        '<div class="intent' + (mv.dmg && (dmgShown * (mv.hits || 1)) >= 14 ? ' danger' : '') + '" title="Intent: ' + intent.kind + '">' +
          intent.icon + ' ' + intentText + ' <small>' + intent.kind + '</small></div>' +
        '<div class="sprite">' + e.def.icon + '</div>' +
        '<div class="unit-name">' + esc(e.def.name) + '</div>' +
        '<div class="hpbar"><div style="width:' + Math.max(0, e.hp / e.maxHp * 100) + '%"></div><span>❤️ ' + e.hp + ' / ' + e.maxHp + '</span></div>' +
        '<div class="badges">' + badges(e, false) + '</div>';
      if (C.selected >= 0 && !e.dead) el.addEventListener('click', function () { EF.playCard(C.selected, i); });
      zone.appendChild(el);
    });

    var hand = $('hand'); hand.innerHTML = '';
    C.hand.forEach(function (inst, i) {
      var el = ui.cardEl(inst, { unplayable: !EF.canPlay(i), selected: C.selected === i, keyHint: i < 9 ? (i + 1) : '' });
      el.addEventListener('click', function () { ui.clickHandCard(i); });
      hand.appendChild(el);
    });
    $('target-hint').classList.toggle('hidden', C.selected < 0);
  };
  ui.clickHandCard = function (i) {
    var C = EF.G.combat;
    if (!C || C.over) return;
    if (!EF.canPlay(i)) { ui.toast(EF.cardFx(C.hand[i]).unplayable ? 'That card is unplayable.' : 'Not enough Energy.'); return; }
    var base = EF.CARD_BY_ID[C.hand[i].id];
    var alive = C.enemies.filter(function (e) { return !e.dead; });
    if (base.target === 'enemy' && alive.length > 1) {
      C.selected = C.selected === i ? -1 : i;
      ui.renderCombat();
    } else EF.playCard(i);
  };

  /* ---------- choice screens ---------- */
  function choice(title, sub, bodyHtml) {
    ui.showScreen('choice');
    $('choice-title').textContent = title;
    $('choice-sub').innerHTML = sub;
    $('choice-body').innerHTML = bodyHtml || '';
    $('choice-actions').innerHTML = '';
  }
  function actionBtn(label, cls, fn) {
    var b = document.createElement('button');
    b.className = 'btn ' + (cls || ''); b.innerHTML = label;
    b.addEventListener('click', fn);
    $('choice-actions').appendChild(b);
    return b;
  }
  ui.actionBtn = actionBtn;

  ui.showReward = function (kind, reward) {
    var G = EF.G;
    choice(kind === 'boss' ? '👑 Boss Defeated!' : kind === 'elite' ? '💀 Elite Slain!' : '⚔️ Victory!',
      'Spoils of battle — choose a card to add to your deck, or skip.', '');
    var body = $('choice-body');
    var line = document.createElement('div'); line.className = 'reward-line';
    line.innerHTML = '🪙 +' + reward.gold + ' gold' +
      (reward.potion ? ' &nbsp;·&nbsp; ' + reward.potion.icon + ' ' + esc(reward.potion.name) : '');
    body.appendChild(line);
    if (reward.potion) G.potions.push(reward.potion.id);
    if (reward.relic) {
      var r = EF.gainRelic(reward.relic);
      if (r) {
        var rd = document.createElement('div'); rd.className = 'reward-line';
        rd.innerHTML = '🏺 Relic gained: ' + r.icon + ' <b>' + esc(r.name) + '</b> — ' + esc(r.desc);
        body.appendChild(rd);
      }
    }
    var row = document.createElement('div'); row.className = 'choice-cards';
    reward.cards.forEach(function (card) {
      var el = ui.cardEl({ id: card.id, up: false }, { static: true });
      el.style.cursor = 'pointer';
      el.addEventListener('click', function () {
        EF.takeRewardCard(card);
        ui.toast('🃏 ' + card.name + ' added to your deck.');
        EF.advance();
      });
      row.appendChild(el);
    });
    body.appendChild(row);
    actionBtn('Skip card →', '', function () { EF.advance(); });
    ui.renderTopbar();
  };

  ui.showShop = function (shop) {
    var G = EF.G;
    choice('🛒 The Ember Merchant', '“Fine wares, traveller. No refunds — the Spire provides.” &nbsp; You have <b>🪙 ' + G.gold + '</b>.', '');
    var body = $('choice-body');
    var grid = document.createElement('div'); grid.className = 'shop-grid';
    shop.cards.forEach(function (item, i) {
      var wrap = document.createElement('div'); wrap.className = 'shop-item';
      wrap.appendChild(ui.cardEl({ id: item.card.id, up: false }, { static: true, price: item.price }));
      var b = document.createElement('button'); b.className = 'btn buy';
      b.textContent = item.sold ? 'Sold' : 'Buy 🪙 ' + item.price;
      b.disabled = item.sold || G.gold < item.price;
      b.addEventListener('click', function () { if (EF.shopBuyCard(i)) ui.showShop(shop); });
      wrap.appendChild(b); grid.appendChild(wrap);
    });
    body.appendChild(grid);
    var row = document.createElement('div'); row.className = 'relic-offer';
    if (shop.relic) {
      var rc = document.createElement('div'); rc.className = 'relic-card';
      rc.innerHTML = '<div class="ic">' + shop.relic.relic.icon + '</div><div class="nm">' + esc(shop.relic.relic.name) +
        '</div><div class="ds">' + esc(shop.relic.relic.desc) + '</div>' +
        '<div class="reward-line">' + (shop.relic.sold ? 'Sold' : '🪙 ' + shop.relic.price) + '</div>';
      if (!shop.relic.sold && G.gold >= shop.relic.price)
        rc.addEventListener('click', function () { if (EF.shopBuyRelic()) ui.showShop(shop); });
      row.appendChild(rc);
    }
    var pc = document.createElement('div'); pc.className = 'relic-card';
    pc.innerHTML = '<div class="ic">' + shop.potion.potion.icon + '</div><div class="nm">' + esc(shop.potion.potion.name) +
      '</div><div class="ds">' + esc(shop.potion.potion.desc) + '</div>' +
      '<div class="reward-line">' + (shop.potion.sold ? 'Sold' : '🪙 ' + shop.potion.price) + '</div>';
    if (!shop.potion.sold && G.gold >= shop.potion.price && G.potions.length < G.potionSlots)
      pc.addEventListener('click', function () { if (EF.shopBuyPotion()) ui.showShop(shop); });
    row.appendChild(pc);
    body.appendChild(row);
    var removeBtn = actionBtn('🗑️ Remove a card — 🪙 ' + shop.removePrice, '', function () {
      if (G.gold < shop.removePrice || shop.removeUsed) return;
      ui.pickCardToRemove(function (removed) {
        if (removed) { G.gold -= shop.removePrice; shop.removeUsed = true; ui.toast('Removed ' + removed + '.'); }
        ui.showShop(shop);
      });
    });
    removeBtn.disabled = shop.removeUsed || G.gold < shop.removePrice;
    actionBtn('Leave shop →', 'btn-primary', function () { EF.advance(); });
    ui.renderTopbar();
  };

  ui.showRest = function () {
    var G = EF.G;
    choice('🔥 Rest Site', 'A sheltered alcove. The embers here are gentle, for once. &nbsp; ❤️ ' + G.hp + '/' + G.maxHp,
      '<div class="rest-art">🏕️</div>');
    var healBtn = actionBtn('😴 Rest — heal ' + Math.floor(G.maxHp * 0.3) + ' HP', 'btn-primary', function () {
      var n = EF.restHeal(); ui.toast('Healed ' + n + ' HP.'); EF.advance();
    });
    healBtn.disabled = G.hp >= G.maxHp;
    actionBtn('⬆️ Smith — upgrade a card', '', function () {
      ui.pickCardToUpgrade(function (upgraded) {
        if (upgraded) { ui.toast('Upgraded ' + upgraded + '!'); EF.advance(); }
        else ui.showRest();
      });
    });
  };

  ui.showEvent = function (ev) {
    choice(ev.icon + ' ' + ev.title, '', '<div class="panel"><div class="event-art">' + ev.icon +
      '</div><p class="event-text">' + esc(ev.text) + '</p><div class="option-list" id="event-options"></div></div>');
    var list = $('event-options');
    ev.choices.forEach(function (ch) {
      var b = document.createElement('button');
      b.className = 'btn option-btn'; b.textContent = ch.label;
      if (ch.needGold && EF.G.gold < ch.needGold) b.disabled = true;
      b.addEventListener('click', function () {
        EF.applyEventChoice(ev, ch, function (msg) {
          choice(ev.icon + ' ' + ev.title, '', '<div class="panel"><div class="event-art">' + ev.icon +
            '</div><p class="event-text">' + esc(msg) + '</p></div>');
          actionBtn('Continue →', 'btn-primary', function () { EF.advance(); });
          ui.renderTopbar();
        });
      });
      list.appendChild(b);
    });
  };

  /* ---------- deck picking / viewing ---------- */
  ui.openModal = function (title, bodyHtml) {
    $('modal-title').textContent = title;
    $('modal-body').innerHTML = bodyHtml;
    $('modal-backdrop').classList.remove('hidden');
  };
  ui.closeModal = function () { $('modal-backdrop').classList.add('hidden'); };
  ui.showDeckList = function (title, cards) {
    ui.openModal(title + ' (' + cards.length + ')', '<div class="deck-grid" id="modal-cards"></div>');
    var grid = $('modal-cards');
    cards.slice().sort(function (a, b) {
      return EF.CARD_BY_ID[a.id].name.localeCompare(EF.CARD_BY_ID[b.id].name);
    }).forEach(function (inst) { grid.appendChild(ui.cardEl(inst, { static: true })); });
    if (!cards.length) grid.innerHTML = '<p>Empty.</p>';
  };
  ui.pickCardToRemove = function (done) {
    ui.openModal('Choose a card to remove', '<div class="deck-grid" id="modal-cards"></div>');
    var grid = $('modal-cards');
    EF.G.deck.forEach(function (inst, i) {
      var el = ui.cardEl(inst, { static: true }); el.style.cursor = 'pointer';
      el.addEventListener('click', function () {
        EF.G.deck.splice(i, 1); ui.closeModal();
        done(EF.CARD_BY_ID[inst.id].name);
      });
      grid.appendChild(el);
    });
  };
  ui.pickCardToUpgrade = function (done) {
    var cand = EF.G.deck.map(function (inst, i) { return { inst: inst, i: i }; })
      .filter(function (x) { return !x.inst.up && EF.CARD_BY_ID[x.inst.id].up; });
    if (!cand.length) { ui.toast('No cards left to upgrade.'); done(null); return; }
    ui.openModal('Choose a card to upgrade', '<div class="deck-grid" id="modal-cards"></div>');
    var grid = $('modal-cards');
    cand.forEach(function (x) {
      var el = ui.cardEl(x.inst, { static: true }); el.style.cursor = 'pointer';
      el.title = 'Upgrade to ' + EF.CARD_BY_ID[x.inst.id].name + '+';
      el.addEventListener('click', function () {
        x.inst.up = true; ui.closeModal();
        done(EF.CARD_BY_ID[x.inst.id].name);
      });
      grid.appendChild(el);
    });
  };

  ui.showHelp = function () {
    ui.openModal('How to Play — EMBERFALL',
      '<p>Climb <b>2 acts</b> of the Spire of Cinders and defeat the <b>Ember Sovereign</b>. ' +
      'Your deck is your weapon: win battles to draft stronger cards, collect relics, and shape a build.</p>' +
      '<h4>⚔️ Combat</h4><ul>' +
      '<li>You have <b>3 Energy</b> per turn and draw <b>5 cards</b>. Click a card to play it; targeted cards then ask you to click a foe.</li>' +
      '<li>Foes telegraph their <b>intent</b> above their heads — ⚔️ attack damage, 🛡️ block, 💪 buff, 🌀 hex. Plan around it!</li>' +
      '<li><b>Block</b> absorbs damage and expires each turn. <b>Vulnerable</b> = +50% damage taken. <b>Weak</b> = −25% damage dealt. <b>Poison</b> ticks every turn. <b>Strength/Dexterity</b> boost attacks/block.</li>' +
      '<li>Played cards go to <b>Discard</b>; when Draw empties, Discard reshuffles. <b>Exhausted</b> cards leave the battle. Curses (Burn, Wound, Doubt) clog your hand.</li>' +
      '<li>Click a <b>potion</b> in the top bar to drink it mid-battle.</li></ul>' +
      '<h4>🗺️ The Map</h4><ul>' +
      '<li>⚔️ Fight for gold + a card draft · 💀 Elites are deadly but drop <b>relics</b> · ❓ Events offer risky bargains</li>' +
      '<li>🛒 Shops sell cards/relics/potions and card removal · 🔥 Rest to heal or upgrade a card · 👑 Boss ends each act</li></ul>' +
      '<h4>⌨️ Controls</h4><ul><li><kbd>1</kbd>–<kbd>9</kbd> play card · <kbd>E</kbd> end turn · <kbd>D</kbd> view deck · <kbd>H</kbd> help · <kbd>Esc</kbd> cancel/close</li></ul>' +
      '<p>Every run is <b>seeded</b> — share a seed to replay the exact same Spire.</p>');
  };

  ui.showEnd = function (won) {
    var G = EF.G;
    ui.showScreen('end');
    $('end-emoji').textContent = won ? '👑🔥' : '💀';
    $('end-title').textContent = won ? 'THE SPIRE IS YOURS!' : 'CONSUMED BY EMBERS';
    $('end-sub').textContent = won
      ? 'The Ember Sovereign crumbles to ash. Dawn breaks over a Spire that finally stops burning. Seed ' + G.seed + ' — conquered.'
      : 'Your deck scatters like sparks on Act ' + G.act + ', floor ' + G.floor + '. The Spire keeps your name. Seed ' + G.seed + '.';
    var s = G.stats;
    var boxes = [
      [s.battles, 'Battles'], [s.elites + s.bosses, 'Elites+Bosses'], [G.deck.length, 'Deck size'],
      [G.relics.length, 'Relics'], [s.cardsPlayed, 'Cards played'], [s.damageDealt, 'Damage dealt'],
      [s.goldEarned, 'Gold earned'], [s.turns, 'Turns']
    ];
    $('end-stats').innerHTML = boxes.map(function (b) {
      return '<div class="stat-box"><div class="v">' + b[0] + '</div><div class="k">' + b[1] + '</div></div>';
    }).join('');
    if (won && EF.sfx) EF.sfx.win();
  };

  var toastTimer = null;
  ui.toast = function (msg) {
    var t = $('toast');
    t.textContent = msg; t.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.add('hidden'); }, 2600);
  };
})(typeof window !== 'undefined' ? window : globalThis);
