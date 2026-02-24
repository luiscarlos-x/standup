# StandUp PWA

Minimal Progressive Web App using the StandUp component (tilt-based posture enforcement).

Quick start

1. Install dependencies:

```bash
cd standup-pwa
npm install
```

2. Run dev server:

```bash
npm run dev
```

3. Build and preview:

```bash
npm run build
npm run preview
```

Deploy to GitHub Pages

- Set `homepage` in `package.json` to `https://<your-username>.github.io/<repo>` (optional).
- Ensure this folder is inside a repo, then run:

```bash
npm run build
npm run deploy
```

Notes

- Service worker is a simple caching worker in `public/service-worker.js`.
- Add icons to `public/icons/` for best install experience.
