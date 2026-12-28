/* Do the two drums actually sound alike?
 *
 * The group theory says they must. This does not consult the group theory: it lays a
 * square grid over each domain, builds the discrete Dirichlet Laplacian, and computes
 * the lowest eigenvalues by Lanczos. If Sunada is right and the construction was
 * carried out correctly, the two lists agree.
 *
 * The grid is not arbitrary. Every edge of these domains is axis-aligned or at 45°
 * through lattice points, and a square grid of spacing 1/N is carried to itself by
 * reflection in any such line. So the discretisation respects the very gluing the
 * construction is built from, and the two discrete operators should be isospectral in
 * their own right -- to machine precision, not merely to discretisation accuracy.
 *
 * Controls, because two lists of similar numbers prove nothing on their own:
 *   · a domain compared with itself must match exactly;
 *   · a THIRD domain of identical area, built from the same seven triangles glued a
 *     different way, must NOT match. If it does, this file is measuring nothing.
 */

const A_TILES = [[[0,0],[1,0],[0,1]],[[0,0],[1,0],[0,-1]],[[1,1],[1,2],[0,1]],
                 [[0,0],[-1,0],[0,-1]],[[1,1],[1,0],[0,1]],[[1,1],[1,0],[2,1]],
                 [[0,2],[1,2],[0,1]]];
const B_TILES = [[[0,0],[1,0],[0,1]],[[0,0],[-1,0],[0,1]],[[1,1],[1,0],[2,1]],
                 [[0,0],[-1,0],[0,-1]],[[1,1],[1,0],[0,1]],[[1,1],[1,2],[0,1]],
                 [[2,0],[1,0],[2,1]]];
/* Control domain: seven of the same triangles in a straight strip — same area, same
   pieces, a gluing the group never produced. */
const C_TILES = [];
for (let i = 0; i < 3; i++) {
  C_TILES.push([[i,0],[i+1,0],[i,1]], [[i+1,1],[i+1,0],[i,1]]);
}
C_TILES.push([[3,0],[4,0],[3,1]]);

/* ── is a point strictly inside the union of the tiles? ──────────────────── */
const cross = (o, a, b) => (a[0]-o[0])*(b[1]-o[1]) - (a[1]-o[1])*(b[0]-o[0]);
function inTriangle(p, T, tol) {                 // >0 strictly inside, 0 on an edge
  const s = [cross(T[0], T[1], p), cross(T[1], T[2], p), cross(T[2], T[0], p)];
  const sign = cross(T[0], T[1], T[2]) > 0 ? 1 : -1;
  const v = s.map(x => x * sign);
  if (v.some(x => x < -tol)) return -1;
  return v.every(x => x > tol) ? 1 : 0;
}
/* A grid point is an unknown when it is inside the union and not on its boundary.
   Being on an INTERNAL edge still counts as inside — those edges are not boundary. */
function isUnknown(p, tiles, tol) {
  let onEdge = false;
  for (const T of tiles) {
    const r = inTriangle(p, T, tol);
    if (r === 1) return true;
    if (r === 0) onEdge = true;
  }
  if (!onEdge) return false;
  // On some triangle's edge: interior to the union iff a tiny disc around it is
  // covered. Test the four grid-neighbours' midpoints in each direction.
  const d = tol * 40;
  for (const [dx, dy] of [[d,0],[-d,0],[0,d],[0,-d],[d,d],[-d,-d],[d,-d],[-d,d]]) {
    const q = [p[0]+dx, p[1]+dy];
    if (!tiles.some(T => inTriangle(q, T, tol/10) >= 0)) return false;
  }
  return true;
}

