Weather Dashboard

This is a small static weather dashboard that uses the Open-Meteo public APIs (no API key required).

Files added under public/weather:
- index.html — UI for searching city and viewing results
- app.js — client-side logic: geocoding + forecast fetch + rendering
- style.css — basic styling

How to run
- If you already run the Node server in this repo (npm start) the public folder is served at the root. Open:
  http://localhost:3000/weather/

- Alternatively you can open public/weather/index.html directly in a browser, but cross-origin requests to the Open-Meteo API may be restricted by your browser. Using the local server is recommended.

Notes
- Uses Open-Meteo geocoding API to map the city name to latitude/longitude, then fetches current weather and daily forecast.
- No API keys required. See https://open-meteo.com/ for API docs and additional parameters you can add (units, hourly fields, etc.).

Next enhancements you might want:
- Add a small chart for temperature trends (use Chart.js or a lightweight SVG chart)
- Allow selecting among multiple geocoding results when the city name is ambiguous
- Save favorite locations in localStorage
- Add unit toggles (°C/°F) and more weather fields (humidity, UV index)
