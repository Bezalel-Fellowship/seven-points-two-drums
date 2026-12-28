/* Finish the drums.
 *
 * The artifact stops short of drawing the two isospectral domains, because turning
 * the Gassmann triple into two specific polygons needs an unfolding it does not
 * derive. This derives it.
 *
 * The construction (Buser-Conway-Doyle-Semmler): take one triangle, label its three
 * edges a, b, c. Choose three involutions of GL(3,2) that generate the group. Each
 * acts on the seven points and on the seven lines. Those two actions give two
 * different rules for gluing seven copies of the triangle edge to edge -- and the
 * resulting pair of planar domains has the same Dirichlet spectrum.
 *
 * Why a tree, and why that matters: every involution of GL(3,2) is a transvection,
 * fixing a 2-dimensional subspace pointwise. On the seven points that is 3 fixed and
 * 2 transpositions; by duality the same on the seven lines. Three involutions
 * therefore contribute exactly 6 glued edges to 7 triangles -- and a connected graph
 * with 7 nodes and 6 edges is a tree. A tree unfolds into the plane with no
 * consistency condition at all. That is the whole reason this construction closes.
 */

/* ── GL(3,2), as in the artifact ─────────────────────────────────────────── */
const pack = (r0, r1, r2) => r0 | (r1 << 3) | (r2 << 6);
const rows = k => [k & 7, (k >> 3) & 7, (k >> 6) & 7];
const par  = n => { n ^= n >> 2; n ^= n >> 1; return n & 1; };
const applyM = (k, v) => { const r = rows(k);
  return par(r[0] & v) | (par(r[1] & v) << 1) | (par(r[2] & v) << 2); };
function mul(a, b) {
  const ra = rows(a), rb = rows(b);
  const out = ra.map(r => { let s = 0;
    for (let k = 0; k < 3; k++) if (r & (1 << k)) s ^= rb[k]; return s; });
  return pack(out[0], out[1], out[2]);
}
const ID = pack(1, 2, 4);
const G = [];
for (let r0 = 1; r0 < 8; r0++) for (let r1 = 1; r1 < 8; r1++) {
  if (r1 === r0) continue;
  for (let r2 = 1; r2 < 8; r2++)
    if (r2 !== r0 && r2 !== r1 && r2 !== (r0 ^ r1)) G.push(pack(r0, r1, r2));
}
const POINTS = [1, 2, 3, 4, 5, 6, 7];
const LINES = [];
for (let a = 1; a < 8; a++) for (let b = a + 1; b < 8; b++) {
  const c = a ^ b; if (c > b) LINES.push([a, b, c]);
}
const lineKey = L => L.slice().sort((x, y) => x - y).join(",");
const LI = new Map(LINES.map((L, i) => [lineKey(L), i]));
const actLine = (g, i) => LI.get(lineKey(LINES[i].map(p => applyM(g, p))));

const permPoints = g => POINTS.map(p => POINTS.indexOf(applyM(g, p)));
const permLines  = g => LINES.map((_, i) => actLine(g, i));

const involutions = G.filter(g => g !== ID && mul(g, g) === ID);

function generates(gens) {
  const seen = new Set([ID]); const stack = [ID];
  while (stack.length) {
    const x = stack.pop();
    for (const g of gens) { const y = mul(x, g); if (!seen.has(y)) { seen.add(y); stack.push(y); } }
  }
  return seen.size === G.length;
}

/* ── geometry ────────────────────────────────────────────────────────────── */
const EPS = 1e-9;
const sub = (p, q) => [p[0] - q[0], p[1] - q[1]];
const cross = (u, v) => u[0] * v[1] - u[1] * v[0];

function reflect(p, A, B) {                 // reflect point p in the line AB
  const d = sub(B, A), L2 = d[0] * d[0] + d[1] * d[1];
  const t = ((p[0] - A[0]) * d[0] + (p[1] - A[1]) * d[1]) / L2;
  const f = [A[0] + t * d[0], A[1] + t * d[1]];
  return [2 * f[0] - p[0], 2 * f[1] - p[1]];
}