/* ── discrete Dirichlet Laplacian on a square grid ───────────────────────── */
function buildLaplacian(tiles, N) {
  const h = 1 / N, tol = 1e-9;
  const xs = tiles.flat().map(v => v[0]), ys = tiles.flat().map(v => v[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  const y0 = Math.min(...ys), y1 = Math.max(...ys);
  const nx = Math.round((x1 - x0) * N), ny = Math.round((y1 - y0) * N);

  const idx = new Int32Array((nx + 1) * (ny + 1)).fill(-1);
  const at = (i, j) => (i < 0 || j < 0 || i > nx || j > ny) ? -1 : idx[j * (nx + 1) + i];
  let n = 0;
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const p = [x0 + i * h, y0 + j * h];
    if (isUnknown(p, tiles, tol)) idx[j * (nx + 1) + i] = n++;
  }
  // CSR-ish: for each unknown, its up-to-4 neighbours
  const nbr = new Int32Array(n * 4).fill(-1);
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const k = at(i, j); if (k < 0) continue;
    nbr[k*4+0] = at(i+1, j); nbr[k*4+1] = at(i-1, j);
    nbr[k*4+2] = at(i, j+1); nbr[k*4+3] = at(i, j-1);
  }
  const inv_h2 = 1 / (h * h);
  const apply = (u, out) => {                      // out = A·u, A = -Δ discretised
    for (let k = 0; k < n; k++) {
      let s = 4 * u[k];
      for (let t = 0; t < 4; t++) { const m = nbr[k*4+t]; if (m >= 0) s -= u[m]; }
      out[k] = s * inv_h2;
    }
  };
  return { n, apply, hi: 8 * inv_h2, area: n * h * h };
}

/* ── Lanczos with full reorthogonalisation, on (hi·I − A) ────────────────── */
function lowestEigs(op, want, steps) {
  const { n, apply, hi } = op;
  const V = [], alpha = [], beta = [];
  let v = new Float64Array(n);
  for (let i = 0; i < n; i++) v[i] = Math.sin(i * 12.9898) * 43758.5453 % 1;   // fixed seed
  let nrm = Math.hypot(...[]) || Math.sqrt(v.reduce((s, x) => s + x * x, 0));
  for (let i = 0; i < n; i++) v[i] /= nrm;
  V.push(v);
  const tmp = new Float64Array(n);
  let vPrev = null, b = 0;
  for (let s = 0; s < steps; s++) {
    apply(V[s], tmp);
    const w = new Float64Array(n);
    for (let i = 0; i < n; i++) w[i] = hi * V[s][i] - tmp[i];      // shift-and-flip
    let a = 0; for (let i = 0; i < n; i++) a += w[i] * V[s][i];
    alpha.push(a);
    for (let i = 0; i < n; i++) w[i] -= a * V[s][i] + (vPrev ? b * vPrev[i] : 0);
    for (const u of V) {                                           // full reorth
      let d = 0; for (let i = 0; i < n; i++) d += w[i] * u[i];
      for (let i = 0; i < n; i++) w[i] -= d * u[i];
    }
    b = Math.sqrt(w.reduce((t, x) => t + x * x, 0));
    if (b < 1e-12 || s === steps - 1) break;
    beta.push(b);
    for (let i = 0; i < n; i++) w[i] /= b;
    vPrev = V[s]; V.push(w);
  }
  const theta = symTridiagEigs(alpha, beta);                       // of (hi·I − A)
  return theta.map(t => hi - t).sort((x, y) => x - y).slice(0, want);
}

/* eigenvalues of a symmetric tridiagonal matrix — implicit QL with Wilkinson shift */
function symTridiagEigs(diag, off) {
  const d = diag.slice(), e = off.slice(); e.push(0);
  const n = d.length;
  for (let l = 0; l < n; l++) {
    let iter = 0, m;
    do {
      for (m = l; m < n - 1; m++) {
        const dd = Math.abs(d[m]) + Math.abs(d[m + 1]);
        if (Math.abs(e[m]) <= 1e-15 * dd) break;
      }
      if (m !== l) {
        if (iter++ === 60) break;
        let g = (d[l + 1] - d[l]) / (2 * e[l]);
        let r = Math.hypot(g, 1);
        g = d[m] - d[l] + e[l] / (g + (g >= 0 ? Math.abs(r) : -Math.abs(r)));
        let s = 1, c = 1, p = 0;
        for (let i = m - 1; i >= l; i--) {
          let f = s * e[i], bb = c * e[i];
          r = Math.hypot(f, g);
          e[i + 1] = r;
          if (r === 0) { d[i + 1] -= p; e[m] = 0; break; }
          s = f / r; c = g / r;
          g = d[i + 1] - p;
          r = (d[i] - g) * s + 2 * c * bb;
          p = s * r; d[i + 1] = g + p; g = c * r - bb;
        }
        d[l] -= p; e[l] = g; e[m] = 0;
      }
    } while (m !== l);
  }
  return d;
}

