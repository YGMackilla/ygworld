/* Page 09, part 4: the eye. Finds the printed page in a camera picture and says exactly where it lies, in 3D.
   No library and no server: the picture never leaves the phone.
   1. find: the three square eyes of the QR code by their 1:1:3:1:1 stripes, then every one of its 841 cells has to agree. The code that opened the page is the anchor.
   2. hold: about fifty small patches of the page's own artwork are looked up again in every frame, and the pose that explains them best wins. A hand over part of the page only hides some.
   3. ink: the blank area is straightened out, evened out for shadow, and whatever is darker than the paper around it is ink.
   Page: millimetres, x right, y down. Camera: x right, y down, z away. A pose is [R (9, row by row), t (3)] with p_cam = R p_page + t. */
(function () {
  'use strict';
  const G = typeof window !== 'undefined' ? window : globalThis, N9 = G.N9 = G.N9 || {}, E = N9.Eye = {};

  /* ---------- Small maths ---------- */
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const mul = (A, B) => { const C = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]; return C; };
  // Rotation from a small turn vector.
  const turn = w => { const a = Math.hypot(w[0], w[1], w[2]); if (a < 1e-12) return [1, -w[2], w[1], w[2], 1, -w[0], -w[1], w[0], 1]; const k = [w[0] / a, w[1] / a, w[2] / a], s = Math.sin(a), c = Math.cos(a), t = 1 - c; return [c + k[0] * k[0] * t, k[0] * k[1] * t - k[2] * s, k[0] * k[2] * t + k[1] * s, k[1] * k[0] * t + k[2] * s, c + k[1] * k[1] * t, k[1] * k[2] * t - k[0] * s, k[2] * k[0] * t - k[1] * s, k[2] * k[1] * t + k[0] * s, c + k[2] * k[2] * t]; };
  // Solve A x = b, n small, symmetric positive. A is overwritten.
  const chol = (A, b, n) => { for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = A[i * n + j]; for (let k = 0; k < j; k++) s -= A[i * n + k] * A[j * n + k]; if (i === j) { if (s <= 1e-12) return null; A[i * n + i] = Math.sqrt(s); } else A[i * n + j] = s / A[j * n + j]; } const x = b.slice(); for (let i = 0; i < n; i++) { for (let k = 0; k < i; k++) x[i] -= A[i * n + k] * x[k]; x[i] /= A[i * n + i]; } for (let i = n - 1; i >= 0; i--) { for (let k = i + 1; k < n; k++) x[i] -= A[k * n + i] * x[k]; x[i] /= A[i * n + i]; } return x; };
  // Flat-to-flat mapping through four or more point pairs.
  E.homography = (src, dst) => {
    const n = src.length; let mx = 0, my = 0, ms = 0; for (const p of src) { mx += p[0] / n; my += p[1] / n; } for (const p of src) ms += Math.hypot(p[0] - mx, p[1] - my) / n; let ux = 0, uy = 0, us = 0; for (const p of dst) { ux += p[0] / n; uy += p[1] / n; } for (const p of dst) us += Math.hypot(p[0] - ux, p[1] - uy) / n;
    const A = new Array(64).fill(0), b = new Array(8).fill(0); for (let i = 0; i < n; i++) { const X = (src[i][0] - mx) / ms, Y = (src[i][1] - my) / ms, u = (dst[i][0] - ux) / us, v = (dst[i][1] - uy) / us; for (const [r, y] of [[[X, Y, 1, 0, 0, 0, -u * X, -u * Y], u], [[0, 0, 0, X, Y, 1, -v * X, -v * Y], v]]) for (let j = 0; j < 8; j++) { b[j] += r[j] * y; for (let k = 0; k <= j; k++) A[j * 8 + k] += r[j] * r[k]; } }
    for (let j = 0; j < 8; j++) A[j * 8 + j] += 1e-9; const h = chol(A, b, 8); if (!h) return null; const N = [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1], D = [us, 0, ux, 0, us, uy, 0, 0, 1], S = [1 / ms, 0, -mx / ms, 0, 1 / ms, -my / ms, 0, 0, 1], H = mul(mul(D, N), S), k = 1 / H[8]; return H.map(v => v * k);
  };
  // The same, dropping points that do not go along with the rest.
  E.fitH = (X, U) => { let a = X, b = U, H = null, err = 0; for (let i = 0; i < 5; i++) { H = E.homography(a, b); if (!H) return null; const e = X.map((p, k) => { const m = E.map(H, p[0], p[1]); return Math.hypot(m[0] - U[k][0], m[1] - U[k][1]); }); err = e.slice().sort((x, y) => x - y)[e.length >> 1]; const lim = Math.max(.7, 3.2 * err), keep = e.map(v => v < lim); a = X.filter((_, k) => keep[k]); b = U.filter((_, k) => keep[k]); if (a.length < 8) return null; } return { H, X: a, U: b, err }; };
  E.map = (H, x, y) => { const w = H[6] * x + H[7] * y + H[8]; return [(H[0] * x + H[1] * y + H[2]) / w, (H[3] * x + H[4] * y + H[5]) / w]; };
  // The mapping a pose makes of the page, in pixels. c: { f, cx, cy }.
  E.pageH = (P, c) => { const R = P.R, t = P.t; return [c.f * R[0] + c.cx * R[6], c.f * R[1] + c.cx * R[7], c.f * t[0] + c.cx * t[2], c.f * R[3] + c.cy * R[6], c.f * R[4] + c.cy * R[7], c.f * t[1] + c.cy * t[2], R[6], R[7], t[2]]; };
  E.poseOf = (H, c) => {
    const a = [(H[0] - c.cx * H[6]) / c.f, (H[3] - c.cy * H[6]) / c.f, H[6]], b = [(H[1] - c.cx * H[7]) / c.f, (H[4] - c.cy * H[7]) / c.f, H[7]], d = [(H[2] - c.cx * H[8]) / c.f, (H[5] - c.cy * H[8]) / c.f, H[8]];
    let s = 2 / (Math.hypot(...a) + Math.hypot(...b)); if (d[2] < 0) s = -s; const r1 = a.map(v => v * s), r2 = b.map(v => v * s), n = norm(cross(r1, r2)), m = norm([r1[0] + r2[0], r1[1] + r2[1], r1[2] + r2[2]]), q = norm(cross(n, m)), h = Math.SQRT1_2, x = [h * (m[0] - q[0]), h * (m[1] - q[1]), h * (m[2] - q[2])], y = [h * (m[0] + q[0]), h * (m[1] + q[1]), h * (m[2] + q[2])];
    return { R: [x[0], y[0], n[0], x[1], y[1], n[1], x[2], y[2], n[2]], t: d.map(v => v * s) };
  };
  // Best pose for page points X and where they were seen U. wide: how far off (px) a point may be at the start, 0 = trust them all. Outliers fade out. Returns { P, err (px, typical), good }.
  E.solve = (P, X, U, c, its, wide) => {
    const n = X.length, e = new Float64Array(n), A = new Float64Array(36), J = new Float64Array(12); let R = P.R.slice(), t = P.t.slice(), s = 1, lam = 1e-4, good = 0;
    const at = (R, t, i) => { const x = X[i][0], y = X[i][1], a = R[0] * x + R[1] * y, b = R[3] * x + R[4] * y, d = R[6] * x + R[7] * y, z = d + t[2]; return [a, b, d, z, U[i][0] - (c.f * (a + t[0]) / z + c.cx), U[i][1] - (c.f * (b + t[1]) / z + c.cy)]; };
    const measure = (R, t) => { for (let i = 0; i < n; i++) { const q = at(R, t, i); e[i] = q[3] > 0 ? Math.hypot(q[4], q[5]) : 1e4; } }, cost = lim => { let k = 0; for (let i = 0; i < n; i++) if (!wide) k += e[i] * e[i]; else { const v = Math.min(1, e[i] / lim), w = 1 - v * v; k += 1 - w * w * w; } return k; }, mid = () => Float64Array.from(e).sort()[n >> 1];
    measure(R, t);
    for (let it = 0; it < its; it++) {
      if (it < 3 || it % 2 === 0) s = Math.max(.35, Math.min(it < 2 && wide ? wide : 1e9, 1.48 * mid())); const lim = 3.6 * s, g = new Array(6).fill(0), k0 = cost(lim); A.fill(0); good = 0;
      for (let i = 0; i < n; i++) {
        if (wide && e[i] > lim) continue; good++; const v0 = 1 - (e[i] / lim) ** 2, w = wide ? v0 * v0 : 1, [a, b, d, z, ex, ey] = at(R, t, i), k = c.f / z, u = (a + t[0]) / z, v = (b + t[1]) / z;
        J[0] = -u * b * k; J[1] = (d + u * a) * k; J[2] = -b * k; J[3] = k; J[4] = 0; J[5] = -u * k; J[6] = (-d - v * b) * k; J[7] = v * a * k; J[8] = a * k; J[9] = 0; J[10] = k; J[11] = -v * k;
        for (let j = 0; j < 6; j++) { g[j] += w * (J[j] * ex + J[6 + j] * ey); for (let l = 0; l <= j; l++) A[j * 6 + l] += w * (J[j] * J[l] + J[6 + j] * J[6 + l]); }
      }
      if (good < 4) return null; let done = false, went = false;
      for (let tr = 0; tr < 6; tr++) { const B = Float64Array.from(A); for (let j = 0; j < 6; j++) B[j * 7] *= 1 + lam; const d = chol(B, g, 6); if (!d) { lam = Math.max(1e-6, lam * 10); continue; } const R1 = mul(turn(d), R), t1 = [t[0] + d[3], t[1] + d[4], t[2] + d[5]]; if (t1[2] > 0) { measure(R1, t1); if (cost(lim) <= k0) { R = R1; t = t1; lam = Math.max(1e-7, lam * .2); went = true; done = Math.hypot(d[0], d[1], d[2]) < 2e-5 && Math.hypot(d[3], d[4], d[5]) < 2e-5 * t[2]; break; } } lam = Math.max(1e-6, lam * 10); }
      if (!went) { measure(R, t); break; } if (done && it > 2) break;
    }
    measure(R, t); const err = mid(); good = 0; for (let i = 0; i < n; i++) if (e[i] < Math.max(1.6, 5.3 * err)) good++;
    const o = norm([R[0], R[3], R[6]]), y0 = [R[1], R[4], R[7]], k = dot(o, y0), y1 = norm([y0[0] - k * o[0], y0[1] - k * o[1], y0[2] - k * o[2]]), z1 = cross(o, y1);
    return { P: { R: [o[0], y1[0], z1[0], o[1], y1[1], z1[1], o[2], y1[2], z1[2]], t }, err, good, e };
  };
  // A flat page seen from far away has a twin that tilts the other way and looks almost the same.
  E.twin = P => { const n = [P.R[2], P.R[5], P.R[8]], v = norm(P.t), k = 2 * dot(v, n), m = [k * v[0] - n[0], k * v[1] - n[1], k * v[2] - n[2]], ax = cross(n, m), s = Math.hypot(...ax), a = Math.atan2(s, dot(n, m)); return s < 1e-6 ? P : { R: mul(turn(ax.map(q => q / s * a)), P.R), t: P.t.slice() }; };

  /* ---------- Pictures ---------- */
  E.half = (g, w, h, o) => { const W = w >> 1, H = h >> 1, d = o && o.length === W * H ? o : new Uint8Array(W * H); for (let y = 0, k = 0; y < H; y++) for (let x = 0, i = y * 2 * w; x < W; x++, k++, i += 2) d[k] = (g[i] + g[i + 1] + g[i + w] + g[i + w + 1] + 2) >> 2; return d; };
  // From camera colours to one grey: mostly green, where black on lime and black on paper both stand out.
  E.grey = (rgba, n, o) => { const g = o && o.length === n ? o : new Uint8Array(n); for (let i = 0, j = 0; i < n; i++, j += 4) g[i] = (rgba[j] * 3 + rgba[j + 1] * 12 + rgba[j + 2]) >> 4; return g; };
  const smp = (g, w, h, x, y) => { if (!(x >= 0 && y >= 0 && x < w - 1 && y < h - 1)) return -1; const i = x | 0, j = y | 0, u = x - i, v = y - j, o = j * w + i; return (g[o] * (1 - u) + g[o + 1] * u) * (1 - v) + (g[o + w] * (1 - u) + g[o + w + 1] * u) * v; };

  /* ---------- 1. Find ---------- */
  E.finders = function (g, w, h) {
    // Halfway between the darkest and the brightest nearby, in 16 px tiles.
    const B = 16, bw = Math.ceil(w / B), bh = Math.ceil(h / B), lo = new Uint8Array(bw * bh).fill(255), hi = new Uint8Array(bw * bh), mid = new Uint8Array(bw * bh);
    for (let y = 0; y < h; y += 2) { const r = ((y / B) | 0) * bw, o = y * w; for (let x = 0; x < w; x += 2) { const b = r + ((x / B) | 0), v = g[o + x]; if (v < lo[b]) lo[b] = v; if (v > hi[b]) hi[b] = v; } }
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { let a = 255, b = 0; for (let j = Math.max(0, y - 2); j <= Math.min(bh - 1, y + 2); j++) for (let i = Math.max(0, x - 2); i <= Math.min(bw - 1, x + 2); i++) { const o = j * bw + i; if (lo[o] < a) a = lo[o]; if (hi[o] > b) b = hi[o]; } mid[y * bw + x] = b - a < 34 ? 0 : (a + b) >> 1; }
    E.finders.mid = mid; E.finders.bw = bw; const dark = (x, y) => g[y * w + x] < mid[((y / B) | 0) * bw + ((x / B) | 0)], C = [], run = new Int32Array(5);
    const fits = r => { const m = (r[0] + r[1] + r[2] + r[3] + r[4]) / 7, t = m < 3 ? .5 + m * .5 : m * .6; return m > 1.1 && Math.abs(r[0] - m) < t && Math.abs(r[1] - m) < t && Math.abs(r[2] - 3 * m) < 2.2 * t && Math.abs(r[3] - m) < t && Math.abs(r[4] - m) < t ? m : 0; };
    // Walk out from a middle along one direction and read the five stripes.
    const probe = (x, y, dx, dy, far) => { const r = [0, 0, 0, 0, 0]; const walk = s => { let X = x, Y = y, k = 2, n = 0, i = 0; for (;;) { X += dx * s; Y += dy * s; if (X < 0 || Y < 0 || X >= w || Y >= h || ++i > far) return k === (s > 0 ? 4 : 0) ? n : -1; const d = dark(X, Y), want = k % 2 === 0; if (d !== want) { if (k === (s > 0 ? 4 : 0)) return n; k += s > 0 ? 1 : -1; } r[k]++; n++; } }; if (!dark(x, y)) return null; r[2] = 1; const a = walk(1), b = walk(-1); if (a < 0 || b < 0) return null; const m = fits(r); if (!m) return null; return { m, c: ((a - r[4] - r[3]) - (b - r[0] - r[1])) / 2 }; };
    for (let y = 2; y < h; y += 2) {
      let k = 0, n = 0, was = dark(0, y); run.fill(0);
      for (let x = 0; x <= w; x++) {
        const d = x < w && dark(x, y); if (d === was && x < w) { n++; continue; }
        run[0] = run[1]; run[1] = run[2]; run[2] = run[3]; run[3] = run[4]; run[4] = n; k++;
        if (was && k > 4 && fits(run)) {
          let cx = Math.round(x - run[4] - run[3] - run[2] / 2 - .5), cy = y; const far = n * 14 + 20, v = probe(cx, cy, 0, 1, far); if (v) { cy = Math.round(cy + v.c); const q = cy >= 0 && cy < h && probe(cx, cy, 1, 0, far); if (q) { const X = cx + q.c, m = (v.m + q.m) / 2; { let near = null; for (const c of C) if (Math.hypot(c.x - X, c.y - cy) < 2.5 * Math.max(m, c.m)) near = c; if (near) { near.x = (near.x * near.n + X) / (near.n + 1); near.y = (near.y * near.n + cy) / (near.n + 1); near.m = (near.m * near.n + m) / (near.n + 1); near.v = (near.v * near.n + v.m) / (near.n + 1); near.n++; } else C.push({ x: X, y: cy, m, v: v.m, n: 1 }); } } }
        }
        was = d; n = 1;
      }
    }
    const sure = c => Math.min(1, c.n / Math.max(1, 1.3 * c.v)) + .02 * c.m; return C.sort((a, b) => sure(b) - sure(a)).slice(0, 36);
  };
  // How many of the code's cells agree. H maps cells to pixels.
  E.agree = function (g, w, h, H, M) {
    const S = M.length, v = new Float32Array(S * S); let a = 0, an = 0, b = 0, bn = 0; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const p = E.map(H, x + .5, y + .5), q = smp(g, w, h, p[0] - .5, p[1] - .5); if (q < 0) return 0; v[y * S + x] = q; if (M[y][x]) { a += q; an++; } else { b += q; bn++; } }
    a /= an; b /= bn; if (b - a < 16) return 0; const mid = (a + b) / 2; let ok = 0; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if ((v[y * S + x] < mid) === !!M[y][x]) ok++; return ok / (S * S);
  };
  // codes: [{ M }]. Returns { code, H (cells to pixels), score } or null.
  E.find = function (g, w, h, codes) {
    const C = E.finders(g, w, h); let best = null; E.seen = C.length; const F = E.finders, mid = p => F.mid[((p[1] / 16) | 0) * F.bw + ((p[0] / 16) | 0)];
    for (let i = 0; i < C.length; i++) for (let j = 0; j < C.length; j++) for (let k = j + 1; k < C.length; k++) {
      if (i === j || i === k) continue; const A = C[i]; let B = C[j], D = C[k]; const m = (A.m + B.m + D.m) / 3; if (Math.max(A.m, B.m, D.m) > 1.9 * Math.min(A.m, B.m, D.m)) continue;
      let ax = B.x - A.x, ay = B.y - A.y, bx = D.x - A.x, by = D.y - A.y, cr = ax * by - ay * bx; if (cr < 0) { [B, D] = [D, B];[ax, ay, bx, by] = [bx, by, ax, ay]; cr = -cr; }
      const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by), sn = cr / (la * lb); if (sn < .4 || la > 3.4 * lb || lb > 3.4 * la) continue;
      for (let ci = 0; ci < codes.length; ci++) {
        const M = codes[ci].M, S = M.length, q = S - 7; if (la / q < m * .35 || la / q > m * 2.2) continue;
        // From close by and at a slant the far side of the code is smaller than the near side. How much smaller each eye looks says how much further away it is; second try: a flat view.
        const wb = Math.pow(A.m / B.m, 2 / 3), wd = Math.pow(A.m / D.m, 2 / 3); for (const [Wb, Wd] of Math.abs(wb - 1) + Math.abs(wd - 1) > .04 ? [[wb, wd], [1, 1]] : [[1, 1]]) {
        const at = (u, v) => { u /= q; v /= q; const z = 1 + (Wb - 1) * u + (Wd - 1) * v; return [(A.x + (Wb * B.x - A.x) * u + (Wd * D.x - A.x) * v) / z, (A.y + (Wb * B.y - A.y) * u + (Wd * D.y - A.y) * v) / z]; };
        // Cheap test first: do all three eyes look like eyes along these directions?
        let ok = 0; for (const [U, V] of [[0, 0], [q, 0], [0, q]]) for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) { const p = at(U + u, V + v), z = smp(g, w, h, p[0], p[1]), k = Math.max(Math.abs(u), Math.abs(v)); if (z >= 0 && (z < mid(p)) === (k !== 2)) ok++; } if (ok < 112) continue;
        // Flat guess for the small fourth square, then look for it: black, white ring, black ring.
        const a0 = S - 6.5 - 3.5; let top = -1, P = null; const R = 5, st = .34;
        for (let y = -R; y <= R; y += st) for (let x = -R; x <= R; x += st) { let s = 0, n = 0; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const p = at(a0 + x + u, a0 + y + v), z = smp(g, w, h, p[0], p[1]); if (z < 0) { n = 0; break; } const dk = Math.max(Math.abs(u), Math.abs(v)) !== 1; s += dk ? -z / 17 : z / 8; n++; } if (n && s > top) { top = s; P = at(a0 + x, a0 + y); } }
        const src = [[3.5, 3.5], [S - 3.5, 3.5], [3.5, S - 3.5]], dst = [[A.x + .5, A.y + .5], [B.x + .5, B.y + .5], [D.x + .5, D.y + .5]], far = at(q, q), tries = [E.homography([...src, [S - 3.5, S - 3.5]], [...dst, [far[0] + .5, far[1] + .5]])]; if (P) tries.unshift(E.homography([...src, [S - 6.5, S - 6.5]], [...dst, [P[0] + .5, P[1] + .5]]));
        for (const H of tries) { if (!H) continue; const s = E.agree(g, w, h, H, M); if (s > (best ? best.score : .8)) best = { code: ci, H, score: s }; }
        if (best && best.score > .96) break; }
      }
      if (best && best.score > .96) return best;
    }
    return best;
  };

  /* ---------- 2. Hold ---------- */
  /* page: { w, h (mm), art: Uint8Array grey, aw, ah, qr: { x, y, size, M }, draw: { x, y, w, h } }. Picks the patches worth looking for: corners in the artwork, spread out. */
  E.prepare = function (page, want) {
    const A = page.art, w = page.aw, h = page.ah, s = w / page.w, c = [], r = Math.round(2.6 * s); page.s = s;
    const gx = new Float32Array(w * h), gy = new Float32Array(w * h); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const o = y * w + x; gx[o] = A[o + 1] - A[o - 1]; gy[o] = A[o + w] - A[o - w]; }
    for (let y = r + 2; y < h - r - 2; y += 2) for (let x = r + 2; x < w - r - 2; x += 2) { const X = x / s, Y = y / s, d = page.draw; if (d && X > d.x - 3 && X < d.x + d.w + 3 && Y > d.y - 3 && Y < d.y + d.h + 3) continue; let a = 0, b = 0, e = 0; for (let j = -r; j <= r; j += 2) for (let i = -r; i <= r; i += 2) { const o = (y + j) * w + x + i; a += gx[o] * gx[o]; b += gy[o] * gy[o]; e += gx[o] * gy[o]; } const q = (a + b) / 2 - Math.hypot((a - b) / 2, e); if (q > 0) c.push([q, X, Y]); }
    c.sort((a, b) => b[0] - a[0]); const out = [], max = c.length ? c[0][0] : 0; want = want || 56;
    for (let gap = 26; gap >= 6 && out.length < want; gap *= .72) for (const p of c) { if (out.length >= want) break; if (p[0] < max * .02) break; if (out.every(q => Math.hypot(q[0] - p[1], q[1] - p[2]) >= gap)) out.push([p[1], p[2]]); }
    page.spots = out; const q = page.qr; page.inner = []; for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) page.inner.push([q.x + q.size * (x + .5) / 6, q.y + q.size * (y + .5) / 6]); return page;
  };
  const K = 5, NP = (2 * K + 1) ** 2, tp = new Float32Array(NP);
  // Look for one patch near where the pose says it should be. Returns [u, v, likeness] or null. lv: picture size, 1 or .5.
  function look(g, w, h, page, H, X, Y, lv, rad) {
    const o = E.map(H, X, Y), e = .5, a = E.map(H, X + e, Y), b = E.map(H, X, Y + e), ax = (a[0] - o[0]) / e * lv, ay = (a[1] - o[1]) / e * lv, bx = (b[0] - o[0]) / e * lv, by = (b[1] - o[1]) / e * lv, det = ax * by - ay * bx; if (Math.abs(det) < .02) return null;
    const ux = o[0] * lv - .5, uy = o[1] * lv - .5, cx = Math.round(ux), cy = Math.round(uy); if (cx < K + rad + 1 || cy < K + rad + 1 || cx > w - K - rad - 2 || cy > h - K - rad - 2) return null;
    const A = page.art, aw = page.aw, ah = page.ah, s = page.s, ia = by / det, ib = -bx / det, ic = -ay / det, id = ax / det, fx = cx - ux, fy = cy - uy; let k = 0, m = 0, q = 0;
    // One camera pixel can cover several artwork pixels: average a few.
    const foot = Math.max(Math.hypot(ia, ic), Math.hypot(ib, id)) * s, ns = foot > 1.7 ? 2 : 1;
    for (let j = -K; j <= K; j++) for (let i = -K; i <= K; i++) { let v = 0; for (let n = 0; n < ns * ns; n++) { const di = i + fx + (ns > 1 ? (n & 1 ? .25 : -.25) : 0), dj = j + fy + (ns > 1 ? (n & 2 ? .25 : -.25) : 0), z = smp(A, aw, ah, (X + ia * di + ib * dj) * s - .5, (Y + ic * di + id * dj) * s - .5); v += z < 0 ? 255 : z; } v /= ns * ns; tp[k++] = v; m += v; q += v * v; }
    m /= NP; const sd = Math.sqrt(q / NP - m * m); if (sd < 9) return null; for (let i = 0; i < NP; i++) tp[i] = (tp[i] - m) / (sd * NP);
    let best = -1, bx0 = 0, by0 = 0; const W = 2 * rad + 1, sc = look.sc && look.sc.length >= W * W ? look.sc : (look.sc = new Float32Array(W * W));
    for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) { let sm = 0, sq = 0, sx = 0, n = 0; for (let j = -K; j <= K; j++) { let p = (cy + dy + j) * w + cx + dx - K; for (let i = 0; i < 2 * K + 1; i++, p++, n++) { const v = g[p]; sm += v; sq += v * v; sx += v * tp[n]; } } const mv = sm / NP, vr = sq / NP - mv * mv, r = vr > 12 ? sx / Math.sqrt(vr) : 0; sc[(dy + rad) * W + dx + rad] = r; if (r > best) { best = r; bx0 = dx; by0 = dy; } }
    if (best < .55 || Math.abs(bx0) === rad || Math.abs(by0) === rad) return null; const i0 = (by0 + rad) * W + bx0 + rad, sub = (l, c0, r) => { const d = l - 2 * c0 + r; return d < -1e-6 ? Math.max(-.5, Math.min(.5, .5 * (l - r) / d)) : 0; };
    return [(cx + bx0 + sub(sc[i0 - 1], best, sc[i0 + 1]) + .5) / lv, (cy + by0 + sub(sc[i0 - W], best, sc[i0 + W]) + .5) / lv, best];
  }
  E.look = look;

  // The lens is unknown. A tilted page gives it away: its two sides must come out square and equally long. b says how much this view can tell.
  function lensOf(H, c) { const a = H[0] - c.cx * H[6], d = H[3] - c.cy * H[6], b = H[1] - c.cx * H[7], e = H[4] - c.cy * H[7], n = 1 / Math.sqrt(a * a + d * d + b * b + e * e), L = Math.max(c.cx, c.cy) * 2, p = H[6] * n * L, q = H[7] * n * L, a1 = (a * b + d * e) * n * n, b1 = p * q, a2 = (a * a + d * d - b * b - e * e) * n * n, b2 = p * p - q * q, A = -(a1 * b1 + a2 * b2), B = b1 * b1 + b2 * b2; return B > 0 ? { f: Math.sqrt(Math.max(.2, A / B)) * L, a: A, b: B } : null; }

  /* One camera's worth of state. step(grey, w, h) each frame. */
  E.Tracker = function (pages, o) {
    const T = { P: null, page: null, miss: 0, f: 0, ok: false, err: 0, good: 0, found: 0, sumAB: 0, sumBB: 0, prev: null, vel: null }; o = o || {}; let half = null; pages.forEach(p => { if (!p.spots) E.prepare(p); });
    const refine = (P, page, g, w, h, c, list) => {   // list: [level, radius, spots]
      let r = null; for (const [lv, rad, spots] of list) { const H = E.pageH(P, c), X = [], U = [], G = lv < 1 ? half : g, W = lv < 1 ? w >> 1 : w, Hh = lv < 1 ? h >> 1 : h; let sum = 0; for (const s of spots) { const q = look(G, W, Hh, page, H, s[0], s[1], lv, rad); if (q) { X.push(s); U.push(q); sum += q[2]; } } if (X.length < 6) return null; r = E.solve(P, X, U, c, 9, lv < 1 ? 5 : 3); if (!r || r.good < 6) return null; P = r.P; r.X = X; r.U = U; r.like = sum / X.length; } return r;
    };
    T.step = function (g, w, h) {
      if (!T.f || T.w !== w || T.h !== h) { T.f = T.f && T.w ? T.f * Math.max(w, h) / Math.max(T.w, T.h) : (o.f || .75) * Math.max(w, h); T.w = w; T.h = h; T.P = null; } half = E.half(g, w, h, half); const c = T.c = { f: T.f, cx: w / 2, cy: h / 2 }; let r = null;
      if (T.P) {
        // Where the hand was heading, half trusted.
        let P = T.P; if (T.vel && !T.miss) P = { R: mul(turn(T.vel.w.map(v => v * .7)), P.R), t: P.t.map((v, i) => v + T.vel.t[i] * .7) };
        const pg = T.page, far = pg.spots.filter((s, i) => i % 2 === 0); r = refine(P, pg, g, w, h, c, [[.5, 7, far], [1, 4, pg.spots], [1, 2, pg.spots]]) || refine(T.P, pg, g, w, h, c, [[.5, 11, pg.spots], [1, 4, pg.spots], [1, 2, pg.spots]]);
        if (r && (r.good < 10 || r.good < r.X.length * .45 || r.like < .62)) r = null;
        if (!r && ++T.miss > (o.keep || 3)) { T.P = null; T.vel = null; T.ok = false; }
      }
      if (!T.P) {
        const q = E.find(g, w, h, pages.map(p => p.qr)); T.score = q ? q.score : 0;
        if (q) {
          const pg = pages[q.code], S = pg.qr.M.length, k = pg.qr.size / S, X = [], U = []; for (let y = 0; y <= S; y += S / 4) for (let x = 0; x <= S; x += S / 4) { X.push([pg.qr.x + x * k, pg.qr.y + y * k]); U.push(E.map(q.H, x, y)); } let H = E.homography(X, U), best = null; T.age = 0;
          // From the code outwards, as a flat-to-flat mapping, so an unknown lens cannot spoil it: each wider ring of patches steadies the next.
          const mx = pg.qr.x + pg.qr.size / 2, my = pg.qr.y + pg.qr.size / 2, by = pg.spots.slice().sort((a, b) => Math.hypot(a[0] - mx, a[1] - my) - Math.hypot(b[0] - mx, b[1] - my)), N = by.length; let fit = null, seen = 0;
          for (const [part, lv, rad] of [[0, 1, 4], [0, 1, 3], [0, 1, 2], [.3, 1, 5], [.5, 1, 6], [.72, .5, 6], [1, .5, 7], [1, 1, 4], [1, 1, 2]]) {
            if (!H) break; const a = [], b = [], im = lv < 1 ? half : g, W = lv < 1 ? w >> 1 : w, Hh = lv < 1 ? h >> 1 : h; seen = 0; let like = 0; for (const s of part ? by.slice(0, Math.round(N * part)).concat(pg.inner.filter((_, i) => i % 3 === 0)) : pg.inner) { const o = E.map(H, s[0], s[1]); if (o[0] > 14 && o[1] > 14 && o[0] < w - 14 && o[1] < h - 14) seen++; const m = look(im, W, Hh, pg, H, s[0], s[1], lv, rad); if (m) { a.push(s); b.push(m); like += m[2]; } }
            if (a.length < 10) { H = null; break; } fit = E.fitH(a, b); if (!fit) { H = null; break; } fit.like = like / a.length; H = fit.H;
          }
          if (H && fit && fit.X.length >= 14 && fit.X.length > seen * .45 && fit.err < 1.2) {
            const L = Math.max(w, h), k = lensOf(H, c); if (k && k.b > .004) { const q = Math.max(.6, Math.min(1.3, k.f / L)), u = k.b / (k.b + .015); T.f *= Math.pow(q * L / T.f, u); c.f = T.f; T.sumAB = k.a; T.sumBB = k.b; }
            for (const P0 of [E.poseOf(H, c), E.twin(E.poseOf(H, c))]) { const a = E.solve(P0, fit.X, fit.U, c, 30, 0); if (a && (!best || a.err < best.err)) { best = a; best.X = fit.X; best.U = fit.U; best.like = fit.like; } }
          }
          if (best) { r = best; T.page = pg; T.vel = null; T.found++; }
        }
      }
      if (r) {
        if (T.P && !T.miss) { const D = mul(r.P.R, [T.P.R[0], T.P.R[3], T.P.R[6], T.P.R[1], T.P.R[4], T.P.R[7], T.P.R[2], T.P.R[5], T.P.R[8]]); T.vel = { w: [(D[7] - D[5]) / 2, (D[2] - D[6]) / 2, (D[3] - D[1]) / 2], t: r.P.t.map((v, i) => v - T.P.t[i]) }; }
        T.P = r.P; T.miss = 0; T.ok = true; T.err = r.err; T.good = r.good; T.of = r.X.length; T.like = r.like; if (o.learn !== false) learn(r, c);
      }
      return r ? T : null;
    };
    function learn(r, c) {
      T.age++; if (r.good < 24) return; const X = [], U = []; r.X.forEach((x, i) => { if (r.e[i] < 6) { X.push(x); U.push(r.U[i]); } }); const F = X.length > 19 && E.fitH(X, U), k = F && lensOf(F.H, c); if (!k) return; T.sumAB = T.sumAB * .995 + k.a; T.sumBB = T.sumBB * .995 + k.b;
      const L = Math.max(T.w, T.h), sure = T.sumBB / (T.sumBB + .06); if (T.sumBB > .006) T.f += (Math.max(.58, Math.min(1.35, Math.sqrt(Math.max(.2, T.sumAB / T.sumBB)))) * L - T.f) * .3 * sure * sure;
    }
    return T;
  };

  /* ---------- 3. Ink ---------- */
  // Straighten the blank area out of the colour picture. Returns darkness 0..1 against the paper nearby, on a w x h grid of mm cells.
  E.flatten = function (rgba, W, H, page, P, c, mm, o) {
    const d = page.draw, w = Math.round(d.w / mm), h = Math.round(d.h / mm), n = w * h, V = o && o.length === n ? o : new Float32Array(n), M = E.pageH(P, c), ch = E.flatten.b && E.flatten.b.length === n * 3 ? E.flatten.b : (E.flatten.b = new Float32Array(n * 3)); let out = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = d.x + (x + .5) * mm, Y = d.y + (y + .5) * mm, z = M[6] * X + M[7] * Y + M[8], u = (M[0] * X + M[1] * Y + M[2]) / z - .5, v = (M[3] * X + M[4] * Y + M[5]) / z - .5, k = (y * w + x) * 3; if (!(u >= 0 && v >= 0 && u < W - 1 && v < H - 1)) { ch[k] = ch[k + 1] = ch[k + 2] = -1; out++; continue; } const i = u | 0, j = v | 0, a = u - i, b = v - j, p = (j * W + i) * 4, q = p + W * 4; for (let s = 0; s < 3; s++) ch[k + s] = (rgba[p + s] * (1 - a) + rgba[p + 4 + s] * a) * (1 - b) + (rgba[q + s] * (1 - a) + rgba[q + 4 + s] * a) * b; }
    // Paper colour nearby: the bright end of each 11 mm tile, blended between tiles, so shadows and warm lamps drop out.
    const t = Math.max(6, Math.round(11 / mm)), tw = Math.ceil(w / t), th = Math.ceil(h / t), bg = new Float32Array(tw * th * 3), hist = new Uint16Array(256);
    for (let j = 0; j < th; j++) for (let i = 0; i < tw; i++) for (let s = 0; s < 3; s++) { hist.fill(0); let m = 0; for (let y = Math.max(0, (j - .5) * t | 0); y < Math.min(h, (j + 1.5) * t); y++) for (let x = Math.max(0, (i - .5) * t | 0); x < Math.min(w, (i + 1.5) * t); x++) { const q = ch[(y * w + x) * 3 + s]; if (q >= 0) { hist[q | 0]++; m++; } } let a = 0, l = 255; for (; l > 0 && a < m * .22; l--) a += hist[l]; bg[(j * tw + i) * 3 + s] = m ? Math.max(24, l + 1) : 0; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = y * w + x; if (ch[k * 3] < 0) { V[k] = -1; continue; } const fx = Math.max(0, Math.min(tw - 1.001, x / t - .5)), fy = Math.max(0, Math.min(th - 1.001, y / t - .5)), i = fx | 0, j = fy | 0, a = fx - i, b = fy - j, i1 = Math.min(tw - 1, i + 1), j1 = Math.min(th - 1, j + 1); let best = 1; for (let s = 0; s < 3; s++) { const q = (bg[(j * tw + i) * 3 + s] * (1 - a) + bg[(j * tw + i1) * 3 + s] * a) * (1 - b) + (bg[(j1 * tw + i) * 3 + s] * (1 - a) + bg[(j1 * tw + i1) * 3 + s] * a) * b; best = Math.min(best, ch[k * 3 + s] / q); } V[k] = 1 - best; }
    // A pen line is thin: fill every dark mark thinner than 8 mm with the paper beside it, and compare with that. The edge of a shadow is not thin, so it goes; only a really black area stays by itself.
    const r = Math.max(2, Math.round(4.2 / mm)), A = E.flatten.c && E.flatten.c.length === n ? E.flatten.c : (E.flatten.c = new Float32Array(n)), B = E.flatten.d && E.flatten.d.length === n ? E.flatten.d : (E.flatten.d = new Float32Array(n)); for (let k = 0; k < n; k++) A[k] = V[k] < 0 ? 0 : 1 - V[k];
    slide(A, B, w, h, r, 1); slide(B, A, w, h, r, -1); for (let k = 0; k < n; k++) if (V[k] >= 0) { const l = 1 - V[k], d = 1 - l / Math.max(.05, A[k]); V[k] = Math.max(0, V[k] > .62 ? Math.max(d, V[k]) : d); }
    const rim = Math.round((page.rim || 4) / mm); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (x < rim || y < rim || x >= w - rim || y >= h - rim) V[y * w + x] = Math.min(V[y * w + x], 0); return { v: V, w, h, out: out / n };
  };
  // Largest (sign 1) or smallest (-1) value within r cells, across then down. a -> b.
  function slide(a, b, w, h, r, sign) {
    const t = slide.t && slide.t.length === w * h ? slide.t : (slide.t = new Float32Array(w * h)), q = new Int32Array(Math.max(w, h) + 1);
    const line = (src, dst, o, st, n) => { let hd = 0, tl = 0; for (let i = 0; i < n + r; i++) { if (i < n) { const v = src[o + i * st] * sign; while (tl > hd && src[o + q[tl - 1] * st] * sign <= v) tl--; q[tl++] = i; } const c = i - r; if (c >= 0) { while (q[hd] < c - r) hd++; dst[o + c * st] = src[o + q[hd] * st]; } } };
    for (let y = 0; y < h; y++) line(a, t, y * w, 1, w); for (let x = 0; x < w; x++) line(t, b, x, w, h);
  }
  // Darkness to ink: strong enough by itself, or a little weaker and touching something strong.
  E.ink = function (v, w, h, hard, soft) { hard = hard || .36; soft = soft || .2; const m = new Uint8Array(w * h), st = []; for (let c = 0; c < w * h; c++) if (v[c] > hard) { m[c] = 1; st.push(c); } while (st.length) { const c = st.pop(), x = c % w, y = (c / w) | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = Y * w + X; if (!m[j] && v[j] > soft) { m[j] = 1; st.push(j); } } } return m; };
})();

