// Room sounds, all made in the browser with Web Audio (no audio files):
//  - tok: soft wooden click on the PC, the orange book and the Back button
//  - power-on: soft hum swell, then a warm chord, only when the PC switches on (first click on it, or PWR);
//    a quiet CRT idle hum keeps going while the screen is on and in view
//  - printer: stepper motors follow the print head's real motion (faster = higher pitch, a tick at each corner,
//    a low growl at each new layer) over a quiet fan; muffled while the camera is on the PC or the book
// The speaker button (#sound-btn) mutes everything; the choice is remembered in localStorage.
// Browsers only allow sound after a click or key press, so nothing plays before the visitor's first one.
(function () {
  var R = window.Retro, root = document.documentElement;
  var btn = document.getElementById('sound-btn');
  var stage = document.getElementById('stage');
  var KEY = 'sound';
  var on = true;
  try { on = localStorage.getItem(KEY) !== 'off'; } catch (e) { /* storage blocked: default on */ }

  // ---------- audio graph: everything → master; the printer goes through a muffle filter first ----------
  var ac = null, master, muffle, muffleGain;
  var MUFFLED = { lp: 420, gain: 0.35 }; // "Strong": quieter, highs cut above 420 Hz
  function unlock() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ac) {
      ac = new AC();
      master = ac.createGain(); master.connect(ac.destination);
      muffle = ac.createBiquadFilter(); muffle.type = 'lowpass'; muffle.Q.value = 0.5;
      muffleGain = ac.createGain();
      muffle.connect(muffleGain).connect(master);
      view(true);
      if (!on) { ac.suspend(); return; }
      if (screenOn()) humStart(); // e.g. arrived on a deep link, already zoomed in
    }
    if (on && !document.hidden && ac.state === 'suspended') ac.resume();
  }
  document.addEventListener('pointerdown', unlock, true);
  document.addEventListener('keydown', unlock, true);
  function live() { return ac && on; }

  // ---------- building blocks ----------
  function tone(t, dur, f0, f1, vol, type, out, attack) {
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + (attack || 0.003));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out || master);
    o.start(t); o.stop(t + dur + 0.05);
  }
  var noiseBuf = null;
  function noise() {
    if (!noiseBuf) {
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    var s = ac.createBufferSource(); s.buffer = noiseBuf; return s;
  }
  function grain(t, dur, freq, q, vol, out) { // short filtered noise burst
    var s = noise(), f = ac.createBiquadFilter(), g = ac.createGain();
    f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(out || master);
    s.start(t, Math.random()); s.stop(t + dur + 0.02);
  }

  // ---------- tok ----------
  function tok() {
    if (!live()) return;
    var t = ac.currentTime;
    tone(t, 0.09, 520, 426, 0.32);
    tone(t, 0.05, 1352, 1196, 0.07);
    grain(t, 0.015, 780, 5, 0.16);
  }

  // ---------- PC screen: power-on and idle hum ----------
  function swell() {
    var t = ac.currentTime, g = ac.createGain(), lp = ac.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 500; lp.connect(g); g.connect(master);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.35, t + 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
    [[60, 1], [120, 0.6], [180, 0.3], [240, 0.15]].forEach(function (h) {
      var o = ac.createOscillator(), og = ac.createGain();
      o.type = 'triangle'; o.frequency.value = h[0]; og.gain.value = h[1] * 0.4;
      o.connect(og).connect(lp); o.start(t); o.stop(t + 1.9);
    });
    grain(t, 0.02, 1200, 2, 0.15);
  }
  function pad() { // rising C-major-7 chord that blooms and fades
    var t = ac.currentTime, lp = ac.createBiquadFilter(), g = ac.createGain();
    g.gain.value = 0.5; g.connect(master);
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(600, t); lp.frequency.linearRampToValueAtTime(2600, t + 1.2); lp.connect(g);
    [60, 67, 64, 71, 74, 79].forEach(function (n, i) {
      var f = 440 * Math.pow(2, (n - 69) / 12), at = t + i * 0.12, dur = 3.2 - i * 0.1;
      tone(at, dur, f, f, 0.09, 'triangle', lp, 0.25);
      tone(at, dur, f * 1.004, f * 1.004, 0.05, 'sawtooth', lp, 0.3);
    });
  }
  var hum = null, powerTimers = [];
  function humStart() {
    if (hum || !ac) return;
    var out = ac.createGain(), lp = ac.createBiquadFilter();
    out.gain.value = 0; out.gain.setTargetAtTime(0.5, ac.currentTime, 0.4); out.connect(master);
    lp.type = 'lowpass'; lp.frequency.value = 400; lp.connect(out);
    function osc(type, f, v, dest) { var o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.value = v; o.connect(g).connect(dest); o.start(); return o; }
    hum = { out: out, osc: [osc('sine', 60, 0.05, lp), osc('sine', 120, 0.03, lp), osc('triangle', 180, 0.012, lp), osc('sine', 15700, 0.003, out)] };
  }
  function humStop() {
    powerTimers.forEach(clearTimeout); powerTimers = [];
    if (!hum) return;
    var h = hum; hum = null;
    h.out.gain.setTargetAtTime(0, ac.currentTime, 0.1);
    setTimeout(function () { h.osc.forEach(function (o) { o.stop(); }); h.out.disconnect(); }, 700);
  }
  function powerOn() {
    if (!live()) return;
    swell();
    powerTimers.push(setTimeout(pad, 500), setTimeout(humStart, 1200));
  }

  // ---------- printer ----------
  // Tuned on the test page: preset B (soft triangle tone) at 152% pitch, 57% stepper volume, 93% fan.
  var P = { xBase: 160, yBase: 122, exp: 0.5, lp: 800, grit: 0.15, motorVol: 0.063, clickVol: 0.01, zVol: 0.034, zPitch: 84, fanVol: 0.013, fanHz: 1200 };
  var eng = null, last = null;
  function motor() {
    var lp = ac.createBiquadFilter(), g = ac.createGain(), o = ac.createOscillator(), o2 = ac.createOscillator(), g2 = ac.createGain();
    lp.type = 'lowpass'; lp.Q.value = 1.5; lp.frequency.value = P.lp; g.gain.value = 0;
    o.type = 'triangle'; o2.type = 'square'; g2.gain.value = 0;
    o.connect(lp); o2.connect(g2).connect(lp); lp.connect(g).connect(muffle);
    o.start(); o2.start();
    return { o: o, o2: o2, g2: g2, g: g, sign: 0, on: false };
  }
  function makeEngine() {
    var fan = noise(), bp = ac.createBiquadFilter(), fanG = ac.createGain(), whir = ac.createOscillator(), whirG = ac.createGain();
    fan.loop = true; bp.type = 'bandpass'; bp.frequency.value = P.fanHz; bp.Q.value = 1.2;
    fanG.gain.value = 0; fan.connect(bp).connect(fanG).connect(muffle); fan.start();
    whir.frequency.value = 190; whirG.gain.value = 0; whir.connect(whirG).connect(muffle); whir.start();
    return { X: motor(), Y: motor(), fanG: fanG, whirG: whirG, fanOn: false };
  }
  // speed in mm/s; signed tells the direction, so a reversal gives a stop, tick and ramp-up
  function drive(M, speed, signed, base, t) {
    if (speed < 3) {
      if (M.on) { M.g.gain.setTargetAtTime(0, t, 0.012); M.on = false; }
      return;
    }
    var f = Math.min(900, Math.max(35, base * Math.pow(speed / 100, P.exp)));
    var v = P.motorVol * Math.min(1, 0.45 + speed / 350);
    var sign = signed > 0 ? 1 : -1;
    if (!M.on || (M.sign && sign !== M.sign)) {
      M.g.gain.cancelScheduledValues(t); M.g.gain.setTargetAtTime(0, t, 0.004);
      M.o.frequency.cancelScheduledValues(t); M.o.frequency.setValueAtTime(f * 0.45, t + 0.012);
      M.o.frequency.setTargetAtTime(f, t + 0.012, 0.018);
      M.g.gain.setTargetAtTime(v, t + 0.012, 0.01);
      grain(t + 0.01, 0.012, 2200, 3, P.clickVol, muffle);
    } else {
      M.o.frequency.setTargetAtTime(f, t, 0.02);
      M.g.gain.setTargetAtTime(v, t, 0.02);
    }
    M.o2.frequency.setTargetAtTime(f * 1.012, t, 0.02);
    M.g2.gain.setTargetAtTime(P.grit * 0.35, t, 0.02);
    M.sign = sign; M.on = true;
  }
  function zStep(t) { // new layer: the Z leadscrew turns briefly
    var o = ac.createOscillator(), lp = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(P.zPitch, t); o.frequency.linearRampToValueAtTime(P.zPitch * 1.36, t + 0.06); o.frequency.linearRampToValueAtTime(P.zPitch * 0.9, t + 0.14);
    lp.type = 'lowpass'; lp.frequency.value = 420;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(P.zVol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    o.connect(lp).connect(g).connect(muffle); o.start(t); o.stop(t + 0.2);
  }
  function setFan(onOff, t) {
    if (eng.fanOn === onOff) return;
    eng.fanOn = onOff;
    eng.fanG.gain.setTargetAtTime(onOff ? P.fanVol : 0, t, 0.2);
    eng.whirG.gain.setTargetAtTime(onOff ? P.fanVol * 0.25 : 0, t, 0.2);
  }
  // Called by printer.js every 70 ms with the new pose, or null while the printer is paused.
  // Scene units → mm: the frame is ~360 units for a 220 mm axis; one depth unit ≈ 300 mm of bed travel.
  function printer(pose) {
    if (!ac) return;
    if (!eng) eng = makeEngine();
    var t = ac.currentTime;
    if (!pose) {
      last = null;
      drive(eng.X, 0, 0, 0, t); drive(eng.Y, 0, 0, 0, t); setFan(false, t);
      return;
    }
    var p = { x: pose.x * 0.61, y: pose.o * 300, h: pose.h };
    setFan(true, t);
    if (last) {
      var dx = p.x - last.x, dy = p.y - last.y, dt = 0.07;
      drive(eng.X, Math.abs(dx) / dt, dx, P.xBase, t);
      drive(eng.Y, Math.abs(dy) / dt, dy, P.yBase, t);
      if (p.h > last.h) zStep(t);
    }
    last = p;
  }

  // ---------- react to the camera and the PWR button (classes on <html>) ----------
  function stageShown() { return getComputedStyle(stage).display !== 'none'; }
  function screenOn() { return root.classList.contains('zoomed') && !root.classList.contains('is-off') && stageShown(); }
  function muffled() { return root.classList.contains('zoomed') || root.classList.contains('reading'); }
  function view(instant) { // printer: muffled while the camera is on the PC or the book; ~1 s like the camera move
    var t = ac.currentTime, m = muffled();
    var lp = m ? MUFFLED.lp : 18000, g = m ? MUFFLED.gain : 1;
    muffle.frequency.cancelScheduledValues(t); muffleGain.gain.cancelScheduledValues(t);
    if (instant) { muffle.frequency.setValueAtTime(lp, t); muffleGain.gain.setValueAtTime(g, t); }
    else { muffle.frequency.setTargetAtTime(lp, t, 0.3); muffleGain.gain.setTargetAtTime(g, t, 0.3); }
  }
  // Startup sound only when the PC actually powers on; zooming into a PC that is already on just fades the hum in.
  function powered() { return !root.classList.contains('is-off'); }
  var wasOn = screenOn(), wasPowered = powered(), wasMuffled = muffled();
  new MutationObserver(function () {
    var s = screenOn(), p = powered(), m = muffled();
    if (ac && m !== wasMuffled) view(false);
    if (ac && s && !wasOn) { if (p && !wasPowered) powerOn(); else if (live()) humStart(); }
    if (!s && wasOn) humStop();
    wasOn = s; wasPowered = p; wasMuffled = m;
  }).observe(root, { attributes: true, attributeFilter: ['class'] });

  // ---------- speaker button and tab visibility ----------
  function render() {
    btn.classList.toggle('muted', !on);
    btn.setAttribute('aria-pressed', String(on));
  }
  btn.addEventListener('click', function () {
    on = !on;
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) { /* not saved, still works this visit */ }
    render();
    if (!ac) return;
    if (on) { ac.resume(); tok(); if (screenOn()) humStart(); } else ac.suspend();
  });
  document.addEventListener('visibilitychange', function () {
    if (!ac) return;
    if (document.hidden) ac.suspend(); else if (on) ac.resume();
  });

  // Capture phase: runs before book.js adds .reading, so a click on the already-open book stays silent.
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('#pc-hit, #book-hit, #back-btn');
    if (!t) return;
    if (t.id === 'book-hit' && (root.classList.contains('reading') || root.classList.contains('zoomed'))) return;
    tok();
  }, true);

  R.sfx = { printer: printer };
  render();
})();
