#!/usr/bin/env node
// Updates ?v= query strings for custom/custom.css, custom/custom.js, and custom/analytics.js across public_html/**/*.html
// Usage: node scripts/bump-assets.mjs --css=10 --js=12 --analytics=8
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve("public_html");
const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, "").split("=");
    return [k, v];
  })
);

const rules = [
  args.css ? [/\/custom\/custom\.css\?v=\d+/g, `/custom/custom.css?v=${args.css}`] : null,
  args.js ? [/\/custom\/custom\.js\?v=\d+/g, `/custom/custom.js?v=${args.js}`] : null,
  args.analytics ? [/\/custom\/analytics\.js\?v=\d+/g, `/custom/analytics.js?v=${args.analytics}`] : null,
].filter(Boolean);

if (!rules.length) {
  console.log("Pass at least one flag: --css=<n> --js=<n> --analytics=<n>");
  process.exit(1);
}

let touched = 0;
function walk(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const fp = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(fp);
    else if (ent.name.endsWith(".html")) {
      const orig = fs.readFileSync(fp, "utf8");
      let next = orig;
      for (const [re, rep] of rules) next = next.replace(re, rep);
      if (next !== orig) {
        fs.writeFileSync(fp, next, "utf8");
        touched++;
      }
    }
  }
}
walk(ROOT);
console.log(`Updated cache-busting versions in ${touched} HTML files.`);