/* Triangle i is [v0, v1, v2]. Edge k is the one OPPOSITE vertex k, i.e. the segment
   (v[(k+1)%3], v[(k+2)%3]). Reflecting across edge k moves only vertex k, so the
   neighbour's vertices stay index-aligned -- which is what keeps the edge labels
   consistent across the whole unfolding without any extra bookkeeping. */
function reflectTri(T, k) {
  const A = T[(k + 1) % 3], B = T[(k + 2) % 3];
  const out = T.slice();
  out[k] = reflect(T[k], A, B);
  return out;
}

function triArea(T) { return Math.abs(cross(sub(T[1], T[0]), sub(T[2], T[0]))) / 2; }

/* Interiors overlap? Separating-axis on the 6 edge normals, with a tolerance, so
   triangles meeting exactly along an edge or at a vertex do NOT count as overlapping. */
function overlaps(P, Q) {
  for (const [A, B] of [[P, Q], [Q, P]]) {
    for (let i = 0; i < 3; i++) {
      const p = A[i], q = A[(i + 1) % 3];
      const n = [-(q[1] - p[1]), q[0] - p[0]];
      const projA = A.map(v => v[0] * n[0] + v[1] * n[1]);
      const projB = B.map(v => v[0] * n[0] + v[1] * n[1]);
      const tol = 1e-7 * (Math.max(...projA.map(Math.abs)) + 1);
      if (Math.min(...projB) >= Math.max(...projA) - tol) return false;
      if (Math.max(...projB) <= Math.min(...projA) + tol) return false;
    }
  }
  return true;
}

/* ── unfold one gluing rule ──────────────────────────────────────────────── */
function unfold(perms, base) {
  // perms[k] is the permutation of the 7 tiles produced by involution k, and
  // gluing across edge k of a tile follows it.
  const placed = new Array(7).fill(null);
  placed[0] = base;
  const order = [0];
  const q = [0];
  while (q.length) {
    const i = q.shift();
    for (let k = 0; k < 3; k++) {
      const j = perms[k][i];
      if (j === i || placed[j]) continue;
      placed[j] = reflectTri(placed[i], k);
      order.push(j); q.push(j);
    }
  }
  if (placed.some(t => t === null)) return { ok: false, why: "gluing graph is disconnected" };

  // A tree has no cycles to check, but assert the edge count anyway: if it is not 6
  // the graph is not a tree and this whole approach is invalid, silently.
  let edges = 0;
  for (let k = 0; k < 3; k++) for (let i = 0; i < 7; i++) if (perms[k][i] > i) edges++;
  if (edges !== 6) return { ok: false, why: `${edges} glued edges, expected 6 (not a tree)` };

  for (let i = 0; i < 7; i++) for (let j = i + 1; j < 7; j++)
    if (overlaps(placed[i], placed[j])) return { ok: false, why: `tiles ${i} and ${j} overlap` };

  return { ok: true, tiles: placed, order };
}

/* Congruence, done properly.
 *
 * The first version of this compared SORTED BOUNDARY EDGE LENGTHS rounded to five
 * places, and reported the two drums as different shapes on the strength of
 * 0.87938 against 0.87939 -- pure floating-point noise from two different reflection
 * paths to the same point. It "found" 626 solutions and every one of them was that.
 * A sorted multiset also throws away the order, which is most of the shape.
 *
 * So: chain the boundary into its closed polygon, read off the cyclic sequence of
 * (edge length, turn angle), and canonicalise it under rotation and reflection.
 * Two simple polygons are congruent exactly when those canonical forms agree, and
 * the comparison is made with a tolerance instead of by string equality.
 */
const VKEY = v => v[0].toFixed(7) + "," + v[1].toFixed(7);

