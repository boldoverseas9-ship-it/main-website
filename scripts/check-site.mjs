#!/usr/bin/env node
// Pre-deploy integrity checker for Bold Overseas (static HTML + custom JS/CSS/PHP).
// Usage: node scripts/check-site.mjs
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve("public_html");
const BASE = "https://www.boldoverseas.com";
const errors = [];
const warnings = [];
const htmlFiles = [];

function walk(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const fp = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(fp);
    else if (ent.name.endsWith(".html")) htmlFiles.push(path.relative(ROOT, fp).replace(/\\/g, "/"));
  }
}
walk(ROOT);
htmlFiles.sort();

const sm = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");
const smUrls = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const smSet = new Set(smUrls);
const routeSet = new Set(htmlFiles.map((r) => (r === "index.html" ? "/" : r.endsWith("/index.html") ? "/" + r.slice(0, -11) : "/" + r)));

for (const req of ["robots.txt", "sitemap.xml", "favicon.png", "favicon.ico", "apple-touch-icon.png", "site.webmanifest", "llms.txt", "index.md", ".well-known/mcp/server-card.json", "api/mcp.php", "api/contact.php", ".htaccess", "googlef920ecf47b3a83b5.html"]) {
  if (!fs.existsSync(path.join(ROOT, req))) errors.push(`Missing root file: ${req}`);
}
try {
  const card = JSON.parse(fs.readFileSync(path.join(ROOT, ".well-known/mcp/server-card.json"), "utf8"));
  if (!card.serverInfo?.name || !card.transport?.endpoint) errors.push("server-card.json missing serverInfo.name or transport.endpoint");
} catch (e) {
  errors.push(`Invalid server-card.json: ${e.message}`);
}
const robotsTxt = fs.readFileSync(path.join(ROOT, "robots.txt"), "utf8");
if (!/Content-Signal:/i.test(robotsTxt)) warnings.push("robots.txt missing Content-Signal directive");
const lastmodCount = (sm.match(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/g) || []).length;
if (lastmodCount !== smUrls.length) warnings.push(`sitemap.xml has ${lastmodCount}/${smUrls.length} <lastmod> dates`);

const versions = { css: new Set(), js: new Set(), analytics: new Set() };
const titles = new Map();
const descs = new Map();
let ldCount = 0;

for (const rel of htmlFiles) {
  if (rel.startsWith("google")) continue;
  const html = fs.readFileSync(path.join(ROOT, rel), "utf8");
  const route = rel === "index.html" ? "/" : rel.endsWith("/index.html") ? "/" + rel.slice(0, -11) : "/" + rel;
  const isRedirect = /http-equiv=["']refresh["']/i.test(html);
  const robots = html.match(/<meta[^>]+name=["']robots["'][^>]+content=["']([^"']+)["']/i)?.[1] || "";
  const isIndexable = !isRedirect && !/noindex/i.test(robots) && rel !== "404.html" && rel !== "404/index.html";

  for (const m of html.matchAll(/\/custom\/custom\.css\?v=\d+/g)) versions.css.add(m[0]);
  for (const m of html.matchAll(/\/custom\/custom\.js\?v=\d+/g)) versions.js.add(m[0]);
  for (const m of html.matchAll(/\/custom\/analytics\.js\?v=\d+/g)) versions.analytics.add(m[0]);

  if (/raaga residency/i.test(html)) errors.push(`Old address (Raaga) in ${rel}`);
  if (/98%|15,000\+|300\+ partner|100\+ partner/i.test(html)) errors.push(`Unverified stat in ${rel}`);
  if (/tier\s*4\s*visa|\(tier\s*4\)/i.test(html)) warnings.push(`Stale UK Tier 4 reference in ${rel}`);

  if (isIndexable) {
    if (!smSet.has(BASE + route)) errors.push(`Indexable route missing from sitemap.xml: ${route}`);
    const title = html.match(/<title>([^<]+)<\/title>/i)?.[1]?.trim() || "";
    const desc = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i)?.[1]?.trim() || "";
    const canon = html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i)?.[1] || "";
    const h1s = (html.match(/<h1\b/gi) || []).length;
    if (!title) errors.push(`Missing <title>: ${route}`);
    else titles.set(title, [...(titles.get(title) || []), route]);
    if (!desc) errors.push(`Missing meta description: ${route}`);
    else descs.set(desc, [...(descs.get(desc) || []), route]);
    if (canon !== BASE + route) errors.push(`Canonical mismatch on ${route}: ${canon}`);
    if (h1s !== 1) errors.push(`Expected 1 <h1> on ${route}, found ${h1s}`);

    for (const m of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
      try {
        JSON.parse(m[1]);
        ldCount++;
      } catch (e) {
        errors.push(`Invalid JSON-LD on ${route}: ${e.message}`);
      }
    }
  }

  for (const m of html.matchAll(/(?:src|href)=["'](\/(?!\/)[^"'?#]+)/g)) {
    const target = m[1];
    if (target.startsWith("/api/")) continue;
    const diskPath = path.join(ROOT, target.replace(/^\/+/, ""));
    const cleanRoute = target.replace(/\/+$/, "") || "/";
    if (!fs.existsSync(diskPath) && !routeSet.has(cleanRoute)) {
      errors.push(`Broken local ref in ${rel}: ${target}`);
    }
  }
}

for (const u of smUrls) {
  const r = u.replace(BASE, "") || "/";
  if (!routeSet.has(r)) errors.push(`Sitemap URL missing on disk: ${u}`);
}
for (const [k, v] of titles) if (v.length > 1) errors.push(`Duplicate title "${k}": ${v.join(", ")}`);
for (const [k, v] of descs) if (v.length > 1) errors.push(`Duplicate description: ${v.join(", ")}`);
for (const [k, s] of Object.entries(versions)) {
  if (s.size > 1) warnings.push(`Mixed ${k} cache versions: ${[...s].join(", ")}`);
}

console.log(`Checked ${htmlFiles.length} HTML files | ${smUrls.length} sitemap URLs | ${ldCount} JSON-LD blocks`);
console.log(`Versions: css=${[...versions.css].join(",")} js=${[...versions.js].join(",")} analytics=${[...versions.analytics].join(",")}`);
if (warnings.length) console.log(`WARNINGS (${warnings.length}):\n  - ` + warnings.join("\n  - "));
if (errors.length) {
  console.error(`ERRORS (${errors.length}):\n  - ` + errors.join("\n  - "));
  process.exit(1);
}
console.log("PASS: 0 errors.");
