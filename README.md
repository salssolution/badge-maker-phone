# صانع البطاقات

An offline badge maker for Android and other phones. Everything stays on the phone: no server, no accounts, no internet needed after the first visit.

- Set up the organization once: name, card title, color, logo, stamp, approver name, title and signature.
- Add employees (optional full national ID, printed in full) with a photo from the camera, issue their cards, and download each one as a PDF (85.6 × 54 mm) or a PNG.
- Issued cards keep the design, approver and signature they were issued with.
- Backup and restore: one JSON file with all settings, cards and images.

## What it does not do

- No QR code and no check page. There is nothing online to check a card against, so anyone can make a card that looks the same. Cards that must be verifiable need an online system with a check page.
- No team or second approver. One person on one phone.
- Data lives in the browser's storage on that phone. Clearing the browser's data or losing the phone loses it, unless a backup was saved.

## Files

Plain static files, no build step: `index.html`, `app.js` (pages and storage), `card.js` (drawing), `style.css`, `sw.js` (offline cache), `manifest.webmanifest` and `icons/` (install), `jspdf.js` and `fonts/` (copied from `node_modules`, licenses in `licenses/`).

When any file changes, bump `VERSION` in `sw.js` so installed phones pick up the new copy.

## Run it on this computer

```bash
python3 -m http.server 8791 --bind 127.0.0.1
```

Then open http://localhost:8791. Offline install needs HTTPS (or localhost).

## Put it on a phone

It must be served over HTTPS once, from any static host (GitHub Pages, Netlify, Cloudflare Pages). On Android, open the address in Chrome, then ⋮ → Install app (or Add to Home screen). After that it works offline.

For an APK, give the HTTPS address to PWABuilder (pwabuilder.com) to package it, or use Bubblewrap with Java and the Android SDK.
