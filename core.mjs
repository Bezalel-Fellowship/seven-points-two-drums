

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


console.log("intertwines:", intertwines, " checks:", checks);
console.log("negative control:", brokenCheck);
