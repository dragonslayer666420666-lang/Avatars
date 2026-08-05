// Simple Express backend that provides adapters to search several sources for 3D model files.
// It includes:
// - GitHub code search (unauthenticated or with GITHUB_TOKEN env for higher rate limits)
// - Sketchfab API adapter (requires SKETCHFAB_TOKEN env)
// - Thingiverse API adapter (requires THINGIVERSE_TOKEN env)
// - A generic DuckDuckGo HTML adapter that scrapes result links and filters for 3D file extensions

const express = require('express');
const fetch = require('node-fetch');
const cheerio = require('cheerio');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const PORT = process.env.PORT || 3000;

const FILE_EXTENSIONS = ['.obj', '.fbx', '.gltf', '.glb', '.blend', '.zip', '.rar', '.3ds', '.dae', '.ply'];

function filterModelLinks(links) {
  const uniq = new Map();
  links.forEach(l => {
    try {
      const url = new URL(l.url, 'https://example.com');
      const lower = url.href.toLowerCase();
      const hasExt = FILE_EXTENSIONS.some(ext => lower.includes(ext));
      if (hasExt || l.isModelPage) {
        if (!uniq.has(url.href)) uniq.set(url.href, l);
      }
    } catch (e) {
      // ignore
    }
  });
  return Array.from(uniq.values()).slice(0, 60);
}

async function searchGitHub(query) {
  // Search for files with common 3D file extensions on GitHub
  const exts = ['obj','fbx','gltf','glb','blend','zip','3ds','dae','ply'];
  const qParts = exts.map(ext => `${query}+extension:${ext}`);
  const q = encodeURIComponent(qParts.join('+'));
  const url = `https://api.github.com/search/code?q=${q}&per_page=20`;
  const headers = { 'User-Agent': 'avatar-3d-search' };
  if (process.env.GITHUB_TOKEN) headers['Authorization'] = `token ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(url, { headers });
  if (!res.ok) return { source: 'github', error: `GitHub API ${res.status}` };
  const data = await res.json();
  const items = (data.items || []).map(it => ({
    title: it.name,
    url: it.html_url,
    repository: it.repository && it.repository.full_name
  }));
  return { source: 'github', results: items };
}

async function searchSketchfab(query) {
  if (!process.env.SKETCHFAB_TOKEN) {
    return { source: 'sketchfab', error: 'SKETCHFAB_TOKEN not configured. Set env var SKETCHFAB_TOKEN to use Sketchfab API.' };
  }
  const url = `https://api.sketchfab.com/v3/search?type=models&q=${encodeURIComponent(query)}&downloadable=true&per_page=20`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${process.env.SKETCHFAB_TOKEN}` } });
  if (!res.ok) return { source: 'sketchfab', error: `Sketchfab API ${res.status}` };
  const data = await res.json();
  const items = (data.results || []).map(m => ({
    title: m.name,
    url: `https://sketchfab.com/models/${m.uid}`,
    thumbnail: m.thumbnails && m.thumbnails.images && m.thumbnails.images[0] && m.thumbnails.images[0].url
  }));
  return { source: 'sketchfab', results: items };
}

async function searchThingiverse(query) {
  if (!process.env.THINGIVERSE_TOKEN) {
    return { source: 'thingiverse', error: 'THINGIVERSE_TOKEN not configured. Set env var THINGIVERSE_TOKEN to use Thingiverse API.' };
  }
  const url = `https://api.thingiverse.com/search/${encodeURIComponent(query)}?per_page=20`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${process.env.THINGIVERSE_TOKEN}` } });
  if (!res.ok) return { source: 'thingiverse', error: `Thingiverse API ${res.status}` };
  const data = await res.json();
  const items = (data || []).map(it => ({ title: it.name, url: it.public_url || `https://www.thingiverse.com/${it.id}` }));
  return { source: 'thingiverse', results: items };
}

async function searchDuckDuckGo(query) {
  // Use DuckDuckGo lite HTML results to find links, then filter by 3D file extensions
  const url = `https://duckduckgo.com/html/?q=${encodeURIComponent(query + ' 3D model download')}`;
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; avatar-3d-search)' } });
  if (!res.ok) return { source: 'duckduckgo', error: `DuckDuckGo ${res.status}` };
  const text = await res.text();
  const $ = cheerio.load(text);
  const links = [];
  $('a.result__a, a.result-link').each((i, el) => {
    const href = $(el).attr('href');
    const title = $(el).text().trim();
    if (href) links.push({ title, url: href });
  });
  // also pick up plain anchors
  $('a').each((i, el) => {
    const href = $(el).attr('href');
    if (href && (href.endsWith('.obj') || href.endsWith('.fbx') || href.endsWith('.zip') || href.endsWith('.glb') || href.endsWith('.gltf') || href.endsWith('.blend') || href.endsWith('.dae') || href.endsWith('.3ds') || href.endsWith('.ply'))) {
      links.push({ title: href.split('/').pop(), url: href });
    }
  });
  return { source: 'duckduckgo', results: filterModelLinks(links) };
}

app.get('/api/search', async (req, res) => {
  const q = (req.query.q || '').trim();
  if (!q) return res.status(400).json({ error: 'Missing query parameter q' });
  const sources = (req.query.sources || 'duckduckgo,github,sketchfab,thingiverse').split(',').map(s => s.trim()).filter(Boolean);

  const tasks = sources.map(async s => {
    try {
      if (s === 'github') return await searchGitHub(q);
      if (s === 'sketchfab') return await searchSketchfab(q);
      if (s === 'thingiverse') return await searchThingiverse(q);
      // fallback
      return await searchDuckDuckGo(q);
    } catch (err) {
      return { source: s, error: String(err) };
    }
  });

  const results = await Promise.all(tasks);
  res.json({ query: q, results });
});

app.listen(PORT, () => console.log(`avatar-3d-search server listening on ${PORT}`));
