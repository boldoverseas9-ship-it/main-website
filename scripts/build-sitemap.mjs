#!/usr/bin/env node
// Regenerates public_html/sitemap.xml from genuine, indexable HTML pages (excludes noindex, 404, redirect stubs, verification files).
// Emits honest <lastmod> dates from article dateModified metadata or actual file modification date (clamped <= today).
// Usage: node scripts/build-sitemap.mjs
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve("public_html");
const BASE = "https://www.boldoverseas.com";
const TODAY = new Date().toISOString().slice(0, 10);
const entries = [];

function isoDate(d) {
  const s = d.toISOString().slice(0, 10);
  return s > TODAY ? TODAY : s;
}

function walk(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const fp = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(fp);
    else if (ent.name.endsWith(".html")) {
      const rel = path.relative(ROOT, fp).replace(/\\/g, "/");
      if (rel.startsWith("google") || rel === "404.html" || rel === "404/index.html") continue;
      const html = fs.readFileSync(fp, "utf8");
      if (/http-equiv=["']refresh["']/i.test(html)) continue;
      const robots = html.match(/<meta[^>]+name=["']robots["'][^>]+content=["']([^"']+)["']/i);
      if (robots && /noindex/i.test(robots[1])) continue;
      const route = rel === "index.html" ? "/" : rel.endsWith("/index.html") ? "/" + rel.slice(0, -11) : "/" + rel;
      const dm = html.match(/"dateModified"\s*:\s*"(\d{4}-\d{2}-\d{2})"/);
      const st = fs.statSync(fp);
      const fileDate = isoDate(st.mtime);
      const lastmod = dm && dm[1] <= TODAY ? dm[1] : fileDate;
      entries.push({ loc: BASE + route, lastmod });
    }
  }
}
walk(ROOT);
entries.sort((a, b) => (a.loc === BASE + "/" ? -1 : b.loc === BASE + "/" ? 1 : a.loc.localeCompare(b.loc)));

const xml =
  '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  entries.map((e) => `  <url><loc>${e.loc}</loc><lastmod>${e.lastmod}</lastmod></url>`).join("\n") +
  "\n</urlset>\n";

fs.writeFileSync(path.join(ROOT, "sitemap.xml"), xml, "utf8");
console.log(`Wrote public_html/sitemap.xml with ${entries.length} indexable URLs (all with real <lastmod>).`);
