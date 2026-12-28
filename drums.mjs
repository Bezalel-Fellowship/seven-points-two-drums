

/* ══ GL(3,2) ═══════════════════════════════════════════════════════════════
   A matrix is three rows, each a 3-bit integer (bit j = entry in column j).
   A vector is a 3-bit integer. Packed to a 9-bit key for use in sets/maps. */

const pack   = (r0, r1, r2) => r0 | (r1 << 3) | (r2 << 6);
const rows   = k => [k & 7, (k >> 3) & 7, (k >> 6) & 7];
const par    = n => { n ^= n >> 2; n ^= n >> 1; return n & 1; };
const applyM = (k, v) => { const r = rows(k);
  return par(r[0] & v) | (par(r[1] & v) << 1) | (par(r[2] & v) << 2); };

function mul(a, b) {              // (a·b) — row i of the product is the XOR of
  const ra = rows(a), rb = rows(b);   // those rows of b selected by row i of a
  const out = ra.map(r => {
    let s = 0;
    for (let k = 0; k < 3; k++) if (r & (1 << k)) s ^= rb[k];
    return s;
  });
  return pack(out[0], out[1], out[2]);
}

const ID = pack(1, 2, 4);

// Enumerate: rows independent ⟺ r0 ≠ 0, r1 ∉ {0, r0}, r2 ∉ span(r0, r1).
const G = [];
for (let r0 = 1; r0 < 8; r0++)
  for (let r1 = 1; r1 < 8; r1++) {
    if (r1 === r0) continue;
    for (let r2 = 1; r2 < 8; r2++)
      if (r2 !== r0 && r2 !== r1 && r2 !== (r0 ^ r1)) G.push(pack(r0, r1, r2));
  }

const inv = new Map();
for (const a of G) for (const b of G) if (mul(a, b) === ID) { inv.set(a, b); break; }

/* conjugacy classes, by closure under g·x·g⁻¹ */
const classOf = new Map();
const classes = [];
for (const x of G) {
  if (classOf.has(x)) continue;
  const members = new Set();
  for (const g of G) members.add(mul(mul(g, x), inv.get(g)));
  const idx = classes.length;
  for (const m of members) classOf.set(m, idx);
  classes.push({ rep: x, members, size: members.size, order: elemOrder(x) });
}
classes.sort((a, b) => a.order - b.order || a.size - b.size);
classes.forEach((c, i) => { for (const m of c.members) classOf.set(m, i); });

function elemOrder(x) { let n = 1, y = x; while (y !== ID) { y = mul(y, x); n++; } return n; }

/* ══ the seven points and the seven lines ═════════════════════════════════ */

const POINTS = [1, 2, 3, 4, 5, 6, 7];                       // non-zero vectors
const LINES  = [];                                          // {a, b, a^b}
for (let a = 1; a < 8; a++)
  for (let b = a + 1; b < 8; b++) {
    const c = a ^ b;
    if (c > b) LINES.push([a, b, c]);
  }
const lineKey = L => L.slice().sort((x, y) => x - y).join(",");
const LINE_INDEX = new Map(LINES.map((L, i) => [lineKey(L), i]));
const actOnLine  = (g, i) => LINE_INDEX.get(lineKey(LINES[i].map(p => applyM(g, p))));

/* stabilisers: of the point 1, and of the line {1,2,3} */
const LINE0 = LINES.findIndex(L => lineKey(L) === "1,2,3");
const Hpt = G.filter(g => applyM(g, 1) === 1);
const Hln = G.filter(g => actOnLine(g, LINE0) === LINE0);

/* ══ the comparisons ══════════════════════════════════════════════════════ */

const setOf     = A => new Set(A);
const sameSet   = (A, B) => A.size === B.size && [...A].every(x => B.has(x));
const conjugate = (A, g) => setOf([...A].map(x => mul(mul(g, x), inv.get(g))));

function findConjugator(A, B) {                 // returns g with gAg⁻¹ = B, or null
  const sA = setOf(A), sB = setOf(B);
  for (const g of G) if (sameSet(conjugate(sA, g), sB)) return g;
  return null;
}
function classVector(A) {                        // |A ∩ C| for each class C
  const v = new Array(classes.length).fill(0);
  for (const x of A) v[classOf.get(x)]++;
  return v;
}
const vecEq = (u, v) => u.length === v.length && u.every((x, i) => x === v[i]);

const vPt = classVector(Hpt), vLn = classVector(Hln);
const conjugator = findConjugator(Hpt, Hln);
const gassmann   = vecEq(vPt, vLn);

/* ══ intertwiners: orbits of G on (point, line) ═══════════════════════════ */

const orbits = [];
const seenPair = new Set();
for (const p of POINTS) for (let l = 0; l < LINES.length; l++) {
  const key = p + ":" + l;
  if (seenPair.has(key)) continue;
  const orb = new Set();
  for (const g of G) orb.add(applyM(g, p) + ":" + actOnLine(g, l));
  for (const k of orb) seenPair.add(k);
  orbits.push(orb);
}
const incidence = POINTS.map(p => LINES.map(L => L.includes(p) ? 1 : 0));

/* The property that makes the incidence matrix a translator between the two
   seven-element actions: it is unchanged when the group moves both indices.
   Checked exhaustively rather than asserted — 168 × 7 × 7 comparisons. */