function boundaryLoop(tiles) {
  const count = new Map();          // undirected edge -> times used
  for (const T of tiles) for (let k = 0; k < 3; k++) {
    const p = T[(k + 1) % 3], q = T[(k + 2) % 3];
    const kk = [VKEY(p), VKEY(q)].sort().join("|");
    const e = count.get(kk) || { n: 0, p, q };
    e.n++; count.set(kk, e);
  }
  const edges = [...count.values()].filter(e => e.n === 1);
  if (!edges.length) return null;

  const adj = new Map();
  for (const e of edges) {
    for (const [a, b] of [[e.p, e.q], [e.q, e.p]]) {
      const k = VKEY(a);
      if (!adj.has(k)) adj.set(k, []);
      adj.get(k).push(b);
    }
  }
  // Every boundary vertex of a simple polygon has degree exactly 2. A pinch point
  // (degree 4) means the domain touches itself, which is not a domain we want.
  for (const [, nbrs] of adj) if (nbrs.length !== 2) return null;

  const loop = [edges[0].p];
  let prev = edges[0].p, cur = edges[0].q;
  while (VKEY(cur) !== VKEY(loop[0])) {
    loop.push(cur);
    const [x, y] = adj.get(VKEY(cur));
    const next = VKEY(x) === VKEY(prev) ? y : x;
    prev = cur; cur = next;
    if (loop.length > 64) return null;
  }
  return loop.length === edges.length ? loop : null;   // one loop, not several
}

function turnProfile(loop) {                 // [len, turn] per vertex, in order
  const n = loop.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = loop[i], b = loop[(i + 1) % n], c = loop[(i + 2) % n];
    const u = sub(b, a), v = sub(c, b);
    out.push([Math.hypot(u[0], u[1]), Math.atan2(cross(u, v), u[0] * v[0] + u[1] * v[1])]);
  }
  return out;
}

const profEq = (A, B, tol = 1e-6) =>
  A.length === B.length &&
  A.every((x, i) => Math.abs(x[0] - B[i][0]) < tol && Math.abs(x[1] - B[i][1]) < tol);

function congruent(loopA, loopB) {
  if (!loopA || !loopB || loopA.length !== loopB.length) return false;
  const P = turnProfile(loopA), n = P.length;
  for (const L of [loopB, loopB.slice().reverse()]) {
    const Q = turnProfile(L);
    for (let s = 0; s < n; s++) {
      const rot = Q.map((_, i) => Q[(i + s) % n]);
      if (profEq(P, rot)) return true;
    }
  }
  return false;
}

/* ── the search ──────────────────────────────────────────────────────────── */
const TRIANGLES = {
  "right isosceles (45-45-90)": [[0, 0], [1, 0], [0, 1]],
  "half-equilateral (30-60-90)": [[0, 0], [1, 0], [0, Math.sqrt(3)]],
  "equilateral": [[0, 0], [1, 0], [0.5, Math.sqrt(3) / 2]],
  "3-4-5 right": [[0, 0], [4, 0], [0, 3]],
  "scalene 40-60-80": (() => {
    const a = 40 * Math.PI / 180, b = 60 * Math.PI / 180;
    return [[0, 0], [1, 0], [Math.cos(a) * Math.sin(b) / Math.sin(a + b),
                             Math.sin(a) * Math.sin(b) / Math.sin(a + b)]];
  })(),
};

/* ── controls: prove the congruence test can say both things ─────────────── */
{
  const sq = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const rotated = sq.map(([x, y]) => {
    const t = 0.7; return [x * Math.cos(t) - y * Math.sin(t) + 3, x * Math.sin(t) + y * Math.cos(t) - 2];
  });
  const mirrored = sq.map(([x, y]) => [-x, y]).reverse();
  const rect = [[0, 0], [2, 0], [2, 1], [0, 1]];
  const checks = [
    ["a square is congruent to itself",            congruent(sq, sq),        true],
    ["…to a rotated + translated copy",            congruent(sq, rotated),   true],
    ["…to a mirror image",                         congruent(sq, mirrored),  true],
    ["…but NOT to a 2x1 rectangle",                congruent(sq, rect),      false],
    ["…nor to a polygon with a different edge count", congruent(sq, [[0,0],[1,0],[0,1]]), false],
  ];
  let bad = 0;
  for (const [name, got, want] of checks) {
    if (got !== want) { bad++; console.error(`CONTROL FAILED: ${name} → ${got}, expected ${want}`); }
  }
  if (bad) { console.error("REFUSING to report: the congruence test cannot discriminate."); process.exit(2); }
  console.log(`congruence controls: ${checks.length}/${checks.length} discriminate\n`);
}

