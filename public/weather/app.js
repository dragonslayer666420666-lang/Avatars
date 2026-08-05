const geocodeUrl = (name) => `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=5&language=en&format=json`;
const forecastUrl = (lat, lon) => `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weathercode&timezone=auto`;

const $ = (sel) => document.querySelector(sel);
const $all = (sel) => document.querySelectorAll(sel);

document.getElementById('search-btn').addEventListener('click', onSearch);
document.getElementById('city-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') onSearch(); });

async function onSearch() {
  const q = document.getElementById('city-input').value.trim();
  setMessage('');
  hideSections();
  if (!q) return setMessage('Please enter a city name.');
  setMessage('Searching for city...');
  try {
    const geo = await fetch(geocodeUrl(q)).then(r => r.json());
    if (!geo || !geo.results || geo.results.length === 0) return setMessage('No matching locations found. Try a different city name.');
    // pick the first result
    const loc = geo.results[0];
    setMessage(`Found: ${loc.name}${loc.admin1 ? ', ' + loc.admin1 : ''}${loc.country ? ', ' + loc.country : ''}. Fetching weather...`);
    const weather = await fetch(forecastUrl(loc.latitude, loc.longitude)).then(r => r.json());
    if (!weather) return setMessage('Weather fetch failed.');
    renderCurrent(loc, weather.current_weather);
    renderForecast(weather.daily);
    showSections();
    setMessage('');
  } catch (err) {
    console.error(err);
    setMessage('Error: ' + err.message);
  }
}

function setMessage(text) { const m = document.getElementById('message'); m.innerText = text; }
function hideSections() { $('#current').classList.add('hidden'); $('#forecast').classList.add('hidden'); }
function showSections() { $('#current').classList.remove('hidden'); $('#forecast').classList.remove('hidden'); }

function renderCurrent(loc, current) {
  const el = document.getElementById('current-content');
  if (!current) { el.innerText = 'No current weather available.'; return; }
  const html = `
    <div class="current-grid">
      <div>
        <strong>${loc.name}${loc.admin1 ? ', ' + loc.admin1 : ''}${loc.country ? ', ' + loc.country : ''}</strong>
        <div>Time: ${current.time}</div>
        <div>Temperature: ${current.temperature} °C</div>
        <div>Wind speed: ${current.windspeed} km/h</div>
        <div>Wind direction: ${current.winddirection}°</div>
        <div>Weather code: ${current.weathercode}</div>
      </div>
    </div>
  `;
  el.innerHTML = html;
}

function renderForecast(daily) {
  const container = document.getElementById('forecast-content');
  if (!daily || !daily.time) { container.innerText = 'No forecast available.'; return; }
  container.innerHTML = '';
  for (let i = 0; i < daily.time.length; i++) {
    const day = daily.time[i];
    const tmax = daily.temperature_2m_max[i];
    const tmin = daily.temperature_2m_min[i];
    const prec = daily.precipitation_sum[i];
    const wcode = daily.weathercode[i];
    const card = document.createElement('div'); card.className = 'forecast-card';
    card.innerHTML = `
      <div class="fc-date">${day}</div>
      <div class="fc-main">${tmax.toFixed(1)}° / ${tmin.toFixed(1)}°</div>
      <div class="fc-sub">Precip: ${prec} mm</div>
      <div class="fc-sub">Code: ${wcode}</div>
    `;
    container.appendChild(card);
  }
}
