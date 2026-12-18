# DeenExplained

A static Islamic education website. Plain HTML, CSS and JS, with no Node and no build step. Ready for GitHub Pages.

**Stack (all loaded from CDNs):** Tailwind CSS (Play CDN + Typography plugin) · shadcn/ui design tokens and component styles (ported to plain CSS in `assets/css/styles.css`) · Font Awesome 6 · Alpine.js (+ Collapse) · AOS scroll animations · Google Fonts (Inter, DM Serif Display, Amiri for Arabic).

## Structure
```
index.html              Home (hero, verse/hadith of the day, Hijri date, topics, prayer times, FAQ)
articles.html           Library with live search + topic filter
articles/*.html         27 in-depth guides
about.html, contact.html
privacy-policy.html     AdSense-compliant privacy and cookie policy
terms.html              Terms & conditions + religious disclaimer (#disclaimer)
404.html                Custom not-found page (uses absolute paths)
assets/css/styles.css   Theme tokens (light/dark), components, Islamic pattern, ad slots
assets/js/main.js       AdSense config, Alpine components, prayer times, TOC, etc.
assets/js/tailwind-config.js
robots.txt, sitemap.xml, ads.txt, CNAME, .nojekyll
```

## Deploy to GitHub Pages
1. Push this folder to a GitHub repo.
2. Repo → Settings → Pages → Source: *Deploy from a branch* → `main` / root.
3. Custom domain: set in the repo's Pages settings (served via `shehzaadb.github.io`). The `CNAME` file holds
   `deenexplained.com`, the same file GitHub writes when the domain is set in Settings. Keep it: if a push deletes
   it, GitHub can drop the custom domain. DNS: apex `deenexplained.com` → A records 185.199.108.153 / .109 / .110 / .111;
   `www` → CNAME `shehzaadb.github.io`. Then tick *Enforce HTTPS*.

Preview locally: `python3 -m http.server` then open http://localhost:8000.

## Google AdSense setup
1. Publisher ID `ca-pub-6864162159215022` is set in **every `.html` file and `assets/js/main.js`**. If it ever changes, update all of them.
2. `ads.txt` uses the same ID as `pub-6864162159215022` (no `ca-`).
3. Optional: create display ad units in AdSense and paste their slot IDs into `DE_CONFIG.adSlots` in `main.js`.
   Leave them as `0000000000` to use **Auto ads** only (reserved ad boxes then hide themselves).
4. In AdSense → *Privacy & messaging*, turn on Google's certified consent message (CMP) for EEA/UK/Switzerland visitors.
   The built-in cookie notice is informational only and is not a GDPR consent tool.
5. In AdSense → *Blocking controls*, consider blocking categories that conflict with Islamic values
   (e.g. gambling, alcohol, dating, astrology).
6. Submit `https://deenexplained.com/sitemap.xml` in Google Search Console.

AdSense tips already built in: original long-form content, About, Contact, Privacy and Terms pages, clear navigation,
labelled ad slots with reserved height (no layout shift), mobile-friendly layout, structured data (JSON-LD), and a sitemap.
AdSense approval generally goes better with more articles, so keep publishing.

## Adding an article
Copy an existing file in `articles/`, then change the title, meta description, canonical/og URLs and JSON-LD, and replace the body.
Add a card for it in `articles.html` (and optionally on `index.html`), and add its URL to `sitemap.xml`.

## Before launch
- Contact email is `zaadsbusiness@gmail.com` (contact, privacy and terms pages).
- Have a qualified person review the religious content.
- Consider specifying your governing-law jurisdiction in `terms.html` §11.
