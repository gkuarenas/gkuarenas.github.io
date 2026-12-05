// Desk 3D printer (Ender-3 style) printing the GripVT top housing in a loop.
// Units are the desk scene's SVG units. Depth is drawn as a shift up: a full printer depth = DY units.
// makePrinter(g) draws into SVG group g and returns { tick(ms), state() }.
var makePrinter = (function () {
  var NS = 'http://www.w3.org/2000/svg', DY = 40;
  function el(parent, tag, a) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); parent.appendChild(e); return e; }
  function rect(g, x, y, w, h, f, extra) { var a = { x: x, y: y, width: w, height: h, fill: f }; if (extra) for (var k in extra) a[k] = extra[k]; return el(g, 'rect', a); }
  // Box seen from above: top face between depths z0 and z1, front face at z0.
  function box(g, x, y, w, h, z0, z1, c) {
    var yf = y - DY * z0, yb = y - DY * z1;
    if (c.t && yf > yb) rect(g, x, yb, w, yf - yb, c.t);
    rect(g, x, yf, w, h, c.f);
  }

  return function (g) {
    var dark = { f: '#2B3035', t: '#3B4247' }, frame = { f: '#3B4247', t: '#4C555C' };
    var SX = 310, SR = 104, SY = 120 - DY * .55 - 8 - SR; // spool centre and radius: sits just above the top bar, about 2/3 of the frame width

    // Shadows on the wall (arch, spool, power supply) and on the desk (base)
    var sh = el(g, 'g', { fill: '#000', opacity: '0.12' });
    rect(sh, 156, 112, 20, 364); rect(sh, 464, 112, 20, 364); rect(sh, 156, 112, 328, 14);
    el(sh, 'circle', { cx: SX + 10, cy: SY + 12, r: SR });
    rect(sh, 482, 292, 26, 120);
    rect(g, 134, 530, 386, 6, '#000', { opacity: .2 });

    // Base and centre rail
    box(g, 130, 484, 360, 46, 0, 1, { f: '#2B3035', t: '#454D54' });
    rect(g, 130, 508, 360, 22, '#1E2225');
    box(g, 296, 478, 28, 6, 0, 1, { f: '#3B4247', t: '#5C6266' });
    rect(g, 302, 508, 16, 22, '#16181A');

    // Arch (mid-depth) with spool holder and spool on top
    box(g, 146, 120, 20, 364, .45, .55, frame);
    box(g, 454, 120, 20, 364, .45, .55, frame);
    box(g, 146, 120, 328, 14, .45, .55, frame);
    rect(g, SX - 7, SY, 14, 120 - DY * .45 - SY, '#2B3035');                  // holder plate
    el(g, 'circle', { cx: SX, cy: SY, r: SR, fill: '#23272A' });              // flange
    var spool = el(g, 'g', {});
    el(spool, 'circle', { cx: SX, cy: SY, r: SR * .64, fill: 'none', stroke: '#EDEAE0', 'stroke-width': SR * .42, 'stroke-dasharray': '42 16' }); // filament through the windows
    el(g, 'circle', { cx: SX, cy: SY, r: SR - 3, fill: 'none', stroke: '#3B4247', 'stroke-width': 6 });
    el(g, 'circle', { cx: SX, cy: SY, r: SR * .24, fill: '#3B4247' });
    el(g, 'circle', { cx: SX, cy: SY, r: SR * .09, fill: '#16181A' });

    // Power supply on the outside of the right post
    box(g, 474, 300, 26, 118, .5, .7, { f: '#AEB4B9', t: '#CDD2D5' });
    for (var v = 0; v < 6; v++) rect(g, 479, 300 - DY * .5 + 10 + v * 8, 16, 3, '#868D93');

    // Bed (slides front/back) with the part on it
    var bed = el(g, 'g', {});
    box(bed, 280, 470, 60, 8, .3, .7, { f: '#23272A', t: '#30363B' });
    rect(bed, 282, 474, 6, 6, '#16181A'); rect(bed, 332, 474, 6, 6, '#16181A');
    box(bed, 184, 462, 252, 8, .2, .8, { f: '#1E2225', t: '#33383D' });
    var part = el(bed, 'g', {});

    // X gantry (rises one layer at a time) with extruder and print head
    var gan = el(g, 'g', {});
    box(gan, 128, 300, 362, 10, .4, .6, { f: '#68727B', t: '#7A858E' });
    box(gan, 122, 292, 24, 26, .4, .6, { f: '#23272A', t: '#30363B' });        // X motor
    box(gan, 140, 290, 36, 30, .36, .45, dark);                                 // carriage plates
    box(gan, 444, 290, 36, 30, .36, .45, dark);
    rect(gan, 490, 300 - DY * .4, 8, 10, '#D2A63F');                            // tension knob
    box(gan, 178, 272, 30, 28, .45, .6, dark);                                  // extruder
    box(gan, 184, 266, 16, 6, .5, .56, { f: '#D2A63F', t: '#E2BC5A' });         // extruder knob
    var head = el(gan, 'g', {});
    var hy = 284 - DY * .3; // head front face top
    box(head, 0, 284, 44, 44, .3, .42, dark);
    rect(head, 8, hy + 10, 28, 26, '#E06F2B');
    rect(head, 10, hy + 12, 24, 22, '#16181A');
    for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) rect(head, 13 + i * 7, hy + 15 + j * 6, 4, 3, '#2B3035');
    rect(head, 18, hy + 44, 8, 6, '#8B949A');                                   // heater block
    rect(head, 20, hy + 50, 4, 5, '#D2A63F');                                   // nozzle, tip at hy + 55

    // Filament (spool -> extruder) and Bowden tube (extruder -> head), redrawn as things move
    var fil = el(g, 'path', { fill: 'none', stroke: '#EDEAE0', 'stroke-width': 2 });
    var tube = el(g, 'path', { fill: 'none', stroke: '#16181A', 'stroke-width': 4, 'shape-rendering': 'auto' });

    // Control screen, front right
    box(g, 448, 494, 72, 28, 0, .35, { f: '#2B3035', t: '#23272A' });
    rect(g, 454, 482, 46, 10, '#007B7B'); rect(g, 456, 484, 20, 2, '#7FD1C4');
    rect(g, 506, 484, 8, 6, '#D2A63F');

    // ---------- The part: side profile faces you, dome up ----------
    // Profile: high rounded shoulder on the left, sloping down to a rounded right edge.
    var SH = { drop: .5, lr: .35, lw: .18, rr: .15, rw: .12, c: .08 };
    var H = 56, LAYER = 2.8, START = 28, N = 48, X0 = 262, CW = 2;
    var C = { f: '#E4DFD1', t: '#F4F1E8', in: '#A9A28F', line: '#D3CDBC' };
    function prof(t) {
      var u = Math.max(0, (SH.lw - t) / SH.lw), w = Math.max(0, (t - (1 - SH.rw)) / SH.rw);
      return 1 - SH.drop * t - SH.lr * (1 - Math.sqrt(1 - u * u)) - SH.rr * (1 - Math.sqrt(1 - w * w));
    }
    var F = [], fmax = 0;
    for (i = 0; i < N; i++) { F[i] = prof((i + .5) / N); fmax = Math.max(fmax, F[i]); }
    for (i = 0; i < N; i++) F[i] = Math.round(F[i] / fmax * H);
    // Front and back walls curve inward in the middle (the saddle-shaped footprint).
    function z0(t) { return .3 + SH.c * Math.sin(Math.PI * t); }
    function z1(t) { return .7 - SH.c * Math.sin(Math.PI * t); }
    function drawPart(h) {
      while (part.firstChild) part.removeChild(part.firstChild);
      for (var i = 0; i < N; i++) {
        var top = Math.min(F[i], h); if (top <= 0) continue;
        var t = (i + .5) / N, a = z0(t), b = z1(t), x = X0 + i * CW;
        rect(part, x, 462 - top - DY * b, CW, DY * (b - a), C.t);                          // top face
        if (top < F[i] && i > 2 && i < N - 3) rect(part, x, 462 - top - DY * b + 3, CW, DY * (b - a) - 6, C.in); // still hollow
        rect(part, x, 462 - top - DY * a, CW, top, C.f);                                   // front wall
        for (var k = 4; k < top; k += 4) rect(part, x, 462 - DY * a - k, CW, 1, C.line);    // layer lines
      }
    }

    // Pose: nozzle x, bed offset o (depth units), layer height h. The nozzle stays at depth .3.
    var cur = {}; // last pose, read by the printer sound (sound.js)
    function setPose(h, nx, o) {
      cur = { x: nx, o: o, h: h };
      var dy = 462 - h - DY * .3 - (hy + 55);
      head.setAttribute('transform', 'translate(' + (nx - 22) + ' 0)');
      gan.setAttribute('transform', 'translate(0 ' + dy + ')');
      bed.setAttribute('transform', 'translate(0 ' + (-DY * o) + ')');
      var ex = 193, ey = 272 - DY * .6 + dy, hx = nx, hty = 284 - DY * .42 + dy;
      fil.setAttribute('d', 'M' + (SX - SR + 6) + ' ' + (SY + 16) + ' C' + 200 + ' ' + (SY + 40) + ' ' + ex + ' ' + (ey - 40) + ' ' + ex + ' ' + ey);
      tube.setAttribute('d', 'M' + ex + ' ' + ey + ' C' + ex + ' ' + (ey - 46) + ' ' + hx + ' ' + (hty - 46) + ' ' + hx + ' ' + hty);
    }
    // One layer at height h: trace the outline of every column still taller than h.
    function layerPath(h) {
      var a = -1, b = -1, s, p = [];
      for (var i = 0; i < N; i++) if (F[i] > h) { if (a < 0) a = i; b = i; }
      if (a < 0) return null;
      var ta = (a + .5) / N, tb = (b + .5) / N, xa = X0 + a * CW + 1, xb = X0 + b * CW + 1, t;
      for (s = 0; s <= 6; s++) { t = ta + (tb - ta) * s / 6; p.push([xa + (xb - xa) * s / 6, .3 - z0(t)]); }
      for (s = 1; s <= 3; s++) p.push([xb, .3 - (z0(tb) + (z1(tb) - z0(tb)) * s / 3)]);
      for (s = 1; s <= 6; s++) { t = tb - (tb - ta) * s / 6; p.push([xb - (xb - xa) * s / 6, .3 - z1(t)]); }
      for (s = 1; s <= 2; s++) p.push([xa, .3 - (z1(ta) - (z1(ta) - z0(ta)) * s / 3)]);
      return p;
    }

    var PAUSE = 5000, h, path, idx, resting = 0, spin = 0, n = 0;
    function reset() { h = START; idx = 0; path = layerPath(h); drawPart(h); setPose(h, path[0][0], path[0][1]); }
    reset();
    return {
      tick: function (dt) {
        if (resting > 0) { resting -= dt; if (resting <= 0) reset(); return; }
        if (++n % 4 === 0) { spin = (spin + 345) % 360; spool.setAttribute('transform', 'rotate(' + spin + ' ' + SX + ' ' + SY + ')'); }
        var p = path[idx]; setPose(h, p[0], p[1]); idx++;
        if (idx >= path.length) {
          h += LAYER; drawPart(h); idx = 0; path = layerPath(h);
          if (!path) { resting = PAUSE; setPose(H + 8, 230, -0.2); } // done: lift and park the head
        }
      },
      state: function () { return resting > 0 ? 'Done, resting' : Math.min(100, Math.round(h / H * 100)) + '% printed'; },
      pose: function () { return cur; } // nozzle x and layer height h in scene units, bed offset o in depth units
    };
  };
})();

// Run it in the desk scene. It keeps printing while zoomed into the PC or the book, so its sound
// carries on (muffled). It pauses when the tab is hidden, the room is hidden (portrait phones),
// or motion is turned off in the visitor's settings. Each tick hands the new pose to sound.js.
(function () {
  var R = window.Retro;
  var printer = makePrinter(document.getElementById('printer'));
  var stage = document.getElementById('stage');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  setInterval(function () {
    var running = !reduced.matches && !document.hidden && getComputedStyle(stage).display !== 'none';
    if (running) printer.tick(70);
    if (R.sfx) R.sfx.printer(running ? printer.pose() : null);
  }, 70);
})();
