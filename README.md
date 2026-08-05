Avatar 3D Model Search

This repository contains a starter web app that can search for free 3D models across multiple sources and present aggregated results.

What I added
- Node + Express backend (server.js)
- Simple adapters for GitHub Code Search, Sketchfab API, Thingiverse API, and a DuckDuckGo HTML scraping fallback
- Minimal frontend (public/index.html + public/app.js)
- package.json and .gitignore

How it works
- The frontend calls GET /api/search?q=your+query&sources=duckduckgo,github,sketchfab,thingiverse
- The backend will attempt to use the configured adapters and return results per source

Environment / Configuration
- Create a .env file in the repo root (not committed) to add API tokens if you have them:

SKETCHFAB_TOKEN=your_sketchfab_token
THINGIVERSE_TOKEN=your_thingiverse_token
GITHUB_TOKEN=your_github_token   # optional, increases GitHub API rate limits

Notes and next steps
- Many official APIs require API keys. The starter app includes placeholders and user-friendly error messages when tokens are missing.
- The DuckDuckGo adapter scrapes HTML search results and filters links by common 3D file extensions; this is a best-effort fallback and may need tuning.
- You can extend adapters to other model sites (Free3D, TurboSquid, CGTrader). Some sites block scraping — using official APIs is recommended.
- Consider adding caching, pagination, thumbnails extraction, and a database for saved models.

How to run locally
1. Install dependencies: npm install
2. Create .env with any API tokens you have
3. Start the server: npm start
4. Open http://localhost:3000 in your browser

License: MIT