/* ── the search ──────────────────────────────────────────────────────────── */
const results = [];
let tried = 0, generating = 0, unfolded = 0, notLoop = 0;

for (let i = 0; i < involutions.length; i++)
for (let j = i + 1; j < involutions.length; j++)
for (let k = j + 1; k < involutions.length; k++) {
  tried++;
  const gens = [involutions[i], involutions[j], involutions[k]];
  if (!generates(gens)) continue;
  generating++;
  const pPerm = gens.map(permPoints);
  const lPerm = gens.map(permLines);
  for (const [tname, base] of Object.entries(TRIANGLES)) {
    const A = unfold(pPerm, base), B = unfold(lPerm, base);
    if (!A.ok || !B.ok) continue;
    unfolded++;
    const la = boundaryLoop(A.tiles), lb = boundaryLoop(B.tiles);
    if (!la || !lb) { notLoop++; continue; }
    if (congruent(la, lb)) continue;             // same shape — not a counterexample
    results.push({ gens, tname, A, B, la, lb });
  }
}

console.log(`involution triples tried:        ${tried}`);
console.log(`…that generate GL(3,2):          ${generating}`);
console.log(`…(triple, triangle) unfolding
   both ways without overlap:    ${unfolded}`);
console.log(`…rejected: boundary pinches or splits: ${notLoop}`);
console.log(`…GENUINELY DIFFERENT SHAPES:     ${results.length}`);
console.log();

if (!results.length) {
  console.log("No pair found. Every unfolding that worked gave two congruent domains,");
  console.log("which would mean this triangle set is too symmetric — try more shapes.");
  process.exit(0);
}

const byTri = {};
for (const r of results) byTri[r.tname] = (byTri[r.tname] || 0) + 1;
console.log("by base triangle:", JSON.stringify(byTri));

const r = results[0];
const area = t => t.reduce((s, x) => s + triArea(x), 0);
console.log("\n── first solution ──");
console.log("  triangle:", r.tname);
console.log("  involutions (rows, binary):",
  r.gens.map(g => rows(g).map(x => x.toString(2).padStart(3, "0")).join("")).join("  "));
console.log("  point-gluing perms:", r.gens.map(permPoints).map(p => p.join("")).join("  "));
console.log("  line-gluing perms: ", r.gens.map(permLines).map(p => p.join("")).join("  "));
console.log("  boundary vertices:  A", r.la.length, " B", r.lb.length);
console.log("  area:               A", area(r.A.tiles).toFixed(9), " B", area(r.B.tiles).toFixed(9),
            area(r.A.tiles).toFixed(9) === area(r.B.tiles).toFixed(9) ? " (equal, as they must be)" : " ** UNEQUAL **");
console.log("  congruent?          ", congruent(r.la, r.lb));

const fmt = L => JSON.stringify(L.map(v => v.map(x => +x.toFixed(6))));
console.log("\n  drum A boundary:", fmt(r.la));
console.log("\n  drum B boundary:", fmt(r.lb));
console.log("\n  drum A tiles:", JSON.stringify(r.A.tiles.map(t => t.map(v => v.map(x => +x.toFixed(6))))));
console.log("\n  drum B tiles:", JSON.stringify(r.B.tiles.map(t => t.map(v => v.map(x => +x.toFixed(6))))));
