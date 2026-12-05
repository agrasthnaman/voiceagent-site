# VoiceAgent site

Static landing page (no build step) for VoiceAgent, served by GitHub Pages: https://agrasthnaman.github.io/voiceagent-site/

- `index.html`, `style.css`, `app.js`: the page. `assets/orb.js` is the liquid-chrome renderer shared with the app (source of truth: the app repo's `design/orb.js`).
- Download buttons point at this repo's latest Release, which the app's `release.sh` publishes (notarized DMG).
- Test locally: `python3 -m http.server 8099`.