let intertwines = true, checks = 0;
for (const g of G)
  for (let pi = 0; pi < POINTS.length; pi++)
    for (let li = 0; li < LINES.length; li++) {
      checks++;
      const p2 = POINTS.indexOf(applyM(g, POINTS[pi]));
      const l2 = actOnLine(g, li);
      if (incidence[pi][li] !== incidence[p2][l2]) intertwines = false;
    }

/* Negative control: a matrix that is NOT in the group must break the property,
   or the check above is not testing anything. A non-invertible bit matrix is
   used because it moves the points without preserving the geometry. */
const brokenCheck = (() => {
  const bad = pack(1, 2, 3);                      // rows dependent: 1 ⊕ 2 = 3
  if (G.includes(bad)) return "control invalid — that matrix IS in the group";
  for (let pi = 0; pi < POINTS.length; pi++)
    for (let li = 0; li < LINES.length; li++) {
      const p2 = POINTS.indexOf(applyM(bad, POINTS[pi]));
      if (p2 < 0) return "broken, as required";   // collapses a point to zero
      const l2 = actOnLine(bad, li);
      if (l2 === undefined) return "broken, as required";
      if (incidence[pi][li] !== incidence[p2][l2]) return "broken, as required";
    }
  return "NOT broken — the check cannot discriminate";
})();



  /* Unfold seven copies of one triangle, gluing per an involution triple. The tiles
     are derived here, not pasted: an involution's action on the seven points (and on
     the seven lines) gives the gluing, and each glued edge is a reflection. */
  const sub = (p, q) => [p[0] - q[0], p[1] - q[1]];
  function reflect(p, A, B) {
    const d = sub(B, A), L2 = d[0] * d[0] + d[1] * d[1];
    const t = ((p[0] - A[0]) * d[0] + (p[1] - A[1]) * d[1]) / L2;
    return [2 * (A[0] + t * d[0]) - p[0], 2 * (A[1] + t * d[1]) - p[1]];
  }
  const reflectTri = (T, k) => {                // edge k is opposite vertex k
    const out = T.slice();
    out[k] = reflect(T[k], T[(k + 1) % 3], T[(k + 2) % 3]);
    return out;
  };
  const permPoints = g => POINTS.map(p => POINTS.indexOf(applyM(g, p)));
  const permLines  = g => LINES.map((_, i) => actOnLine(g, i));

  function unfold(perms, base) {
    const placed = new Array(7).fill(null);
    placed[0] = base;
    const q = [0];
    while (q.length) {
      const i = q.shift();
      for (let k = 0; k < 3; k++) {
        const j = perms[k][i];
        if (j === i || placed[j]) continue;
        placed[j] = reflectTri(placed[i], k); q.push(j);
      }
    }
    return placed.some(t => !t) ? null : placed;
  }

  const involutions = G.filter(g => g !== ID && mul(g, g) === ID);
  const generates = gens => {
    const seen = new Set([ID]), st = [ID];
    while (st.length) { const x = st.pop();
      for (const g of gens) { const y = mul(x, g); if (!seen.has(y)) { seen.add(y); st.push(y); } } }
    return seen.size === G.length;
  };
  const BASE = [[0, 0], [1, 0], [0, 1]];        // right isosceles, unit legs

  // Same search as the offline script: first generating triple whose two unfoldings
  // both place seven non-overlapping tiles. Deterministic — no randomness, no seed.
  let A = null, B = null, GENS = null;
  outer:
  for (let i = 0; i < involutions.length; i++)
  for (let j = i + 1; j < involutions.length; j++)
  for (let k = j + 1; k < involutions.length; k++) {
    const gens = [involutions[i], involutions[j], involutions[k]];
    if (!generates(gens)) continue;
    const a = unfold(gens.map(permPoints), BASE), b = unfold(gens.map(permLines), BASE);
    if (a && b && !selfOverlap(a) && !selfOverlap(b)) { A = a; B = b; GENS = gens; break outer; }
  }

  function selfOverlap(tiles) {
    const cr = (u, v) => u[0] * v[1] - u[1] * v[0];
    for (let i = 0; i < 7; i++) for (let j = i + 1; j < 7; j++) {
      let sep = false;
      for (const [X, Y] of [[tiles[i], tiles[j]], [tiles[j], tiles[i]]]) {
        for (let e = 0; e < 3 && !sep; e++) {
          const p = X[e], q = X[(e + 1) % 3];
          const n = [-(q[1] - p[1]), q[0] - p[0]];
          const px = X.map(v => v[0] * n[0] + v[1] * n[1]);
          const py = Y.map(v => v[0] * n[0] + v[1] * n[1]);
          const tol = 1e-9;
          if (Math.min(...py) >= Math.max(...px) - tol) sep = true;
          if (Math.max(...py) <= Math.min(...px) + tol) sep = true;
        }
        if (sep) break;
      }
      if (!sep) return true;
    }
    return false;
  }

  const area = ts => ts.reduce((s, T) =>
    s + Math.abs((T[1][0]-T[0][0])*(T[2][1]-T[0][1]) - (T[1][1]-T[0][1])*(T[2][0]-T[0][0])) / 2, 0);

  const ok = !!(A && B);
  
console.log("found:", !!(A && B));
if (A) {
  console.log("gens:", GENS.map(g=>rows(g).map(x=>x.toString(2).padStart(3,"0")).join("")).join(" "));
  console.log("area A:", area(A), " area B:", area(B));
  const r = t => JSON.stringify(t.map(v=>v.map(x=>+x.toFixed(4))));
  console.log("A tiles:", A.map(r).join(" "));
  console.log("B tiles:", B.map(r).join(" "));
}
