/* EMBERFALL — tiny WebAudio synth SFX (no external assets), with mute. */
(function (root) {
  'use strict';
  var EF = root.EF = root.EF || {};
  var ctx = null;
  EF.muted = false;
  function ac() {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, slideTo) {
    if (EF.muted) return;
    var a = ac(); if (!a) return;
    var o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, a.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, a.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.12, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
    o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + dur);
  }
  EF.sfx = {
    play:   function () { tone(520, .12, 'triangle', .10, 760); },
    hit:    function () { tone(180, .16, 'sawtooth', .13, 70); },
    block:  function () { tone(320, .14, 'square', .07, 240); },
    heal:   function () { tone(660, .22, 'sine', .10, 990); },
    gold:   function () { tone(1180, .1, 'sine', .08); setTimeout(function(){tone(1560,.14,'sine',.08);},70); },
    hurt:   function () { tone(140, .22, 'sawtooth', .14, 60); },
    win:    function () { [523,659,784,1046].forEach(function(f,i){ setTimeout(function(){tone(f,.28,'triangle',.12);}, i*130); }); },
    lose:   function () { [392,330,262,196].forEach(function(f,i){ setTimeout(function(){tone(f,.34,'triangle',.12);}, i*170); }); },
    click:  function () { tone(700, .06, 'triangle', .06); },
    turn:   function () { tone(440, .1, 'triangle', .07, 560); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
