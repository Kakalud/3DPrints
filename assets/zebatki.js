// Geometria kół zębatych: zarys ewolwentowy (kąt przyporu 20°), wieniec wewnętrzny, listwa i bryły.
// Nie dotyka strony, tylko liczy. Wymiary w mm, kąty w radianach, oś Z w górę, spód na Z = 0.
const Zebatki = (function () {
  const ALPHA = 20 * Math.PI / 180;
  const FOOT = 1.25; // głębokość stopy zęba w modułach
  const inv = (a) => Math.tan(a) - a;
  const polar = (r, a) => [r * Math.cos(a), r * Math.sin(a)];

  // Wymiary w przekroju czołowym. Moduł podajemy normalny, więc zęby skośne pasują do kół ze sklepu.
  function basics(z, mn, beta) {
    const mt = mn / Math.cos(beta);
    const at = Math.atan(Math.tan(ALPHA) / Math.cos(beta));
    const r = mt * z / 2;
    return { mt, at, r, rb: r * Math.cos(at) };
  }

  // Najmniejsza liczba zębów bez podcięcia stopy
  function minTeeth(beta) {
    const { at } = basics(1, 1, beta);
    return 2 * Math.cos(beta) / Math.sin(at) ** 2;
  }

  // Korekcja zębów: małe koło dostaje grubszą stopę kosztem dużego
  function shifts(z1, z2, beta, keepDistance) {
    const zm = minTeeth(beta);
    const need = (z) => Math.max(0, (zm - z) / zm);
    if (z1 + z2 >= 2 * zm) return z1 < z2 ? [need(z1), -need(z1)] : [-need(z2), need(z2)];
    return keepDistance ? [0, 0] : [need(z1), need(z2)];
  }

  // Odległość osi pary kół z korekcją
  function centerDistance(z1, z2, mn, beta, x1, x2) {
    const { mt, at } = basics(1, mn, beta);
    const target = inv(at) + 2 * Math.tan(at) * (x1 + x2) * mn / mt / (z1 + z2);
    let lo = 0.01, hi = 1.2;
    for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (inv(mid) < target) lo = mid; else hi = mid; }
    return mt * (z1 + z2) / 2 * Math.cos(at) / Math.cos(lo);
  }

  // Połowa kąta, jaki zajmuje ząb na promieniu R (bez luzu)
  function halfTooth(g, z, mn, x, R) {
    const aR = Math.acos(Math.min(1, g.rb / R));
    return (Math.PI / 2 + 2 * x * mn / g.mt * Math.tan(g.at)) / z + inv(g.at) - inv(aR);
  }

  // Koło zewnętrzne. o: { z, mn, beta, x, luz, ra } → { points, r, rf, ra }; ząb nr 0 leży na osi X.
  function gear(o) {
    const { z, mn, beta = 0, x = 0, luz = 0 } = o;
    const g = basics(z, mn, beta), r = g.r;
    const rf = r + (x - FOOT) * mn;
    const thin = luz / (4 * r);
    let ra = Math.min(o.ra || Infinity, r + (1 + x) * mn);
    while (2 * ra * (halfTooth(g, z, mn, x, ra) - thin) < 0.3 * mn) ra -= 0.01 * mn; // zbyt ostry wierzchołek
    const corner = Math.PI * g.mt / 4 - FOOT * mn * Math.tan(g.at) + luz / 4;
    // Połowa wrębu: ewolwenta albo ślad naroża narzędzia, które wycina stopę zęba
    const halfGap = (R) => {
      const u = Math.sqrt(Math.max(0, R * R - rf * rf));
      const foot = Math.atan2(u, rf) + (corner - u) / r;
      return R > g.rb ? Math.max(foot, Math.PI / z - halfTooth(g, z, mn, x, R) + thin) : foot;
    };
    const n = 12, flank = [];
    for (let i = 0; i <= n; i++) {
      const R = rf + (ra - rf) * (i / n) ** 2;
      flank.push([R, Math.PI / z - halfGap(R)]);
    }
    const points = [];
    for (let k = 0; k < z; k++) {
      const c = 2 * Math.PI * k / z;
      flank.forEach(([R, a]) => points.push(polar(R, c - a)));
      flank.slice().reverse().forEach(([R, a]) => points.push(polar(R, c + a)));
    }
    return { points, r, rf, ra };
  }

  // Otwór wieńca z zębami do środka. Wrąb nr 0 leży na osi X.
  function ring(o) {
    const { z, mn, beta = 0, x = 0, luz = 0 } = o;
    const g = basics(z, mn, beta), r = g.r;
    const tip = r + (x - 0.8) * mn, root = r + (x + FOOT) * mn;
    const n = 9, flank = [];
    for (let i = 0; i <= n; i++) {
      const R = tip + (root - tip) * i / n;
      flank.push([R, halfTooth(g, z, mn, x, Math.max(R, g.rb)) + luz / (4 * r)]);
    }
    const points = [];
    for (let k = 0; k < z; k++) {
      const c = 2 * Math.PI * k / z;
      flank.forEach(([R, a]) => points.push(polar(R, c - a)));
      flank.slice().reverse().forEach(([R, a]) => points.push(polar(R, c + a)));
    }
    return { points, r, tip, root };
  }

  // Listwa: zęby w górę, linia podziałowa na Y = 0, ząb na X = 0
  function rack(o) {
    const { teeth, mn, beta = 0, luz = 0, body } = o;
    const { mt, at } = basics(1, mn, beta);
    const pitch = Math.PI * mt, half = pitch / 4 - luz / 4, t = Math.tan(at);
    const first = -Math.floor(teeth / 2), left = (first - 0.5) * pitch, right = left + teeth * pitch;
    const points = [[left, -FOOT * mn - body], [right, -FOOT * mn - body], [right, -FOOT * mn]];
    for (let k = teeth - 1; k >= 0; k--) {
      const c = (first + k) * pitch, foot = half + FOOT * mn * t, tip = half - mn * t;
      points.push([c + foot, -FOOT * mn], [c + tip, mn], [c - tip, mn], [c - foot, -FOOT * mn]);
    }
    points.push([left, -FOOT * mn]);
    return { points, pitch, left, right, bottom: -FOOT * mn - body };
  }

  // ---- Proste zarysy ----
  function circle(r, cx = 0, cy = 0, n = Math.max(32, Math.min(120, Math.round(r * 5)))) {
    return Array.from({ length: n }, (_, i) => {
      const p = polar(r, 2 * Math.PI * i / n);
      return [p[0] + cx, p[1] + cy];
    });
  }

  function polygon(sides, flats) {
    return Array.from({ length: sides }, (_, i) => polar(flats / 2 / Math.cos(Math.PI / sides), 2 * Math.PI * (i + 0.5) / sides));
  }

  // Rowek na wpust (przybliżenie PN/DIN 6885: szerokość i głębokość w piaście)
  function keyway(d) {
    const row = [[8, 2, 1], [10, 3, 1.4], [12, 4, 1.8], [17, 5, 2.3], [22, 6, 2.8], [30, 8, 3.3], [38, 10, 3.3], [Infinity, 12, 3.3]].find((k) => d <= k[0]);
    return { width: row[1], depth: row[2] };
  }

  // Otwór na wał: { points, outer (najdalszy punkt), inner (największa okrągła oś, jaka wejdzie) }
  function bore(type, d, luz, flat) {
    const D = d + luz, R = D / 2;
    if (type === 'hex') return { points: polygon(6, D), outer: R / Math.cos(Math.PI / 6), inner: d / 2 };
    if (type === 'square') return { points: polygon(4, D), outer: R * Math.SQRT2, inner: d / 2 };
    if (type === 'd') {
      const at = Math.min(R - 0.05, Math.max(0.2 * d, flat - d / 2) + luz / 2), a = Math.acos(at / R), n = 48;
      return {
        points: Array.from({ length: n + 1 }, (_, i) => polar(R, a + (2 * Math.PI - 2 * a) * i / n)),
        outer: R, inner: at - luz / 2
      };
    }
    if (type === 'key') {
      const k = keyway(d), w = (k.width + luz) / 2, a = Math.asin(w / R), n = 48, top = R + k.depth;
      const points = Array.from({ length: n + 1 }, (_, i) => polar(R, a + (2 * Math.PI - 2 * a) * i / n));
      points.push([top, -w], [top, w]);
      return { points, outer: Math.hypot(top, w), inner: d / 2 };
    }
    return { points: circle(R), outer: R, inner: d / 2 };
  }

  // Okna odchudzające między piastą a wieńcem
  function windows(kind, rIn, rOut, spoke) {
    const out = [], mid = (rIn + rOut) / 2;
    if (kind === 'holes') {
      const rad = (rOut - rIn) / 2;
      const n = Math.min(8, Math.floor(Math.PI / Math.asin(Math.min(1, (rad + spoke / 2) / mid))));
      if (rad < 2.5 || n < 3) return out;
      for (let i = 0; i < n; i++) out.push(circle(rad, ...polar(mid, 2 * Math.PI * (i + 0.5) / n)));
    }
    if (kind === 'spokes') {
      const n = 5, at = (R) => Math.PI / n - Math.asin(Math.min(1, spoke / 2 / R));
      if (rOut - rIn < 6 || at(rIn) * rIn < 2.5) return out;
      const f = Math.min(3, (rOut - rIn) / 3, at(rIn) * rIn / 2);
      for (let i = 0; i < n; i++) {
        const c = 2 * Math.PI * (i + 0.5) / n;
        const P = (R, a) => polar(R, c + a), pts = [];
        const bend = (p, q, s) => { for (let k = 0; k <= 5; k++) { const t = k / 5; pts.push([0, 1].map((j) => (1 - t) ** 2 * p[j] + 2 * t * (1 - t) * q[j] + t * t * s[j])); } };
        const arc = (R, a, b) => { for (let k = 1; k < 10; k++) pts.push(P(R, a + (b - a) * k / 10)); };
        const ao = at(rOut), ai = at(rIn), fo = f / rOut, fi = f / rIn;
        bend(P(rOut - f, -at(rOut - f)), P(rOut, -ao), P(rOut, -ao + fo));
        arc(rOut, -ao + fo, ao - fo);
        bend(P(rOut, ao - fo), P(rOut, ao), P(rOut - f, at(rOut - f)));
        bend(P(rIn + f, at(rIn + f)), P(rIn, ai), P(rIn, ai - fi));
        arc(rIn, ai - fi, -ai + fi);
        bend(P(rIn, -ai + fi), P(rIn, -ai), P(rIn + f, -at(rIn + f)));
        out.push(pts);
      }
    }
    return out;
  }

  // ---- Bryła ----
  const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + (a[0] * b[1] - b[0] * a[1]) / 2; }, 0);
  const ccw = (p) => (area(p) > 0 ? p : p.slice().reverse());
  const cw = (p) => (area(p) < 0 ? p : p.slice().reverse());

  // Przesuwa zarys w głąb materiału; materiał leży po lewej stronie kierunku obiegu
  function inset(p, d) {
    return p.map((b, i) => {
      const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length];
      const n = [[a, b], [b, c]].map(([s, e]) => { const l = Math.hypot(e[0] - s[0], e[1] - s[1]) || 1; return [-(e[1] - s[1]) / l, (e[0] - s[0]) / l]; });
      const m = [n[0][0] + n[1][0], n[0][1] + n[1][1]], len2 = m[0] ** 2 + m[1] ** 2;
      const k = Math.min(2 * d / Math.max(len2, 1e-9), 1.5 * d / Math.sqrt(Math.max(len2, 1e-9)));
      return [b[0] + m[0] * k, b[1] + m[1] * k];
    });
  }

  // Składa zamkniętą siatkę z zarysów ustawionych piętrowo.
  // node: { outline, top, holes: [zarys], children: [node] }; otwór przechodzi od spodu do góry swojego piętra.
  // opt: { chamfer, levels: [z…], warp(punkt, z), warpHoles } – warp skręca zarys z zębami.
  function solid(node, opt = {}) {
    const triangles = [], c = opt.chamfer || 0;
    const straight = (p) => p;
    const cap = (outline, holes, z, up) => {
      const loops = [outline, ...holes], flat = [].concat(...loops);
      const v = loops.map((l) => l.map((p) => new THREE.Vector2(p[0], p[1])));
      const faces = THREE.ShapeUtils.triangulateShape(v[0], v.slice(1));
      const sum = faces.reduce((s, f) => s + area(f.map((i) => flat[i])), 0);
      faces.forEach((f) => {
        const t = f.map((i) => [flat[i][0], flat[i][1], z]);
        triangles.push((sum > 0) === up ? t : t.reverse());
      });
    };
    const wall = (rings) => {
      for (let i = 0; i + 1 < rings.length; i++) {
        const [a, za] = rings[i], [b, zb] = rings[i + 1];
        a.forEach((p, k) => {
          const n = (k + 1) % a.length;
          const A = [...p, za], B = [...a[n], za], C = [...b[n], zb], D = [...b[k], zb];
          triangles.push([A, B, C], [A, C, D]);
        });
      }
    };
    const at = (p, z, warp) => p.map((q) => warp(q, z));
    // Piony ścian: na samym dole zarys jest lekko cofnięty, żeby rozlana pierwsza warstwa nie blokowała zębów
    const rise = (p, z0, z1, warp) => {
      const zs = [z0];
      if (z0 === 0 && c) zs.push(c);
      if (warp !== straight) opt.levels.filter((z) => z > zs[zs.length - 1] + 1e-6 && z < z1 - 1e-6).forEach((z) => zs.push(z));
      zs.push(z1);
      return zs.map((z) => [at(z === 0 && c ? inset(p, c) : p, z, warp), z]);
    };
    const bottomHoles = [];
    const build = (n, z0, root) => {
      const holes = (n.holes || []).map(cw), kids = n.children || [];
      const warpOut = root && opt.warp && !opt.warpHoles ? opt.warp : straight;
      const warpIn = root && opt.warp && opt.warpHoles ? opt.warp : straight;
      const outer = ccw(n.outline);
      const side = rise(outer, z0, n.top, warpOut);
      wall(side);
      const tops = holes.map((h) => {
        const r = rise(h, 0, n.top, warpIn);
        wall(r);
        bottomHoles.push(r[0][0]);
        return r[r.length - 1][0];
      });
      cap(side[side.length - 1][0], [...tops, ...kids.map((k) => cw(k.outline))], n.top, true);
      kids.forEach((k) => build(k, n.top, false));
      return side[0][0];
    };
    const base = build(node, 0, true);
    cap(base, bottomHoles, 0, false);
    return triangles;
  }

  // Przesunięcie zębów wzdłuż obwodu na wysokości z: skośne albo daszkowe
  function lean(kind, beta, h, sign) {
    if (kind === 'straight') return null;
    const t = Math.tan(beta) * sign;
    return kind === 'helical' ? (z) => z * t : (z) => Math.min(z, h - z) * t;
  }

  function levels(kind, beta, h, r) {
    const step = Math.min(4 * Math.PI / 180, Math.sqrt(8 * 0.03 / r));
    const n = 2 * Math.max(1, Math.ceil(h * Math.tan(beta) / r / step / 2));
    return Array.from({ length: n + 1 }, (_, i) => h * i / n);
  }

  const twist = (shift, r) => shift && ((p, z) => {
    const a = shift(z) / r, c = Math.cos(a), s = Math.sin(a);
    return [p[0] * c - p[1] * s, p[0] * s + p[1] * c];
  });
  const shear = (shift) => shift && ((p, z) => [p[0] + shift(z), p[1]]);

  return { basics, minTeeth, shifts, centerDistance, gear, ring, rack, circle, polygon, bore, keyway, windows, solid, lean, levels, twist, shear };
})();
if (typeof module !== 'undefined') module.exports = Zebatki;
