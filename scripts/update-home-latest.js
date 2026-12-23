#!/usr/bin/env node
// Fills the "New on Traffic Goat" list on the homepage with the 4 newest guides.
// Source = the /blog/ hub rows (blog/index.html), so a new guide only has to be added there.
// Run before every deploy that adds a guide:  node scripts/update-home-latest.js
// --check exits 1 if index.html is out of date. No network, no tracking, internal links only.
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const COUNT = 4;
const START = "<!-- latest:start (scripts/update-home-latest.js) -->";
const END = "<!-- latest:end -->";

const hub = fs.readFileSync(path.join(root, "blog/index.html"), "utf8");
const row = /<li><a href="([^"/]+\.html)"><span class="link-name">(.*?)<\/span>\s*<span class="link-meta">(\d{1,2} [A-Z][a-z]{2} \d{4})<\/span>/g;
const guides = [...hub.matchAll(row)].map((m, i) => ({ file: m[1], name: m[2], date: m[3], ts: Date.parse(m[3] + " UTC"), i }));
const rows = (hub.match(/<li><a href="[^"/]+\.html"><span class="link-name">/g) || []).length;
if (guides.length < COUNT || guides.length !== rows) throw new Error(`Parsed ${guides.length} of ${rows} hub rows`);
for (const g of guides) {
  if (Number.isNaN(g.ts)) throw new Error(`Bad date: ${g.date}`);
  if (!fs.existsSync(path.join(root, "blog", g.file))) throw new Error(`Missing file: blog/${g.file}`);
}

const items = guides
  .sort((a, b) => b.ts - a.ts || a.i - b.i)
  .slice(0, COUNT)
  .map((g) => `          <li><a href="blog/${g.file}"><span class="link-name">${g.name}</span> <span class="link-meta">${g.date}</span></a></li>`)
  .join("\n");

const file = path.join(root, "index.html");
const html = fs.readFileSync(file, "utf8");
const a = html.indexOf(START);
const b = html.indexOf(END);
if (a < 0 || b < a) throw new Error("Markers not found in index.html");
const next = html.slice(0, a + START.length) + "\n" + items + "\n          " + html.slice(b);
if (process.argv.includes("--check")) {
  if (next !== html) { console.error("index.html is out of date"); process.exit(1); }
  console.log("index.html is up to date");
} else {
  fs.writeFileSync(file, next);
  console.log(items);
}