/* ── run ─────────────────────────────────────────────────────────────────── */
const N = Number(process.argv[2] || 20);
const WANT = 8;
let STEPS = Number(process.argv[3] || 0);

/* Lanczos returns the eigenvalues it has CONVERGED, and an under-converged run does
   not say so — it silently omits one and hands back the next, which reads as a
   disagreement between two spectra that are in fact identical. That is exactly what
   the first version of this file reported at N=28: drum B's list was missing 26.60
   and 42.36, and the verdict line called the construction wrong.
   So each spectrum is computed at two Krylov depths and only reported if they agree. */
function converged(op, want) {
  const s1 = STEPS || Math.min(op.n, Math.max(120, Math.round(6 * want + 0.55 * op.n)));
  const s2 = Math.min(op.n, Math.round(s1 * 1.35) + 20);
  const a = lowestEigs(op, want, s1), b = lowestEigs(op, want, s2);
  const drift = Math.max(...a.map((x, i) => Math.abs(x - b[i]))) / Math.max(...b.map(Math.abs));
  return { ev: b, drift, s1, s2 };
}

const label = ["drum A", "drum B", "control strip"];
const sets = [A_TILES, B_TILES, C_TILES];
const specs = [];
let unconverged = 0;
for (let i = 0; i < 3; i++) {
  const op = buildLaplacian(sets[i], N);
  const t0 = Date.now();
  const r = converged(op, WANT);
  specs.push(r.ev);
  if (r.drift > 1e-10) unconverged++;
  console.log(`${label[i].padEnd(14)} unknowns ${String(op.n).padStart(5)}   `
    + `area ${op.area.toFixed(4)}   krylov ${r.s1}/${r.s2}   `
    + `drift ${r.drift.toExponential(2)}${r.drift > 1e-10 ? "  ** NOT CONVERGED **" : ""}   `
    + `${Date.now() - t0} ms`);
}
console.log();
if (unconverged) {
  console.log(`REFUSING to compare: ${unconverged} spectrum/spectra did not converge.`);
  console.log(`An under-converged Lanczos run drops eigenvalues silently, which looks`);
  console.log(`exactly like two domains disagreeing. Re-run with a larger third argument`);
  console.log(`(krylov steps), e.g.  node spectrum.mjs ${N} ${Math.round((STEPS||200) * 1.6)}`);
  process.exit(3);
}

const show = ev => ev.map(x => x.toFixed(6).padStart(12)).join("");
console.log("             " + [...Array(WANT)].map((_, i) => ("λ" + (i + 1)).padStart(12)).join(""));
for (let i = 0; i < 3; i++) console.log(label[i].padEnd(13) + show(specs[i]));
console.log();

const maxDiff = (u, v) => Math.max(...u.map((x, i) => Math.abs(x - v[i])));
const rel = (u, v) => maxDiff(u, v) / Math.max(...u.map(Math.abs));

const dAB = rel(specs[0], specs[1]);
const dAC = rel(specs[0], specs[2]);
console.log(`A vs B   worst relative difference: ${dAB.toExponential(3)}`);
console.log(`A vs C   worst relative difference: ${dAC.toExponential(3)}   <- the control`);
console.log(`A vs A   worst relative difference: ${rel(specs[0], specs[0]).toExponential(3)}`);
console.log();

const verdict =
  rel(specs[0], specs[0]) !== 0 ? "REFUSING: a spectrum does not match itself — the comparison is broken"
  : dAC < 1e-6                  ? "REFUSING: the control matches too — this test cannot tell shapes apart"
  : dAB < 1e-9                  ? `ISOSPECTRAL to machine precision, while the control differs by ${(dAC*100).toFixed(1)}%`
  : dAB < 1e-4                  ? `agree to ${(-Math.log10(dAB)).toFixed(1)} digits; control differs by ${(dAC*100).toFixed(1)}%`
  :                               `NOT isospectral (${dAB.toExponential(2)}) — the construction is wrong somewhere`;
console.log(verdict);
