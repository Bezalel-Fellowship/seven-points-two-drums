// Minimal DOM shim — just enough to run the page's render code and catch a throw.
// It is not a browser; it proves the script does not blow up and that every
// element the script reaches for actually exists in the markup.
import fs from "node:fs";

const html = fs.readFileSync("index.html", "utf8");
const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]));

class Node {
  constructor(tag) {
    this.tag = tag; this.children = []; this.attrs = {}; this.text = "";
    this.style = {}; this.title = ""; this.parentNode = null;
  }
  append(...xs) { for (const x of xs) { this.children.push(x); if (x instanceof Node) x.parentNode = this; } }
  insertBefore(n, ref) {
    const i = this.children.indexOf(ref);
    this.children.splice(i < 0 ? this.children.length : i, 0, n);
    n.parentNode = this; return n;
  }
  set className(v) { this.attrs.class = v; }
  get className() { return this.attrs.class; }
  set textContent(v) { this.text = String(v); }
  get textContent() { return this.text; }
  set innerHTML(v) { this._html = v; }
  get innerHTML() { return this._html || ""; }
  setAttribute(k, v) { this.attrs[k] = v; }
  getAttribute(k) { return this.attrs[k]; }
  addEventListener() {}
}

const touched = new Set();
globalThis.document = {
  querySelector(sel) {
    if (!sel.startsWith("#")) throw new Error("shim: only #id selectors, got " + sel);
    const id = sel.slice(1);
    if (!ids.has(id)) throw new Error("script reaches for #" + id + " which is NOT in the markup");
    touched.add(id);
    return new Node("div");
  },
  createElement: t => new Node(t),
  createElementNS: (_ns, t) => new Node(t),
};

const js = html.split('<script>\n"use strict";')[1].split("</script>")[0];
try {
  new Function(js)();
  console.log("render: no exception");
  console.log("ids reached:", [...touched].sort().join(", "));
  const unused = [...ids].filter(i => !touched.has(i));
  console.log("ids in markup never reached:", unused.join(", ") || "(none)");
} catch (e) {
  console.error("THREW:", e.message);
  console.error(e.stack.split("\n").slice(0, 4).join("\n"));
  process.exit(1);
}