;
/* Page 8: where the code and its plate are (mm), and a small grey copy of the artwork for the camera to hold on to. Made by page-08/tests/make_page8.py. */
window.N8_PAGE = {"w": 192, "h": 240, "aw": 307, "ah": 384, "qr": {"x": 81.4222, "y": 119.1111, "size": 82.4889, "M": ["11111110111010110110001111111", "10000010001110000011101000001", "10111010011010110100101011101", "10111010100100011010101011101", "10111010101011111000001011101", "10000010101001100001001000001", "11111110101010101010101111111", "00000000110100010110000000000", "10001011111111110100111111001", "11111000001100111010001111111", "11100111100001111000111000001", "00001101111011001101100101011", "01010010011011001111110000010", "01111001010111111110001111111", "10000010111000010010010001101", "10100100110100100101100010011", "00100111101001110100110000010", "10100000110110011110101111011", "00111010100111110100110010101", "00001101010101000110001000011", "11110011111101001101111111001", "00000000111001111111100010001", "11111110111010010011101011101", "10000010010110100111100010001", "10111010110011100111111111010", "10111010010110011111110000001", "10111010010100010011110001111", "10000010000010011110100001011", "11111110101000111100100000010"]}, "plate": {"x": 70.0444, "y": 107.7333, "size": 105.2444}, "art": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAATMAAAGABAMAAAAzKJi2AAAAMFBMVEXl5eXj4+Ph4eHKysqoqKiKioqDg4N4eHhkZGROTk5HR0c4ODgsLCwgICAREREMDAzuEQnuAAAr1UlEQVR42u2de3xU5Z3wv+fMJCFYt5OIRe12O0nAW7U7GND6trsdRLStaxtb0bq7tbS6ICorurWiqKStCvFGelEBL6S13QooyduLouEy3barSC5n210LkmSObi8iJHNcRUJmzvm9f5zLnJnMTCYxyfC+b5+PH5l5zvOc/OZ5nt/98ijCUdreUrGMjJ5XdeeD2ZJjvBiYOwG2QTzfSy2DAYMBkk3Gm/ey936ef9DuGF1TUUOav+PxmPsH4iCt3UAcbPB1hu4k1cpGjc1G6j4klvGunUgMS2dXCxs1mnSzT+/vpa+Xrj52tdGk0wUxZ1AKDkIf7IQYlp4LNJOI/XH/SoBw2HlSdiOY2x8HahzQRIcQgVkMGNSHlCqUcMa7alDCKCGq3P98zemDsDNIhWqoghoIo4RybZHT+uSV6yXdrLiIiMS73I5u38P+hBTTUu2S3CYHtsu+HTL6ZiBym4iILJdkq1hdImKt2ily2IazU0rWDBVqAJhPsIGhR4FUPAaGjbmbS4iiKlwNwHkAKIBKCD5wNfIALIK45Q12z+pGLf8LUy5qdBiynTeu4cVrOajRo9sd3qAevQjQ0n+a8puBwNULQY04J9tZVAc0U8eCAYNWaEHaMt7VirSRbCNpMASbDetpEoIhHGhjX4zNhmx2ZiXb2BfjAHRivylnE7Fy7fR9mV+7HbwwE3JApL/AERlqdT5sTJiPyh8Xy7NLZH+r7O2WjQlrfXrQ3u6RzpqSmxvIA4m7x+O8iF5jvVYzNm6g5GNUj19VakalFMdDRSkFD03eUcS4RMa3nrFu772Y95N8kCPN7IohkHB5YE4MNft3jvzS6oxvdWMFrQ/pw4pj6QzoaR6ab3jq0esmjcJ3itUlZpeYcTmYKAZDdx/vsOlXH+1OKFUzFkfwfa/+1E3uz0jeAZR/E4DBRph+o/ex7FsAQ3dm/OxTFwIH7utKKNVzbg6N9qwhIvessTn6Xc7swIM23N+zIVY+4/6Q/wYod7kvBG0Z4H+AqSIicijz7V8WkR85P3vmzjGwd3nYppJPeq8M7BQR+Zn3/e+c0Y0AatwDjU+MCFr6JcFuERGrT6y4mPGRpRcDcdnBoG/FTxeRwbQwpm6wl9Xe6JVp0NTWEUA77HvpqSIiySUyeL28e4M8u0EOiPQWljywadbzPizeo0NTmv9atwIwpDmsMv3gthEOzBX+lzYDShVKFWqYqpAjShZAaLdFAfXC1avm2iuT9B9btds7alCRXjWUNQVXbTDj64mjP2v2boWBM0QkGQE+J+8AqEs6ts4F+JyISLNzEhNp0ChLFALt3wDUKzp2fQEgEB8laKtsESCFA5osBD4pLQAXi8hQBHifiEgE1Ciwxgcan/WDZra3t7dvBbiuvb29PR4FuFJErAaAG0YJ2tdb06ApF9zrKgMN3vq0AFNE5AgQbAH+1g9aoNsHmi3xeLhihjxi8y72RHO7pHZIcqfsi8vuxAigvZxIbyjAjMu3OEtEpYiIvA2Uicg7QOV/O3B6oPHx/KAN4v4QG7uPycTQe7qlowBoQebYf0EJOxjZ07P5Uz9HNGCmfZxuARV4GphTDSQNP4q82JxXfLIA5tqvj2pgglpPYBbBKHUnUh+ivigM/Ymv82J7fz+Z8TOiwA1JnMOWpgrT867aOwA2TZTmNCMpXqNy2gW+pXhWE4AMtpeMgbIwGAVclSBgq9YLC5K2UPofGa1G5bSK76Z7zUYgS5QaAgIRosDLTteUBgC2FPvHlDGCxj/clV6ldjUNmiQSiQRsA8rgqw6UADyVsa5GTlD0tKKokCFKbtSzRNS8oCkrdn3tLFdRVMOeNDtYXV09HZqBDzc1fd9vRKr4ZqY5JqsFABy9NGb/Mb8o2WfQVwwaDK1evXq1yL61XwAokygQ9IhHeSbj+pyNBsdI0iU5OdEghUeBjgCcKWJ1itklqW45GJeeRHGM6hCgiojIMqBMlnl/YBlQaWMbaUBs0OSXhUCz+fIGEZEfeOxu9Dz0sPfCRqBCfgMQ3CnW92y6+Qs/aEEPNDNaCLRmgGlbxPphCFB2jg20IYDANU2rvxYCjrE5C2r9LGxK1pBpQ3BBkz8UAu0d5yX2ES4fo+QhETIOk+X/HkykMkX7z3mgyTc80LqGgWZF/ZM+KyLJa2Xwejm8Up5tlXu6C4qSQW/id/7Wh1rNKE+emf7+6dC7BjA/BLBbtymJ05ZvyG/zUb53hu/3fX+0uqHbkhE/o0qfIuD4hPwGCKRlkmB61eSn+TdUrJvSZGrN6NWWXc7p/JMH2zkJEZGhuc7XaTtteKbY434BKDvToJnR/KCJ+VV3I+4YrUYVRJ45bK/PCbtv3dEFzJjzcAigrH31M92gzl8bRt6uhw/af2R2PRCbXQ9T7OX40Wfdj/Yu1vvYr/rY7Kd3gDrviq+MVtdXRK4p//brLuXs7Xur+jzfbnfGq+vC79Ww0tunzLBf0nWWdJ9l/ccs87eR/rfDvceFRlCRX2r99yXjYjbYMtIAc/HoREnO4ZHx8QbNHXGLalFqUWtQw1RXUhuituCG8nzFCd/73lHoo1LEWjKl+a3QUek+g9xumJI3FfULX5nYP2HwZhuvamwy5FGsx0k9wVALr2q8MKIoeUFkQiGzNPo1ejU6DenE6sTsxnQ6CoqSaTPz3X4P4nUN84H7Io6PCFbMyRQ9Vsz0KysfbHko7d1QhlFX87/D/W+He+tGTdeclqEXbZAw8HH7SRhozRL8WzN4+idtydPlSRvGy32Wv73YPKYtNG8dL/dZgWOyemwv3d824aCx/3NjM8KnV1vjyA38qZnn2lhlyBJS13FkKYONPNfGKq0gGhQGjWf1McHWMR6rlsbQr7RAhWtqnhOusYH6+K+gRofWeRGAPlBqAB6vCUPgx66sGb2x2Zl98DYDKgbHgRtkYqhPIAynLcxhoNVTQ2yNUHRPT/U0xKnee8rGCUNfKnRorVFjW3TUdpc8LQjd+z1qOnSZvcsb0wPe+HJ+bUPs4fy9nxzrWXYX6zeRPCR3ZLXF8ef6SK6a3lAIxvNuqNtWOip+b29v795wWovYItIqh5fKKyvl2Q3y9XiWKPmmSEd+AdQIwsmFYU9dWewOHPY8ftM82TKKWkO1IzlmiZLToLaQACrWbbYzPceq2bMCxa5ahrlmPNBAqc30tPjaNWEAc9S0LdA8TtzgKpiTWwQo/+7YXvox/wm34mPHUGCGawH9aebTz0S0gpOfI2O62/1DB6gnrja//9Xnf/rwm//e8Oq7kU0XvP+xf7I2XAUkf97w6ruRUfFQ9Xy7ed9/Vni2M9wlz7W1tWFAQraDXjoxu0CyRElpIxWjV0uHoBQCzcz3+IMLR7EDU3p7e3/i2VNnoF5K8POEFI5vYGaUBSFlAeqlKA2UNTAzyvFQD5cU3tCAa4Bf7p4Wl4iujRVAAnGHV3zD7ZoBsMXGV2Ue6nmcey7TpjEDZsM81PMAgtHsQ1DQUrQw08nqUoyfura+AsSDYz0eaoY9t+SESrkAnx6dUqNGgKQHd2o7B3fQs3P8RUkg8LPRvfCbgNUIrDas29i3id2b2fwML7Wx2pBbQQcdMbDAgkS6Y/SgcdLCUYFWB7AdSBji0zIThtOhIy5oA5CAeD7QRjxrjm282LMmqZAjyPWL9Mn+Jtlzn2x9QPoTdseoTH9um3MoQ+iab4BNr6Y8FHM/Bhd4Ak/ZAj/ZYM4CqAAI3KwBephqqOEDX+eUU7jwQqqxO0YpgJtvH402j2KDxEpmKSpRsyOxxkw8zOaJA22EEJSRQJPEhAbeVhWlh/75rI1WlLQzCfytKgHueicAJZQxwDaxJpxPYvg+2I96thvKnLnDAi2rvD9VlRWGWZWfG2Qed1Ua0zpbFPhrmym4rdJ78CFHdadCRNqcCIw35gEoc7Z4mr3Lxq534jDKRORNERE3lrp69hfjo5Q8RlLUDwKaK47GgDC88rHtALJ7wZqsGb0PNaa/HO9/MtDx1PzYKNl7gXYJkLJTJMAybBgbOHKRy2DNm2PZm3RP/tf1zNfHDbRaOzjH1gYtDdFBjcoX03/BXJI9J1mAUKa+NG6gBQFTI4UTLpHSQQ0d9pt39rZkT2otZKHVxxM0Yq7So2ECQe4DYPaC8+w49/xmQWs471lGOtPIIx4zznfyGAJzC4TYbIlmgBbRILbMyUKKYwLHWy0AF/0MeWgpsMd+OPX3QPIc3a+9DUxzP/1zIwcX7wSeBxI12aKkF2ybDnQdTjxaM8W9BuCj0mKrZMfI68AnDwOc4AUFKN0+s6AdQmL4jYMW2OGAQ+G0Dz1LlMzF25uAAgHkRNugFw3KKwxS7AAiKYDLAZQnPwTS5tN7CpnUypYtA1OLDOcGuZqnlnrtrrsA+EvnpJ8HpNBgpqph2rSjD1CXpQmX3zQRK3S6r14GxIoEbXjrdLDcRz1M0aGmSsMyNAhEfgGo9vKUpdfcXA8cbCsEWiBrh4Jjx89YlABgHdQhUgVWlwZqSM9Cf/uPHVnsds4sGN2mQ9dZxKLWb2reA2hhe1ms7UCkFugwcv1UIwcLKdiqnEw59T2BFojYm6xG64AdwDR/FKMFWVGNEFyWV2p1Rtc4iX2jXDUnIvR9HngadIMaOgz0A2cRBiw7BjWVAys/k1d7M7NGFwSt7EcA3JNGstszvaI0tMF2CBB06HyEesBqWQaQHL5qZf+7MIpFigQtYKvBD+cfcZ77lqAT1hu1j8hjywBuB7B/TDBq8xpTz0fbrBtwTghW7Dzz3856D2iw4SteOk4dTsRxIEpFyIDfrbkRXmkGAjZo5e3w+w+B1WxLHtLk/KibPGlJA4L2QdhyXrJ1tKDd/ZCznlvhK2mbYQ1EYg65CETbwLr55bkHHgOYnp48DQdXgJRDzafcBPDr+Qx0AZxtv/0sArNGy0O9I+NGluEEBdqR9lSm0xKcdkPatWaF7Zl+cjIlQ/xQWsdLAHfcHRBxT91M4CS/sbDMJzkqDUCqkE19esN4yWughJ0T5py6GkD9oe/1GRkmXwWkscAPfSSHlKsxltASR3NB8U5dFOAjnidE+UwGIDMgI5YxW5u/tgGQ+0g9wNAaVDszeyxRKG0e2wl6VMjekOsfsvc5cF2mi6QiDBzJ974593/HyZ6z4lhxgt6uAFSu8wTcK0708G/JFVBO2bqsxV4IcNo6B6zAOh8xv3bR/Z2GMnuR/fWK0xzI1XU6YExd56erzhdlhqNQq/9E8CrKv+qzeRiho9bmYRxtNo//Ny1FMTsBJpsVZmjgftQvqvzDKkOWkLyeIzf46FoGWd5WnLw2AbsIVRCCkMOohtnzV4uI9ZiUsjmMapg9/xYsjfibayhtIYMBz/bnrzqSjCl39faVGLR0CvRvQmAZ9qEra4D6syD5YMo1r2y9na23Y2pFncSc0v92rB2YO/PVWHALMdiDVL8NNAKoDuVVw1B+pY7Zc2A7sE6D+ADxAYY2yGayaiy4rmppw9ScGgs9ziArRkq3O2Qz1tOktgyvsWDPatfZbIg9ojWH5KGpaYQfihGcUV0FZlebK+UHZim2W3qhLeU4ano9XILSQCBCWYhymOEMUqMEw3aHUu9LjIukHdwLnVn1YepDSr0jShYmudb/OGtoXntiI/2vz+p/fdakkVxGiihvsv99Pl4i4jGcjZr/7PzbC3BAv2DwesxtxiRjaE7QlFnAmzqBmQBPt7DT5IXNLXuWsDXGLt0ZbWRUYTDAQAwE5z/D7XM6/DUW7L7MWc9rrDMyREkf6/FUCvViGOjXUb8GEA4RVjBAhIRBl84Wp+KQ1/rSdYpSBinodUsQaZi63eGvsTCsTlHKoM+gz/BEyayzZiVExBQReTYuz3r8yxJJdcu/LlrzymKxRPYlZMw1FtzEuFytJyE9Ip1idonZnbMKiogKlsrBaZn9e9ace+UYS5qMl1CkKDooD7oBcgzd4Vqio5MZ/p+tvctrYVBCGH+RdnqZ/QC7Z7647b8qXrtlY8WNkyOuqzkVy5B5p/otr6989g6QxzTAED2us1azbgU9LUr2Qx90IxqWjmlgwgB0g4boWAYmWdHMZnoWGpbOi838OJZblMyEeJbPExn40iZQasJZ5Vr0SdQNBjwZxDWRD91zxfQQpJY+ArC37ZTf6UuODYQHqksVTJH6T1djNn855YSw/2QNGLUlxdC0xSQRscMebcjMLrZrJWJUjq23wrPX7NPThX8MXn40te0FWddmNsXozFlQz+rG1OjX6TXoRbqwuh1u0K/TW8ivk56FOysbtD0xf+7SORF262CugSO323BLl2b1abKe1H1IGymdZFqUTNrJPm28oLFetx4l9ThDT/BqCy/HWK+zA9pceTM9i7acszJA02FaJGtNLwyzRQzAoso7/SGlHqUKJUogTBAvLtkJVA5TG7KDl9UaN5o5TG2IsyCKEkXNmEU056wMHpqQeBY7FRGxloiImDtExFp9r2zqttonQ3gzsti7C05qpwyuFHk6o7OUoqStM6+wfbbBqOst8yiHDgwtvlM2ayQmH0NBqQXKlxGIwj0A+3WAlM66B/jdEmHA3BYzlzfbKW5e24z1GKknSLbxaoyXdTYZ1mOYT5Dc4CXG5UPPjFnizspB165CdvolDPuNB2IgbnVCBCfFzdbjDsA2xO6I0a/RqdvBy2YXZrcXzcwOR0U0NWdWJ7RiduWcFfAbW6237JRia81nfL3bPwHSOrtmyq/K5r7z8qeeC170xzM+/PPjPza1Rplao4YIwDFQWatU1ipTa5Sp4crqE6qqQ1UnVVbWKpU1ytQa5aQTlNpQ1UlTaiCCcirqCc6sk+A0lEr/rCnOrBNza1QuBppPiMjzImI61cbMPqsjPoqql+OIoRltayK5NBvYUmBowmUY/nCr4DddC03YPmD9utXUNtS0xtqsm08PP6YHnmFfuiaKudlIPc2BZ9jdOhI27tsyfFAWGiRjboVE4AIIpdPv3tTXarwcs/r0/r54altsqF0/stTNedNYjrmEnna2bfOEwuQ2fV87HdvYtp3n2hiAOGiuvOmIkuYSktezbRtP7/CLkqKnQatCAyoW+gF9SecDDa4b1dKB6vAk1iP0a3oiIvKCywRE9iRERN7IPGe7439ctNRcFx9qGo4J+x+VvY+nqzasSww9Kvsfk11PjHSw9j4uzz9RAA1M11Z6m3m7r/uNbKXRbO8uAQ8VMRPm7WI+UHBWf2L/6u5Ux+TyUFBCVKHeRC4Tu05qAwOGNDV39rWtX9+y9zaeusOWAVPLY0O36ntvyxIl99/KSyucQbn97ba8ufV21j4oq5v98uZw0By44v4Qh4iFZYCO2c2uNjESgIExMEA8wcsxNulWQrcGjIGBLKFwYICEO6iH4aLkemzJMT5APC5x3ZM3C4UFOAYE/a8UB+AQRAnMpbpSCVX6A1rsagn2FyVLKPRadSV15BIllVrUWoDQu4Anb2ZiaCqRVYc2LxewZP/qnc8u2pnqlIMORlgdCbNDUtkFk81OSXV5g/K3g13S0y098SKK0oIZGInqGFUl8lEFRnItKVWTLkpmu6yUrBywg7obKlYK0HS/Vlplr6EJEsPU2N2WX159761nOGgDaQpmEnIfSDoOKQBKmECE2ggTaFyYkcdVW4JawsWigeSKlaXkQf3u7vrNjZbq/i9He7ZlnEHxEvzJFZebRWMt93/dPsnkgFPDafydyCuL1w2yWzIhKRdAu9bb+LaKXCXKh5kZ8/GClHsAkie/Nm+cITuorWwcbpVMFKbs2vC4nievPKFxnKnbRy7OqBrxVjEbmiMJcCisrBrv/bwoknHaRnXWfO0HnLBs3InFTzNO22hBMxMTtmjZy1YsaC5JScUnbNGyl20k0JzbPrIkyolZtKxlG9tZm5hFy1q2MYE2UYuWuWyGInphjqOHB6qzKNuTV57wxeaJkHETwdY0bXsrWNwFAhFfdEXyTuWGW5kI0MRYG9EaGz1hI1yoyoKVFQomBjylT98/UYLQ899idbaUGyiuLnAgDHeqd05Yqm1qbeRIW3Ehw7nEXr38hYmTH7c2Fx/NbA3PH1Un0ElrjiLQ2rduqYn2G4+yxoLi2ImUkBuLftSAZlMOGX2t7PcOmhS1S6WI3lWVDxUTylyKRG/VnyLGUVbyUkl7LApvm2aVDEMlS3UXwLJD1dCACKFSgGYBaha3EgPU9yeAAZu9qyUATYYdc92F5NRdwy4vmmTQcsW+26hRn1pZfNz7+IOWVRgrbKOFDdocZxsVcsbwT7ilSA+DoUdyBu2rN7pZm7nj6mZn9W5zY0U6jGkRc6cyD0jFlHl2IDXAjCyG12GMUJlixUMukHnt4Tmf3RrJLlR0ri3YzDNOXHfoo6wD3o4E1gHfsu1eSxpyZnYO21DL+ZvKvDz23EKS5gQzKvfT5zNTL0L+60BLg6E+ccI0MoNRLAMYatyvlYbD+zWqV/f6D4H8RyQEqJHjK0EPk8hL3X6YFprLXgR+NRvUl1lvHAfIbEAwZ9PB338GUn8P/CqtYQdfyv1SQ3FBk7dCzDzRUQerABT7eAcbnCSYaqzfREaqylPuRhio3r1yifSYOjcJ2DcjmK+i8yw/SQuGvOsOyXUvzGQG5apRj9r6/2xV+os1PDC2ZCHDWei5d3+0qN8YzkzvUsMBaDeOj+KUStGVGjYDwUvyzCgCNFN5PWxbOOS1MN7xGyF+ubwdgLfdszilHVitnxkFpd0mue3UAVMvyTOjCMk6kGxxLBxK2Hf8NDAmlcD5Q1A89G/wRQI4tU1NIhCebDFdzVabnJtgM/JsAxnnY1KaklljQYbdJXAhIHfcNcrXnrowOR/4VPjV+YLM5x8WTlltzmc1T2ljxVBXwHZdLbYPcvSO7JkL3rkDmNnwZB/Qh0HZgiMrWMAe7b1p76IHYCPAEVuG+ZfS5exlm7jWuF7t4IeHXVs+ac2KDSe5qX/5KnABQHDzXNdKqkXMAOYoUjOUGvZtfr3WT8A3o5HabBbLqIbbctVZady82juDEQIQHAWGKu3M089s93ctB4aWj31D46rv3oSzSmxYyME9u4cJliUHzdSpsqOLgVcd4fb29NVxeukkj2TbMoDA53nz3fDJJzq1SM2Ay9rzej+G5ucsDfaH+RU/w76lQ2xafGRl4Rl5QStvcKue9x8hEALzge8qNznKjBlQ8gpIVu6k5YGBKQB9fWlavLLwjHygWf8TBh45LQqnOdt9XjqsIlBKtcVmVHqljwRcMqYrDydEyo3X8IWTefPd8GhuY/Rx2bKsuMvyTupt8T5BFWbnYJVdjLKqiGpEwWG04+xRK8X/+I95HpzRduijSg/wvo4jp9PBty6b+tvkqcAnOka/avavOeEEOBpsuUdts0GT1QDPfglI3QawZyWw5wrgjeW3u4/WLm+cfDT4w+blYN7wYSPEqm33ALe/8A24/v2NjRzpLHMf9XceyAHbqhziSNkiWczZFwwsNmExH1hkLVYWYVeIs+CR50YB2qFGIPWRb8caODEMmK8A1v6fXgGsiLqPVnztQoq7PqbiluSpPNDwZCPINpYuezsSXGuzwm1AT88oNvQUgIo2LewIQoP1gPofz0SBu77sPiIZLRUamHe7otqOG8SAZGMDqOfs9h61LiwVaP96msf85ryjweFfNMKH7v4r79GT4RJxg+Q9v3M/XrwvEsE641UDfnbGW+4j85Vcb3gm8qSNHEuXvR0pd19R1gt86UvZ1ein/tbfc1UMgnupNwqs2n+uPAes5GwN7ur8OFTXqCHUU/6uAWZdWuY+OjK7BDx0+q0KlK0iDBeeEgDU7wM//sFCOGnB5e6jskbnCoPKelObLNCOXwCoCwDmzPFEjg98DVBu8R6V2Vjyv34Jf/jLUtnXCrbvAidFX093zDjfM56nmlyh4+vArhhwCxA8X2nifHr0ZBNwoUsIZgcLmf3HWnjqF19No4HX6bOWqfuAJxtBsenrkdPpdV0aD2S7NAwvPxxi0daGo75E+Z9BmyQ0yNnMc4DKTc63w1+2bE9Gua8k4WyEKT8A6opxaUBwLAqJ+kzDsL4EkHJ9dO+4ngy1PnOE831kl8ZYN9RacfSetUnR/YL1MJo0GntD7vf1bHzeMVHPCFeSfNAhsY4XuRzrPqBimXo+25gWqcC8H7DON3cq8+gwgtHCJDdZXjxo3ZFskuu1pcvg8BnprLt5+pltYJ4MHKsBdVzcDMlTgQ/FDn1U6eGq2LHan0nu/1ckNxDRIPA3MaDsGAOCZ2jF1VZ12umNg1cqG3lkNpRtYjZQ+cscUzZxHBDcxNf1388WZDYCHPl4Pv9SEFCfPBM+Zt9WfuNK+MzrBaFqa3BunHJboP4Q1CMJKK8nka+Ean36XnNJpO/3SBRkVB/pgOPsSJPbL4K6wpdpr2iAV7TayeGhSpqdqPUjTnnlmJO1/3vYe6BWgdrXLd3cTC0DBljPUK1G3Bocx9jDdusAVKdx7xiU2nx3GAVh/5/e83XSU9qBFSvejpjLHWHWXO4Is6rPrbE1h5Rb3l5Y2QPHAVqbL/rVi42YVLo2PeLUBgVfjS5/uxxQvzH5dO2pLzqbstZwS50P26/8jyYUNG8PF+cftRg4lOfZNeFX53tRIYG7mc/Zq4MEVvMjp9I6/7DwUANgHzr1HueB8gJwqCH4XH7Qzs6VszeKNj/yZJ+/gP5yPrIA1AWs1T3O4XdguA8U27MxkpS78ehl7/M9R3GMjHIBask1Ki852UxfZzM9YcDZLxUnkIeca7PKXIFZuqh6y7kTy+x8FyVEJ0oVqJ3ODKUTOFxVtEsjkC5JUXFXGzx8clGgVXSYJwPv6zh8htOTusyx5SodXPUwBDqo4+IOR8r1ZhyrjbBqj1+VK9jquuucaLNSnTVTY1vfpAYjFA1aKkbn3Qy1HIVSblkDi+xbOMaYk78q5HMDBBcBpzB4g7KIF5/rIXAVcMHJzi9/cXHFd9RFbDJgaLFjPUtenxc0NUyVc/PHvpnrrgHgEo10ceORWoZLo+wWGwm2qfuYpzvfL+dtG7SD26YSuIUXDLDc0tPWtmLUlh69Ho/TT192FKgtXW44x4VuFFiFHCXc4DGH2sZUxnZzxcSt2j8B7K04MRbFej0yQroo+V0a8LYtbl7c/L7eZB0PNMChOmDpsmN7wRF/k6empdyrYlDRW0DKnWWrXOXLQA2bDxx12vvHwnYwrvr5TMYV8cUolgS0l3SPU811YlbsuBX1u8Bp0RJKHrXlewYjmfCqdlzixzvguCJIrrIIGGpRr2Y9MHiD5bqTgQiHlwUeZjE9gLqIF5+D8u9aS/jAImtx4OHCoH2AI38C8zs3Dkt/UOqLI7nqLcDbLcFbWA+kXDpa7pLgoHvTROAW5ukwxXMvj7ChOtMjvoDDgRLk/+QBLbnGDk78hlMqd5OdOfVGrHRwuUVpA3PBbMW51NGTx5VQvGSguTfGqQ0QvBGv1p+jqE//qG1OlhELHA7W1dXVNXNsb1ddXW/vcXXn9u4BeLLuI5h1dXV1EYDe3oW8W1dXV7e0t4XBupPhu3V/07s3bzSzSr9fvl3/F37KrH7BvWeiNGdtk/9rVWbK4Hlx9rol8UsA2gVgX00BcBmZRfTum7jLY4oguXU50yW0SATgUk6B3oJGIi8xbn8TyPnAjPMrUM/PuM0vGoAm3nHdzdPOdzLijjSpN78XL/IjSwAOvQ9Q+sIoU0/WfOYuz4t8VQy8YAoAnmyc8l/ZLg0KBFNkuzSGGvNA1Kd5of0DQGUEmB6ezA0NpJnnnilhN6LfCKXXpZZqQP3hMrhoUs9a4LMZDrtA3iSbj7RPuuSRVvBOSd/VEs6o62QVMMtc7c8/Sc4G/s4+IpfqAqib3N9ruzSS59rqx6/Nc0ZIAwyC4luheE1mMnQE4ie9GC2kniaG5cg5pzqRyBRd6v3jpzBiUWw1nuHUqRqWdGndr4RKEpaLWpNBUUPDUvPUS8sjR0fEghFCyTxbcxn5jvAMmpP+WB0KbgZmRpJtwIL0DEt3fB3FJ8aZASNkBoD+48AMjFySE7hvWC6y1z7YduijwNLI4HI/aNc1/HKh4+soPjEuQJgAoBxno1UmZKmSKHuaq7ZrgOhKDvdn92QbdlWXSPjy4ZTwsLNjwKzJBm1kz14tA9WFxaKf+3KRnwV+Pb/yJ6lP86nw8YCyipfnW6j3pMc/9JAFWBcyiiyN4dgKWoRqcLAjdxvoy8xFHhiYivQxs8FxYWztc+MG/TgsfaMJC4hnUttEOuPRIFDaiIWaTPG7JqvegsRKftby7Z0SKaCa+ZL6qqgE6O08LqxUKTlu/wYqoAoxlFCgs0jQtIhdHDfgr2LqfQvld2n4YyU/YaPFww+f2TZ1WPB6mdsT6OCq2Ps6jpxeZAhKxGfu0F1GX4raDyMRD/volaqKrlroflDdX/dBP6pWLexCbwYgTOr3xSktv55f+RPgi5HjGbwYOHt15hLcrHkWqUPzA6tZbRR3wZiSUcc3I/Os2PzQgYGpAHMawOwDLlqQ+bxL92XUBRekS+gV3tDE8KDDUrlr1WHlEE1HAlGG15Er9VkLZGXkvwfS0a8Pkr49pD4n7Q1OeMhwzvasaxh49zLIvipL6RgT8dAApFvPrA9oakcBXbNLU8xKY2ScAH4TxFESKyl6jtuJj474NWVkcja0OFOvcfLfqhclN9gSpp0W9+NYxXfMa9Mq+SNaZfN7AK0vrWfuf25hnkHZrmAn/+3MtkMbnEQ5AHq2Tc0Y2hE7dswbOgCbS1NQz4rlAM1ymbkG1T7Flsj0hZOIA5G8qxZyqW5tmppMZhUUQjnOmgqJqiyBVroiyT/kBSwz/w0ubn7nr9V9zNN/W+dlBA2PaJQ6N1XoPQVaSxc92lEhSlZlnLukhnoXpzSwp2Xy4Mp9Y5zbdM1zshFChcQkBh6Z3YXoWiiMCi9c4F2fdc5puYbZWRr+trcpiTS5lLUpYzGaMmWsI015zE9ll4zs0lh7zTDukOnSGMc2yiyNawpGt5eOvRv23aGsn3S4Du4YGTQxbAHVimHtnDzQdm8eAbQwBL9xJMb5YG4h+cxRs6GaX7UK3kSgdvLgqq0rKBQ5Qm151C3tddPkgXbKKSNj6EGOymQl0WC35lYEmtS29/7CoCVb4IKIc5HAU+ydRB7a11sINMsILrQ15KFv3wTVk13MNFjQuhaxjUNqCLiAUyonD645FYVWzfQCeYILJ73W37TzCoEWAKYs3Dp8F60JBNG1sGy81xiReFSRagYdhJR9X0NoaMHEgXauEw68o1cfEbRzQkDqQdiqp2weeqN1d8OELdoqrSxavG4QXEbg81AXCtpe21tCeyZs2c5dyhWhIqJj8rk2vrny9JPbJuRylLdjf1P2ZgjghdcuG8ttN4Mh9UcTs2ifiHBlcRfxJERkq3M/Zpev/xucPiGnLfBLyhIi8q+Ldt6zWFOLSZ2V27Eeg6E2Ug9M5GlzT5qOrkth4hF+Hi4MJXWqUC+Ffg0rDlAxMUgaWKWVfbto7d0ADurKv8BcOD5K2VUTiKQeeoYIhQgVgQZWjr6JOG3uSRM52CE9nYU3VPR8BRUmYtn8NG3EqL+hrzez9WOhzQv8fiK7qu43V55+kT6ukClLbZqWemDxj7VPv2hcW3DVgg1Q67jxLZ29bayNYZeGvCW0Rx9neussmtmnGxgGRnCEOuGcbGfhMNS2bEAn5DqzK25cuXm8d9SPnrluwsy8Vs+5NXiwVVJxORDPYAnjjqFXOjd8OyS3sDnmyKpG+9/nhuPjQ23jrUFtzPi1bxUGzXo9nA4HnDSj39lTY5e9/NplwWIKtoPc9zBYbZ+3615PnDfevPbcUzr/WKGXv8jJ6ogXeA22AMqlWHektrNW441m1sYmCjTxRUeqIxavUU/SgfNQqoLzSDi3rjOBRvlRBFoPvhT1Pg9M9MU3fdVDG86pjF2+67XLlaMiPY9RXQ+e5TBiR+GYy3FpvTqdxv7lbVYX5ghBhqYB7IJUK/I0DK1hV4wegz7k1hx1+w0wMlKHjdzF/Q3EyIhkNhCDvW3Wvc2p9S19CW3vOl5YXxi0N9uAhEHZdY3KzaCE6dPZrLFRIwHDzKc7kVjG0u6EHLhsD/Ib5WNYOgPD9iQvk+oWSSVErISIJDe4t9knZGtcnorLgIx3Oxi3Vq1J3dL674vWvLFcXrytoNpiJkTkyEqZ3JZst1l1QVFSCQGBKDCkTdJlN9JnBM8PF0lyA1EMBnS26hlXBo1/8tcLG9gUG2p60FxvFG1YSN3JCQ3MCPG7Znp0nm9jnWHdC1rG3Vl90I1oGWjQDRqiZ9gMNWeQCf3OLDQGG9neZW1vs0ikOvXk9Ry5oRjQ1LkAM0MosC9GdZi+cY+uyLpIx776p5AmlRrWty8uItI7Ecd/905p7x5cdIfZnnFzeW4eoB61jCrjkdUz8cBY6zcU6TeQzFseDFKtWAYHNYkztFy3tmCOgz9NtmPt4LnrWfXPyc7d5uIWu2NE0HwxgJeHSO1kbzMHYqn7sRKGuZ3UFlI6Q3AAOqEVydQXWqEFK+YM6oEd0IK0YWreLOtpUlvQLQyxRUl5mtSW3CEo6UsT7Y+PebcjB+dSFeK4iFKDAoF5BGYRDFMOx0M9XJJdM+ISWIgadQbNgPNgIUoDgYg3S6kncBYhhZAtuYbsDjWaD0OthKfY3ZqTh3WOL3qacemPp1Y/IL0J30XXhSL6S4mp+TE0VABTOnTpw+oaN8zsor/bWr2CXn1kDM2IeOjTHb/t0J3sbyGlmY+2DDVp+9cZyQfZ38KuGBt1EjkkRwMMhtY4g9YZzggDMZxZTVj3sXc9mx614v3Wvc3+QWpen8eASz7+soW4fc2vwYDOPls6NAyw4gzoDOj0GfQ5omSmbEksY1AXxBxR0p2VlazhDrK0AozKEjEzDB9ixcWMy/5Wc/WGwcXxN5aL2SWpuByMS0+ioN3EGZQlOUpPQjrE6pQ3bpXnViQXXWOtWuMbZBw9GtU2706RomweR7+yx58LhWa2/wO9Kh/sk44geAAAAABJRU5ErkJggg=="};

;
/* Page 8 opens.
   The code on the back cover brought you here. Point the phone at it once more: the four notes of the key shake the printed code into its own figures, it breaks up and falls into the paper,
   and behind it a shaft of eight layers of sound goes down to where the island is. It comes up and spreads out on the page.
   Touch a shrine and it rings, and the cover of its game comes up out of its own sand and stands at the far side of the island.
   "Enter" flies from where the phone is down to the courier: the camera over the paper and the camera in the world are one and the same.
   Nothing is recorded and nothing leaves the phone. Needs 09-eye.js (finds the page) and 08-page.js (what it looks like). Loaded only when someone asks for it. */
(function () {
  'use strict';
  const T = window.THREE, SW = window.SW, G = SW.game, W = SW.world, U = W.U, A = SW.audio, E = window.N9.Eye, P8 = window.N8_PAGE, ss = SW.smooth, cl = SW.clamp, camera = G.view, scene = G.scene;
  const Z = G.air = { state: 'off', t: 0, up: -1, fake: null, onstate: null, onpick: null, can: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) };
  const H = SW.holo, GM = SW.GAMES, HIGH = 2;                                      // HIGH: how many times taller than in the world a picture stands on paper
  const PL = P8.plate, CX = PL.x + PL.size / 2, CY = PL.y + PL.size / 2, HALF = PL.size / 2, N = 37, CELL = PL.size / N;      // the plate is 37 cells of the code across
  const LAYERS = 8, STEP = 4, DROP = 9, DEEP = LAYERS * DROP, SEA = -2.2, TALL = 2.1;                                                     // mm: each layer is 9 deep and 4 narrower all round
  // When things happen, in seconds after the page is found.
  const KNOCK = [.35, .85, 1.35, 1.85], FALL = 2.35, RISE = [2.75, 5.75], SPREAD = [5.3, 6.65], REST = 6.95;
  // The way up is a lift: every floor it passes lights and rings its own game's note, 08 first and 01 last. CAR: a little more than its depth, so the lowest floor is lit too when it starts.
  const depth = u => (DEEP - 7) * (1 - u) - 1.2 * u, CAR = 1.13, FLOOR = Array.from({ length: LAYERS }, (_, i) => { let k = RISE[0] + .02; while (k < RISE[1] && depth(ss(RISE[0], RISE[1], k)) * CAR > 14.7 + i * DROP) k += .01; return k; });
  Z.T = { KNOCK, FALL, RISE, SPREAD, REST, FLOOR };

  /* ---------- The camera and the page ---------- */
  let video, cv, g2, grey, K, page, stream, last = -1, n = 0, pose = null, eye = null, lostAt = 0, tex = null, calmed = false, was = 0;
  const set = s => { if (Z.state !== s) { Z.state = s; if (Z.onstate) Z.onstate(s); } };
  Z.load = () => page ? Promise.resolve(page) : new Promise((ok, no) => { const im = new Image(); im.onerror = no; im.onload = () => { const c = document.createElement('canvas'); c.width = P8.aw; c.height = P8.ah; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, P8.aw, P8.ah); page = Object.assign({}, P8, { art: E.grey(x.getImageData(0, 0, P8.aw, P8.ah).data, P8.aw * P8.ah), qr: Object.assign({}, P8.qr, { M: P8.qr.M.map(r => Array.from(r, v => +v)) }) }); E.prepare(page); ok(page); }; im.src = P8.art; });
  let run = 0; const over = s => { if (s) s.getTracks().forEach(t => t.stop()); };
  Z.open = async function () {
    if (Z.state !== 'off' || G.state !== 'title') return; const my = ++run, left = () => my !== run || G.state !== 'title'; set('asking'); A.start(); try {      // left: they went back, or walked in, while the phone was still asking
      if (Z.fake) video = Z.fake; else { const s = await (Z.ask || (q => navigator.mediaDevices.getUserMedia(q)))({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } } }); if (left()) { over(s); return; } stream = s;
      video = document.createElement('video'); video.playsInline = true; video.muted = true; video.setAttribute('playsinline', ''); video.srcObject = stream; await video.play(); }
      await Z.load(); if (left()) { over(stream); stream = null; return; } cv = document.createElement('canvas'); g2 = cv.getContext('2d', { willReadFrequently: true, alpha: false }); K = E.Tracker([page], {}); last = -1; n = 0; pose = eye = null; Z.t = was = 0; Z.up = -1; build(); set('looking');
    } catch (e) { if (left()) return; Z.error = e; Z.close(); set(e && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? 'refused' : 'none'); }
  };
  Z.close = function () { run++; over(stream); stream = null; if (video && !Z.fake) video.srcObject = null; video = cv = null; pose = eye = null; Z.t = 0; U.uAir.value = 0; if (grp) { [quad, grp, card].forEach(o => { scene.remove(o); }); grp = null; } camera.layers.mask = 1; camera.matrixAutoUpdate = true; dress(0); if (dome) dome.visible = true; SW.holo.clear(); Z.up = -1; U.uStand.value.set(1, 0, 0); H.rate = H.fast = 0; camera.updateProjectionMatrix(); set('off'); };
  document.addEventListener('visibilitychange', () => { if (document.hidden || !video || Z.fake) return; const t = stream && stream.getVideoTracks()[0]; if (!t || t.readyState === 'ended') { if (G.state === 'title') Z.close(); } else if (video.paused) video.play().catch(() => { }); });

  // Hold still what is still: the smaller the move, the more it is smoothed.
  function steady(P) {
    if (!pose) return pose = P; const c = K.c, at = (Q, x, y) => { const z = Q.R[6] * x + Q.R[7] * y + Q.t[2]; return [c.f * (Q.R[0] * x + Q.R[1] * y + Q.t[0]) / z, c.f * (Q.R[3] * x + Q.R[4] * y + Q.t[1]) / z]; }; let m = 0; for (const [x, y] of [[0, 0], [page.w, 0], [0, page.h], [page.w, page.h]]) { const a = at(P, x, y), b = at(pose, x, y); m = Math.max(m, Math.hypot(a[0] - b[0], a[1] - b[1])); }
    const k = Math.min(1, .16 + m * .16), mix = P.R.map((v, i) => pose.R[i] + (v - pose.R[i]) * k), u = q => { const l = Math.hypot(...q); return q.map(v => v / l); }, a = u([mix[0], mix[3], mix[6]]), b0 = [mix[1], mix[4], mix[7]], d = a[0] * b0[0] + a[1] * b0[1] + a[2] * b0[2], b = u(b0.map((v, i) => v - d * a[i])), z = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    return pose = { R: [a[0], b[0], z[0], a[1], b[1], z[1], a[2], b[2], z[2]], t: P.t.map((v, i) => pose.t[i] + (v - pose.t[i]) * k) };
  }
  function tick() {
    if (!video || video.readyState < 2) return; const now = video.currentTime; if (now === last) return; last = now; n++; const w = video.videoWidth, h = video.videoHeight; if (!w) return; if (cv.width !== w || cv.height !== h || !tex) { cv.width = w; cv.height = h; pose = null; if (tex) tex.dispose(); tex = null; }
    const t0 = performance.now(); g2.drawImage(video, 0, 0, w, h); const px = g2.getImageData(0, 0, w, h).data, t1 = performance.now(); const r = Z.truth || (grey = E.grey(px, w * h, grey), Z.state === 'holding' || n % 3 === 0 || t0 - lostAt < 700 ? K.step(grey, w, h) : null);      // Z.truth: the film knows where the page is
    const bytes = new Uint8Array(px.buffer); if (!tex) { tex = new T.DataTexture(bytes, w, h, T.RGBAFormat, T.UnsignedByteType); tex.minFilter = tex.magFilter = T.LinearFilter; tex.generateMipmaps = false; Q.tCam.value = tex; Q.uVid.value.set(w, h); } else tex.image.data = bytes; tex.needsUpdate = true;
    if (r) { const p = Z.truth || steady(K.P), f = Z.truth ? r.f : K.f; eye = { R: p.R, t: p.t, f, w, h }; const H = E.pageH(p, { f, cx: w / 2, cy: h / 2 }); Q.uH.value.set(...H); Q.uHi.value.copy(Q.uH.value).invert(); lostAt = t0; set('holding'); } else if (Z.state === 'holding' && t0 - lostAt > 450) { pose = eye = null; set('looking'); }
    Z.ms = { grab: t1 - t0, eye: performance.now() - t1 }; Z.K = K;
  }

  /* ---------- What is drawn ---------- */
  const Q = { tCam: { value: null }, uVid: { value: new T.Vector2(1, 1) }, uView: { value: new T.Vector2(1, 1) }, uH: { value: new T.Matrix3() }, uHi: { value: new T.Matrix3() }, uOn: { value: 0 }, uGo: { value: 0 }, uTime: { value: 0 }, uRip: { value: new T.Vector3() }, uKnock: { value: new T.Vector4() }, uMode: { value: new T.Vector2(1, 2) }, uFall: { value: -1 }, uGlow: { value: 0 }, uLift: { value: 999 }, tInk: { value: null }, uC: { value: new T.Vector2(CX, CY) } };
  const CHL = `float chl(vec2 u, vec2 k){ vec4 c=cos(3.14159265*vec4(k.x*u.x,k.y*u.y,k.y*u.x,k.x*u.y)); return c.x*c.y-c.z*c.w; }
  uniform sampler2D tCam; uniform vec2 uVid, uC; uniform mat3 uH; vec3 seen(vec2 mm){ vec3 q=uH*vec3(uC+mm,1.); return texture2D(tCam,q.xy/q.z/uVid).rgb; }`;
  let grp = null, quad = null, blocks = null, lid = null, shaft = null; const dome = scene.children.find(o => o.renderOrder === -10);      // the sky, which would hide the room
  function build() {
    if (grp) return; grp = new T.Group(); grp.matrixAutoUpdate = false; const mat = (vs, fs, o) => new T.ShaderMaterial(Object.assign({ uniforms: Q, vertexShader: vs, fragmentShader: 'precision highp float;\n' + fs }, o));
    /* The camera's picture, and in it the paper itself: rings run out from the code through the real print. */
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    quad = new T.Mesh(g, mat('varying vec2 s; void main(){ s=position.xy; gl_Position=vec4(position.xy,1.,1.); }', CHL + `
      varying vec2 s; uniform vec2 uView; uniform mat3 uHi; uniform float uOn, uGo, uFall; uniform vec3 uRip;
      void main(){
        float k=max(uView.x/uVid.x,uView.y/uVid.y); vec2 q=vec2(s.x,-s.y)*uView/(2.*k)+uVid*.5; vec3 c;
        if(uOn>0.&&uRip.z>0.){
          vec3 m=uHi*vec3(q,1.); vec2 p=m.xy/m.z, d=p-uC; float r=length(d), in_=smoothstep(0.,6.,min(min(p.x,p.y),min(${P8.w.toFixed(1)}-p.x,${P8.h.toFixed(1)}-p.y)));
          float w=r-uRip.x, e=exp(-w*w/(uRip.y*uRip.y))*uRip.z*in_, a=sin(w*.62), sl=cos(w*.62); vec3 z=uH*vec3(p+d/max(r,1.)*a*e*1.9,1.); c=texture2D(tCam,z.xy/z.z/uVid).rgb; c*=1.+sl*e*.55; c+=vec3(.914,.902,.863)*max(0.,sl)*e*.05;
        } else c=texture2D(tCam,q/uVid).rgb;
        if(uFall>0.&&uOn+uGo>0.){ vec3 m=uHi*vec3(q,1.); vec2 d=abs(m.xy/m.z-uC); c=mix(vec3(.028,.034,.037),c,smoothstep(${(HALF - .2).toFixed(2)},${(HALF + .3).toFixed(2)},max(d.x,d.y))); }
        gl_FragColor=vec4(mix(c,vec3(.070,.082,.088),uGo),1.);
      }`, { depthTest: false, depthWrite: false })); quad.frustumCulled = false; quad.renderOrder = -1000; scene.add(quad);
    /* The paper hides what is under it, except through the plate. */
    const F = 4000, h = HALF, lg = new T.BufferGeometry(), v = [[-F, -F], [F, -F], [F, F], [-F, F], [-h, -h], [h, -h], [h, h], [-h, h]]; lg.setAttribute('position', new T.Float32BufferAttribute(v.flatMap(p => [p[0], 0, p[1]]), 3)); lg.setIndex([0, 4, 1, 1, 4, 5, 1, 5, 2, 2, 5, 6, 2, 6, 3, 3, 6, 7, 3, 7, 0, 0, 7, 4]);
    lid = new T.Mesh(lg, new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide })); lid.renderOrder = -900; lid.frustumCulled = false; grp.add(lid);
    grp.add(shaft = well(mat)); grp.add(blocks = code(mat)); scene.add(grp); scene.add(card); [quad, lid, shaft, blocks].forEach(o => o.layers.set(1)); camera.layers.mask = 2; if (dome) dome.visible = false;
  }
  /* The shaft: eight steps down, one for each game, and each says which: its number and name are cut into all four walls, stretched like the letters on a road so they stand upright from where you hold the phone,
     and its two numbers beat along the ledge under them. The step the island is passing turns to bone, one after another, like the floors of a lift.
     The letters are the ones the island already carries on the graphics card; all of it is one mesh, one draw. */
  function well(mat) {
    const p = [], a = [], e = [], ix = [], end = []; let c = 0; const face = (q, uv, i, what) => { q.forEach((r, k) => { p.push(...r); a.push(...uv[k]); e.push(i, what); }); ix.push(c, c + 1, c + 2, c, c + 2, c + 3); c += 4; }, box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const turn = s => { const r = s * Math.PI / 2, cs = Math.round(Math.cos(r)), sn = Math.round(Math.sin(r)); return (x, y, z) => [x * cs + z * sn, y, -x * sn + z * cs]; }, A = window.SW_GLYPHS, F = A.g.a, wide = s => [...s].reduce((w, k) => w + F[k][0], 0) - .1;
    // One line of letters on the wall of step i: from x, foot at y (both mm), em wide, and as tall as `tall` says whatever the width.
    const line = (i, s, x, y, em, tall) => { const o = HALF - i * STEP, up = tall / .689; for (const k of s) { const g = F[k]; if (g.length > 1) { const w = em / g[7], h = up / g[7], x0 = x + g[5] * em, y1 = y - g[6] * up, x1 = x0 + g[3] * w, y0 = y1 - g[4] * h, uv = [[g[1] / A.w, (g[2] + g[4]) / A.h], [(g[1] + g[3]) / A.w, (g[2] + g[4]) / A.h], [(g[1] + g[3]) / A.w, g[2] / A.h], [g[1] / A.w, g[2] / A.h]]; for (let r = 0; r < 4; r++) { const R = turn(r); face([R(x0, y0, -o + .12), R(x1, y0, -o + .12), R(x1, y1, -o + .12), R(x0, y1, -o + .12)], uv, i, 3); } } x += g[0] * em; } };
    for (let i = 0; i < LAYERS; i++) {
      const o = HALF - i * STEP, q = o - STEP, y0 = -i * DROP, y1 = y0 - DROP; for (let s = 0; s < 4; s++) { const R = turn(s); face([R(-o, y1, -o), R(o, y1, -o), R(o, y0, -o), R(-o, y0, -o)], box(-o, 0, o, DROP), i, 0); face([R(-q, y1, -q), R(q, y1, -q), R(o, y1, -o), R(-o, y1, -o)], [[-q, STEP], [q, STEP], [o, 0], [-o, 0]], i, 1); }
      const g = SW.GAMES[i], em = Math.min(8.4, o * .27), foot = y1 + 1.5, tall = 5.9; let x = -o + 1.6; line(i, g.no, x, foot, em, tall); x += wide(g.no) * em + 2.4; end[i] = x;
      { const name = (i === 2 ? g.lines[0] : g.title.split(':')[0]).toUpperCase(), room = q - x, one = room / wide(name), two = name.split(' '); if (one > 2.4 || two.length < 2) { const w = Math.min(one, 6.6); line(i, name, x, foot, w, tall); end[i] = x + wide(name) * w + 1.6; } else { const w = room / Math.max(...two.map(wide)); line(i, two[0], x, foot + 3.2, w, 2.7); line(i, two[1], x, foot, w, 2.7); end[i] = o; } }
    }
    const b = HALF - LAYERS * STEP; face([[-b, -DEEP, b], [b, -DEEP, b], [b, -DEEP, -b], [-b, -DEEP, -b]], box(-b, -b, b, b), 8, 2);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('aS', new T.Float32BufferAttribute(a, 2)); g.setAttribute('aL', new T.Float32BufferAttribute(e, 2)); g.setIndex(ix); Q.tInk.value = W.signs[0].userData.uTex.value;
    const m = new T.Mesh(g, mat('attribute vec2 aS, aL; varying vec2 vS; varying float vY; flat varying vec2 vL; void main(){ vS=aS; vL=aL; vY=position.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', `
      varying vec2 vS; varying float vY; flat varying vec2 vL; uniform float uTime, uGlow, uLift; uniform vec4 uKnock; uniform sampler2D tInk;
      const vec2 NM[9]=vec2[9](${SW.GAMES.map(q => `vec2(${q.n}.,${q.m}.)`).join(',')},vec2(0.));
      const float END[9]=float[9](${end.map(v => v.toFixed(2)).join(',')},99.);
      const vec3 BONE=vec3(.914,.902,.863), CUT=vec3(.047,.055,.059);
      void main(){
        int i=int(vL.x+.5); vec2 k=NM[i]; float o=${HALF.toFixed(3)}-vL.x*${STEP.toFixed(1)}, on=1.-smoothstep(4.2,5.4,abs(uLift-6.-vL.x*${DROP.toFixed(1)}-4.5)); vec3 c, band=mix(CUT,BONE,on), ink=mix(BONE,CUT,on); float aa=max(fwidth(vS.x),fwidth(vS.y)), ay=fwidth(vS.y);
        if(vL.y>2.5){ float d=texture2D(tInk,vS).r-.5; c=mix(band,ink,clamp(d/max(fwidth(d),.001)+.5,0.,1.)); }
        else if(vL.y>1.5) c=vec3(.03,.036,.038)+vec3(.714,1.,0.)*.05*uGlow;
        else if(vL.y<.5){ c=band;
          // after the name, its sound runs on to the end of the wall
          float x=vS.x-END[i], j=floor(x/1.8); if(x>0.&&vS.x<o-1.4&&o-END[i]>7.){ float u=(j+.5)*1.8/max(1.,o-END[i]), h=.45+2.5*abs(sin(3.14159265*(k.x+k.y)*u))*(.75+.25*sin(uTime*3.+j)); vec2 q=abs(vec2(x-(j+.5)*1.8,vS.y-4.45)); c=mix(c,ink,1.-smoothstep(-aa*.5,aa*.5,max(q.x-.55,q.y-h))); }
        } else { // the ledge: the two numbers of the game as one standing wave, one smooth line
          float u=vS.x/(2.*o)+.5, y=(cos(3.14159265*k.x*u)+cos(3.14159265*k.y*u))*.5*mix(.8,1.25,on)*cos(uTime*(2.+.6*vL.x)); c=mix(mix(vec3(.075,.086,.091),BONE,on),mix(BONE*.72,CUT,on),1.-smoothstep(.22-ay*.5,.22+ay*.5,abs(vS.y-1.85-y)));
        }
        if(vL.y<1.5){ float lip=vL.y<.5?${DROP.toFixed(1)}-vS.y:${STEP.toFixed(1)}-vS.y; c=mix(c,BONE,(1.-smoothstep(.26,.26+ay,lip))*(vL.y<.5?.0:.95)); if(vL.y<.5) c*=mix(.45,1.,smoothstep(0.,.9,vS.y)); }
        if(vL.y<1.5&&uKnock.w<1.6){ float hit=0.; for(int j=0;j<4;j++){ float z=uKnock[j]*70.+vY; hit+=uKnock[j]>0.?exp(-z*z*.012)*exp(-uKnock[j]*1.6):0.; } c+=vec3(.714,1.,0.)*hit*.5; }   // once the last ring is below the floor there is nothing left to add
        gl_FragColor=vec4(c*mix(mix(.10,1.,exp(vY/${(DEEP * .85).toFixed(1)})),1.,on*.92),1.);
      }`, { side: T.DoubleSide })); m.frustumCulled = false; return m;
  }
  /* The code: 37 by 37 blocks. The top of each one is the real print, taken live from the camera at the spot it came from. */
  function code(mat) {
    const pos = [], nor = [], f = (a, b, c, d, n) => [a, b, c, a, c, d].forEach(p => { pos.push(...p); nor.push(...n); }); f([-.5, 0, .5], [.5, 0, .5], [.5, 0, -.5], [-.5, 0, -.5], [0, 1, 0]); f([-.5, -1, .5], [.5, -1, .5], [.5, 0, .5], [-.5, 0, .5], [0, 0, 1]); f([.5, -1, -.5], [-.5, -1, -.5], [-.5, 0, -.5], [.5, 0, -.5], [0, 0, -1]); f([.5, -1, .5], [.5, -1, -.5], [.5, 0, -.5], [.5, 0, .5], [1, 0, 0]); f([-.5, -1, -.5], [-.5, -1, .5], [-.5, 0, .5], [-.5, 0, -.5], [-1, 0, 0]);
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); const c = []; let sd = 5; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647; const M = page.qr.M; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) c.push(i - 18, j - 18, rnd(), M[j - 4] && M[j - 4][i - 4] ? 1 : 0); g.setAttribute('aC', new T.InstancedBufferAttribute(new Float32Array(c), 4)); g.instanceCount = N * N;
    const m = new T.Mesh(g, mat(CHL + `
      attribute vec4 aC; uniform vec4 uKnock; uniform float uTime, uFall; varying vec2 vC, vU; varying vec3 vN; varying float vY, vDark, vK;
      const vec2 MD[4]=vec2[4](vec2(1.,2.),vec2(1.,4.),vec2(3.,5.),vec2(2.,7.)); const float HZ[4]=float[4](9.,13.,17.,21.);
      mat3 rot(vec3 a, float t){ float s=sin(t), c=cos(t), o=1.-c; return mat3(o*a.x*a.x+c,o*a.x*a.y+a.z*s,o*a.z*a.x-a.y*s, o*a.x*a.y-a.z*s,o*a.y*a.y+c,o*a.y*a.z+a.x*s, o*a.z*a.x+a.y*s,o*a.y*a.z-a.x*s,o*a.z*a.z+c); }
      void main(){
        vec2 c=aC.xy*${CELL.toFixed(5)}, u=aC.xy/37.+.5; float h=0.;
        for(int j=0;j<4;j++) if(uKnock[j]>0.){ float t=uKnock[j]; h+=chl(u,MD[j])*sin(t*HZ[j]*2.2)*exp(-t*2.3)*smoothstep(0.,.05,t)*7.5; }
        h*=1.+.35*aC.w; float r=length(aC.xy)/26., t=uFall<0.?0.:max(0.,uFall-r*.55-aC.z*.22); float y=h-t*t*165.; vK=t;
        vec3 p=vec3(position.x*${CELL.toFixed(5)},position.y*7.,position.z*${CELL.toFixed(5)}); vN=normal; if(t>0.){ mat3 R=rot(normalize(vec3(aC.z-.5,.12,fract(aC.z*7.3)-.5)),t*(2.+5.*aC.z)); p=R*(p+vec3(0.,3.5,0.))-vec3(0.,3.5,0.); vN=R*normal; }
        float in_=1.-.18*smoothstep(0.,.5,t); p.xz*=in_; vec3 w=vec3(c.x,y,c.y)+p; vC=c+position.xz*${CELL.toFixed(5)}; vU=vec2(normal.y>.5?position.x:position.x+position.z,normal.y>.5?position.z:position.y); vY=w.y; vDark=aC.w; if(y<-${(DEEP - 4).toFixed(1)}) w=vec3(0.,-9e3,0.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(w,1.);
      }`, CHL + `
      varying vec2 vC, vU; varying vec3 vN; varying float vY, vDark, vK; uniform float uTime;
      void main(){ vec3 c, L=normalize(vec3(-.5,.8,-.35)); float l=.35+.75*max(0.,dot(normalize(vN),L));
        if(abs(vU.x)<=.5&&vN.y>.0&&abs(vU.y)<=.5&&vK<=0.) c=seen(vC); else c=mix(vec3(.714,1.,0.),vec3(.055,.063,.068),vDark)*l;
        if(vN.y<=.3&&vK<=0.) c=vec3(.10,.115,.122)*(.4+l)+vec3(.2)*smoothstep(-.12,0.,vU.y);
        gl_FragColor=vec4(c*exp(min(vY,0.)/42.),1.);
      }`)); m.frustumCulled = false; return m;
  }

  /* ---------- Every frame ---------- */
  const M = new T.Matrix4(), O = new T.Matrix4(), scl = new T.Vector3(), q1 = new T.Quaternion(), pr = new T.Matrix4(); let S = 1, D = 0;
  // World metres for each millimetre of paper, and how deep the island still is.
  function stage(t) { const u = calmed ? 1 : ss(RISE[0], RISE[1], t), v = calmed ? 1 : ss(SPREAD[0], SPREAD[1], t); D = depth(u); const r = Math.min(HALF - STEP / DROP * Math.max(0, D) - 3.4, 49) + 15 * v; S = 66 / r; U.uAir.value = 66.5 + 17 * v; }
  // Up is stretched about the level of the sea: a model on a table reads better a little taller than life. It settles to true height on the way in.
  const lift = k => { O.makeScale(1, 1 / k, 1).setPosition(0, SEA - SEA / k, 0); return O; };
  /* Called by the game where it would place its own title camera. True: the phone is the camera. */
  Z.place = function () {
    if (Z.state !== 'looking' && Z.state !== 'holding') return false; tick(); Z.on = false; if (!eye) { camera.matrixAutoUpdate = true; return false; } stage(Z.t);
    const { R, t, f, w, h } = eye, vw = window.innerWidth, vh = window.innerHeight, k = Math.max(vw / w, vh / h), o = [R[0] * CX + R[1] * CY + t[0], R[3] * CX + R[4] * CY + t[1], R[6] * CX + R[7] * CY + t[2]], off = D * S + SEA, nr = 8 * S, fr = 5000 * S;
    M.set(R[0], -R[2], R[1], o[0] * S, -R[3], R[5], -R[4], -o[1] * S, -R[6], R[8], -R[7], -o[2] * S, 0, 0, 0, 1); O.makeTranslation(0, -off, 0); M.multiply(O).invert(); M.decompose(camera.position, camera.quaternion, scl); camera.matrixAutoUpdate = false; camera.matrix.copy(M).premultiply(lift(TALL)); camera.matrixWorldNeedsUpdate = true;
    pr.set(2 * f * k / vw, 0, 0, 0, 0, 2 * f * k / vh, 0, 0, 0, 0, -(fr + nr) / (fr - nr), -2 * fr * nr / (fr - nr), 0, 0, -1, 0); camera.projectionMatrix.copy(pr); camera.projectionMatrixInverse.copy(pr).invert(); camera.fov = 2 * Math.atan(vh / 2 / (f * k)) * 180 / Math.PI;
    G.cam.fin = camera.position.clone(); G.cam.aim = 0; q1.copy(camera.quaternion); return Z.on = true;
  };
  /* After the game has placed its own camera on the way in: start from exactly how the phone was held. */
  Z.after = function () { if (!grp || !Z.on) return; const b = G.cam.blend, k = 1 - ss(0, .42, b); if (k > 0) camera.quaternion.slerp(q1, k); camera.updateMatrix(); camera.matrix.premultiply(lift(1 + (TALL - 1) * (1 - ss(.05, .8, b)))); camera.matrixWorldNeedsUpdate = true; camera.updateProjectionMatrix(); const a = camera.projectionMatrix.elements, c = pr.elements; for (let i = 0; i < 16; i++) if (i !== 10 && i !== 14) a[i] += (c[i] - a[i]) * k; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); };
  /* On paper the shrines are machined and the sand is coarse, so they read from an arm's length away. On the way in they come loose again. */
  const solids = [...W.solids, W.lock], big = [2.0, 1.9, 1.9, 1.9, 1.7, 1.8, 1.6, 1.7, 1.5], sand = [W.near, W.far, W.plates].map(m => [m.material.uniforms.uRad, m.material.uniforms.uRad.value]), full = [0, 0], half = [0, 0];
  function dress(k) {
    solids.forEach((g, i) => { g.userData.u.uHard.value = k; g.userData.u.uGlow.value = k * .16; g.scale.setScalar(1 + (big[i] - 1) * k); }); sand.forEach(([u, v], i) => { u.value = i ? v * (1 + k * (i === 2 ? 1.1 : .1)) : u.value; }); U.uPx.value *= 1 + k * .85;
    W.columns.visible = k <= 0; [W.near, W.far].forEach((m, i) => { const g = m.geometry, n = g.drawRange.count; if (k > .5) { if (!full[i] || n !== half[i]) { full[i] = n; half[i] = Math.floor((isFinite(n) ? n : m.userData.n || g.attributes.position.count) * .5); g.setDrawRange(0, half[i]); } } else if (full[i]) { if (n === half[i]) g.setDrawRange(0, full[i]); full[i] = 0; } });
    // out here only the numbers, each over its own gate and in its colour: the names are on the page
    W.signs.forEach((m, i) => { const u = m.userData, paper = k > .5; m.geometry.setDrawRange(0, paper ? 12 : Infinity); u.uHalo.value = paper ? 1 : 0; u.uDrop.value = paper ? SW.GAMES[i].lines.length + .55 : 0; if (!paper) { u.uInk.value.set(.914, .902, .863); return; } const q = SW.at(i, 7.4, 0), g = SW.places && SW.places.all[i] && SW.places.all[i].gate; if (!roofs[i] && g) { g.updateMatrixWorld(true); roofs[i] = new T.Box3().setFromObject(g).max.y; }
      u.uScale.value *= 1.18; u.uAt.value.set(q[0], (roofs[i] || SW.PH[i] + 11) + .9, q[1]); if (SW.TINT) u.uInk.value.set(...SW.TINT[i][0].map(v => .35 + .65 * v)); tags[i] = px(a0.copy(u.uAt.value)); });
  }
  /* Touch a shrine. A picture stands where nothing is in front of it: past the far shore as you see it now. It leans back to meet your eye. If you walk round the page it lies down and gets up again on the new far side. */
  const a0 = new T.Vector3(), a1 = new T.Vector3(), away = new T.Vector2(0, -1); let turned = 0, lean = .5;
  function facing() { const e = camera.matrix.elements; let x = e[4] / Math.hypot(e[4], e[5] * TALL, e[6]) - e[8] / Math.hypot(e[8], e[9] * TALL, e[10]), z = e[6] / Math.hypot(e[4], e[5] * TALL, e[6]) - e[10] / Math.hypot(e[8], e[9] * TALL, e[10]); const l = Math.hypot(x, z) || 1; away.set(x / l, z / l); }
  function spot(i) { const c = SW.C[i], b = c[0] * away.x + c[1] * away.y, cc = c[0] * c[0] + c[1] * c[1] - 71 * 71, s = -b + Math.sqrt(b * b - cc); return [c[0] + away.x * s, H.SEA, c[1] + away.y * s]; }
  function pick(i) {
    if (Z.up >= 0) H.on[Z.up] = 0; const same = i === Z.up; Z.up = same ? -1 : i; if (!same) { facing(); H.on[i] = 1; H.won[i] = 0; if (H.form[i] > 0) H.next[i] = spot(i); else H.at[i].set(...spot(i)); H.pages[i].userData.u.uKick.value = .4; A.rise(GM[i].hz); }
    if (Z.onpick) Z.onpick(Z.up);
  }
  const px = v => { v.project(camera); return [(v.x + 1) / 2 * window.innerWidth, (1 - v.y) / 2 * window.innerHeight]; };
  Z.tap = function (x, y) {
    if (Z.state !== 'holding' || !(calmed || Z.t > SPREAD[1])) return; let best = 1e9, i = -1;
    SW.C.slice(0, 8).forEach((c, k) => { const p = px(a0.set(c[0], SW.PH[k], c[1])), q = px(a1.copy(W.signs[k].userData.uAt.value)), dx = q[0] - p[0], dy = q[1] - p[1], u = cl(((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1), d = Math.hypot(x - p[0] - dx * u, y - p[1] - dy * u); if (d < best) { best = d; i = k; } });
    const r = px(a0.set(8.5, 1, 0)), o = px(a1.set(0, 1, 0)), near = Math.max(32, Math.hypot(r[0] - o[0], r[1] - o[1])); if (best < near) { U.uPulse.value.set(SW.C[i][0], SW.C[i][1], 0, 1); A.strike(GM[i].hz); pick(i); return; }
    // Anywhere else on the sand: a ring runs out from your finger.
    a0.set(x / window.innerWidth * 2 - 1, 1 - y / window.innerHeight * 2, -1).unproject(camera); a1.set(x / window.innerWidth * 2 - 1, 1 - y / window.innerHeight * 2, 1).unproject(camera).sub(a0); const s = (1 - a0.y) / a1.y, X = a0.x + a1.x * s, Y = a0.z + a1.z * s; if (s > 0 && Math.hypot(X, Y) < 66) { U.uPulse.value.set(X, Y, 0, 1); A.strike(GM[i].hz); }
  };
  document.getElementById('view').addEventListener('click', e => Z.tap(e.clientX, e.clientY));
  function pictures(dt) {
    H.rate = 1.3; H.fast = .62; tallness.value = fit; H.echo.forEach(m => { m.visible = false; }); H.pages.forEach((m, i) => { const f = H.form[i]; if (f >= 1 && !H.won[i]) { H.won[i] = 1; if (H.onset) H.onset(i); } });
    let k = -1; H.form.forEach((f, i) => { if (f > 0 && (k < 0 || i === Z.up)) k = i; }); unfold(k);
    if (Z.up < 0) return; const i = Z.up, e = camera.matrix.elements; facing(); const p = H.at[i], l = Math.hypot(p.x, p.z); turned = (p.x * away.x + p.z * away.y) / l < .35 && !H.next[i] ? turned + dt : 0; if (turned > .7) { turned = 0; H.next[i] = spot(i); H.won[i] = 0; A.rise(GM[i].hz); }
    const to = .62 * Math.atan2(TALL * (e[13] - SEA), Math.hypot(e[12] - p.x, e[14] - p.z)); lean += (to - lean) * Math.min(1, dt * 5); U.uStand.value.set(TALL, lean, 20); const want = room(p); fit = H.form[i] > .02 ? fit + (want - fit) * Math.min(1, dt * 4) : want;
  }
  // The card opens as the sand arrives, from the foot up, and folds before the sand is gone.
  function unfold(k) { const c = card.material.uniforms, f = k < 0 ? 0 : H.form[k], v = f <= 0 ? 0 : H.on[k] && !H.next[k] ? ss(.16, .8, f) : ss(.5, 1, f); card.visible = v > .01; box = null; if (v > .01) { c.uAt.value.copy(H.at[k]); c.uForm.value = v; frame(H.at[k], 25.3 * tallness.value * v, 7.8 * tallness.value); } }
  // Where the card is on the screen, and where each number is: a number that would stand on the card steps aside. While the island is still coming up, none: the walls of the shaft say the names.
  let box = null; const tags = [], roofs = [];
  function frame(at, h, w) { const e = camera.matrix.elements, st = U.uStand.value, l = Math.hypot(e[12] - at.x, e[14] - at.z) || 1, fx = (e[12] - at.x) / l, fz = (e[14] - at.z) / l; box = [1e9, 1e9, -1e9, -1e9]; for (const [x, y] of [[-w, 0], [w, 0], [-w, h], [w, h]]) { const s = y * st.x * Math.sin(st.y), q = px(a0.set(at.x + fz * x * st.x - fx * s, at.y + y * Math.cos(st.y), at.z - fx * x * st.x - fz * s)); box = [Math.min(box[0], q[0]), Math.min(box[1], q[1]), Math.max(box[2], q[0]), Math.max(box[3], q[1])]; } }
  Z.over = i => { if (!calmed && Z.t < SPREAD[0]) return true; const q = tags[i]; return !!(box && q && q[0] > box[0] - 12 && q[0] < box[2] + 12 && q[1] > box[1] - 8 && q[1] < box[3] + 8); };
  const tallness = H.pages[0].userData.u.uTall;
  // How tall it may be: as tall as it goes without leaving the top of the screen. Held upright, the words up there keep their place too.
  let fit = HIGH; function room(at) { const keep = box, top = Z.roof !== undefined ? Z.roof : window.innerHeight > window.innerWidth ? window.innerHeight * .145 : 10; let t = HIGH; for (; t > .9; t -= .1) { frame(at, 25.3 * t, 7.8 * t); if (box[1] >= top) break; } box = keep; return t; }
  /* What a picture stands on: the plate the code was printed on, bone rim, one fine line, four corners cut, standing up. The layers of the cover come forward from it. */
  const card = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { uAt: { value: new T.Vector3() }, uEye: H.pages[0].userData.u.uEye, uTall: tallness, uForm: { value: 0 }, uStand: U.uStand },
    vertexShader: `uniform vec3 uAt, uEye, uStand; uniform float uTall, uForm; varying vec2 vM; void main(){ vec3 to=uEye-uAt; float D=max(length(to.xz),1.), ht=24.*uTall, wd=ht*.5625; vec3 f=vec3(to.x,0.,to.z)/D, r=vec3(f.z,0.,-f.x); vM=vec2(position.x*wd*1.16,(position.y+.5)*ht*1.10-ht*.046); vec2 q=vM*vec2(1.,uForm); vec3 p=uAt+r*q.x*uStand.x+vec3(0.,q.y*cos(uStand.y),0.)-f*q.y*uStand.x*sin(uStand.y); p-=normalize(uEye-p)*.6*uTall; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `precision highp float; varying vec2 vM; uniform float uTall, uForm; void main(){ float ht=24.*uTall; vec2 h=vec2(ht*.5625*1.16,ht*1.10)*.5, q=abs(vM-vec2(0.,h.y-ht*.046)); float cut=ht*.085, d=max(max(q.x-h.x,q.y-h.y),(q.x+q.y-h.x-h.y+cut)*.7071); if(d>0.) discard; float aa=fwidth(d)*.7, rim=smoothstep(-1.85-aa,-1.85+aa,d)*(1.-smoothstep(-aa,aa,.17-abs(d+.72))); gl_FragColor=vec4(mix(vec3(.026,.031,.034),vec3(.914,.902,.863)*.90,rim),1.); }` }));
  card.frustumCulled = false; card.visible = false; card.renderOrder = -5;
  /* Last thing before the picture is drawn. */
  Z.draw = function (dt) {
    if (!grp) return; const inside = G.state !== 'title', b = G.cam.blend, held = !!eye; Q.uTime.value = G.t; Q.uView.value.set(window.innerWidth, window.innerHeight);
    if (inside) { camera.layers.mask = 3; if (!Z.gone) { Z.gone = true; run++; if (Z.up >= 0) H.on[Z.up] = 0; Z.up = -1; over(stream); } const k = ss(0, .5, b); Q.uGo.value = k; quad.visible = k < 1; if (dome) dome.visible = k >= 1; lid.visible = shaft.visible = blocks.visible = false; U.uAir.value = Z.on ? 79.5 + 600 * k * k : 0; let f = 0, j = -1; H.form.forEach((v, i) => { if (v > f) { f = v; j = i; } }); unfold(j); if (f > 0) tallness.value = fit; U.uFogK.value = .009 * ss(.1, .95, b); if (Z.on) dress(1 - ss(.15, .8, b)); if (b >= 1) { H.clear(); G.seen = 0; U.uStand.value.set(1, 0, 0); H.rate = H.fast = 0; dress(0); camera.matrixAutoUpdate = true; U.uAir.value = 0; [quad, grp, card].forEach(o => { scene.remove(o); }); grp = null; camera.layers.mask = 1; camera.updateProjectionMatrix(); set('off'); G.air = null; } return; }
    calmed = G.calm; Q.uGo.value = 0; Q.uOn.value = held ? 1 : 0; quad.visible = !!tex; const t = Z.t; if (held && !Z.wait) { Z.t += dt; sound(was, Z.t); was = Z.t; }
    // One picture in which none of it can be seen, while the phone is still looking for the page: the graphics card builds its programs now and not in the middle of the show.
    if (!grp.warm) { grp.warm = true; [grp, shaft, lid, blocks, card].forEach(o => { o.visible = true; }); grp.matrix.makeScale(0, 0, 0); grp.matrixWorldNeedsUpdate = true; card.layers.enable(1); card.material.uniforms.uForm.value = 0; camera.layers.mask = 2; return; }
    // Without the page in view there is nothing to stand on.
    Z.hide(!held); grp.visible = held; if (!held) { card.visible = false; return; } grp.matrix.makeScale(S, S / TALL, S).setPosition(0, SEA + D * S / TALL, 0); grp.matrixWorldNeedsUpdate = true;
    const kn = Q.uKnock.value; KNOCK.forEach((k, i) => kn.setComponent(i, calmed ? 0 : Math.max(0, t - k))); Q.uFall.value = calmed ? 9 : t - FALL; blocks.visible = t < FALL + 1.6 && !calmed; shaft.visible = lid.visible = t > FALL || calmed; Q.uGlow.value = ss(FALL, FALL + .6, t); Q.uLift.value = D * CAR;
    let j = -1; KNOCK.forEach((k, i) => { if (t > k) j = i; }); const a = j < 0 ? -1 : t - KNOCK[j]; if (a >= 0 && !calmed) Q.uRip.value.set(20 + a * 150, 26 + a * 20, Math.exp(-a * 2.1) * (1 - ss(1.1, 1.6, a))); else Q.uRip.value.z = 0;
    U.uFogK.value = 0; dress(1); pictures(dt); if (t >= REST && !Z.told) { Z.told = 1; if (Z.onpick) Z.onpick(-2); }
  };
  // The island is only there while the page is, and once there is a hole to see it through. The camera and the paper are drawn on a layer of their own.
  Z.hide = on => { camera.layers.mask = on || !(calmed || Z.t > FALL + .1) ? 2 : 3; };
  function sound(a, b) { const at = t => a < t && b >= t; if (calmed) { if (at(.05)) A.unlock(); return; } KNOCK.forEach((k, i) => { if (at(k)) A.tooth(SW.GAMES[i].hz); }); for (let i = 0; i < 26; i++) if (at(FALL + .1 + i * .045)) A.pop(); if (at(RISE[0])) A.rise(55); FLOOR.forEach((k, i) => { if (at(k)) A.set(GM[i].hz, .95, i === 7); }); if (A.land && at(RISE[1] - .15)) A.land(false, 2.4); if (at(SPREAD[1] - .35)) [55, 187, 374, 583].forEach(A.strike); }
  Z.info = () => ({ S, D, t: Z.t, state: Z.state });
})();
