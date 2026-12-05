// Room click sound: a soft wooden "tok", made in the browser with Web Audio (no audio file).
// Plays on the PC, the orange book and the Back button. Clicks inside the PC screen stay silent.
// The speaker button (#sound-btn) mutes it; the choice is remembered in localStorage.
(function () {
  var root = document.documentElement;
  var btn = document.getElementById('sound-btn');
  var KEY = 'sound';
  var on = true;
  try { on = localStorage.getItem(KEY) !== 'off'; } catch (e) { /* storage blocked: default on */ }

  var ac = null;
  function ctx() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ac) ac = new AC();
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  // Sine "knock" that dips in pitch as it fades.
  function tone(a, t, dur, f0, f1, vol) {
    var o = a.createOscillator(), g = a.createGain();
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  // Short filtered noise: the "wood" texture on the attack.
  function grain(a, t, dur, freq, vol) {
    var b = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    var s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 5;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(a.destination);
    s.start(t); s.stop(t + dur + 0.02);
  }
  function tok() {
    var a = ctx();
    if (!a) return;
    var t = a.currentTime;
    tone(a, t, 0.09, 520, 426, 0.32);
    tone(a, t, 0.05, 1352, 1196, 0.07);
    grain(a, t, 0.015, 780, 0.16);
  }

  function render() {
    btn.classList.toggle('muted', !on);
    btn.setAttribute('aria-pressed', String(on));
  }
  btn.addEventListener('click', function () {
    on = !on;
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) { /* not saved, still works this visit */ }
    render();
    if (on) tok();
  });

  // Capture phase: runs before book.js adds .reading, so a click on the already-open book stays silent.
  document.addEventListener('click', function (e) {
    if (!on) return;
    var t = e.target.closest && e.target.closest('#pc-hit, #book-hit, #back-btn');
    if (!t) return;
    if (t.id === 'book-hit' && (root.classList.contains('reading') || root.classList.contains('zoomed'))) return;
    tok();
  }, true);

  render();
})();
