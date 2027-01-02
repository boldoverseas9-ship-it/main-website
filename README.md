# Bold Overseas Website

Static production site for **https://www.boldoverseas.com/**, built for **Hostinger Web Hosting (Apache / LiteSpeed + PHP)** without a heavy runtime stack.

## Folder Structure

```text
bold_overseas/
├── public_html/            # DEPLOY ONLY THIS FOLDER to Hostinger
│   ├── index.html          # Homepage (Framer static export + custom layer)
│   ├── .htaccess           # Single-hop 301s, security headers, caching, compression
│   ├── robots.txt
│   ├── sitemap.xml         # 38 verified indexable URLs (no fabricated lastmod)
│   ├── llms.txt            # AI/LLM discovery guide
│   ├── site.webmanifest
│   ├── favicon.png         # Official 128×128 brand favicon
│   ├── favicon.ico         # Multi-res 16/32/48 fallback generated from favicon.png
│   ├── apple-touch-icon.png
│   ├── googlef920ecf47b3a83b5.html   # Google Search Console verification (KEEP!)
│   ├── api/booking.php     # Optional Calendly Scheduling API proxy (config lives OUTSIDE web root)
│   ├── custom/
│   │   ├── custom.css      # Brand overrides, sections, cookie dock, FAQ/footer polish
│   │   ├── custom.js       # Interactive map, booking fallback, footer, SPA enhancers
│   │   └── analytics.js    # Consent-controlled GTM/GA4/Clarity loader (prod OFF until approved)
│   ├── destinations/       # Hub + 12 country landing pages
│   ├── services/           # Hub + 5 service landing pages
│   ├── insights/           # Blog hub + 12 study abroad / visa guides
│   ├── about/  contact/  resources/  book-consultation/  legal/privacy-policy/
│   ├── stories/            # Held at noindex, follow until real student stories are supplied
│   ├── images/             # Brand logo, social-share.jpg (1200×630), custom media
│   └── _ext/               # Framer runtime bundles, fonts, and media (do not rename)
├── scripts/                # Local maintenance tools (DO NOT deploy to Hostinger)
│   ├── bump-assets.mjs     # Bump ?v= query strings across all HTML files
│   ├── build-sitemap.mjs   # Regenerate sitemap.xml from indexable HTML
│   └── check-site.mjs      # Pre-deploy validator (links, canonicals, JSON-LD, stats, versions)
└── templates/              # Article starter template (DO NOT deploy to Hostinger)
```

> **Note on legacy redirect folders:** `about-us/`, `blog/`, `home/`, `privacy-policy/`, `terms/`, `terms-of-service/`, and `testimonials/` stay in place as safety fallbacks until `.htaccess` single-hop `301` redirects are confirmed live on Hostinger LiteSpeed.

## Everyday Maintenance Commands

```powershell
# 1. Run local preview
php -S 127.0.0.1:8080 -t public_html

# 2. After editing custom.css, custom.js, or analytics.js, bump cache tags
node scripts/bump-assets.mjs --css=10 --js=12 --analytics=8

# 3. After adding a new indexable HTML page (use templates/article-template.html)
node scripts/build-sitemap.mjs

# 4. Validate the whole site before committing or deploying
node scripts/check-site.mjs
```

## Production Safety Checklist
- Deploy **only `public_html/`** to Hostinger (never `scripts/`, `templates/`, or `booking-config.php`).
- Keep `productionEnabled: false` and `clarityEnabled: false` in `public_html/custom/analytics.js` until the privacy policy draft is approved and under-18 targeting is confirmed.
- Place `booking-config.php` (Calendly API token) **outside** `public_html/` if enabling automated slot booking.
- Smoke-test `.htaccess` redirects and CSP headers on Hostinger staging before replacing live `.htaccess`.
- Preserve `public_html/googlef920ecf47b3a83b5.html` and `public_html/favicon.png`.
