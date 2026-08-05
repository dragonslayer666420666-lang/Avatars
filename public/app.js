document.getElementById('search').addEventListener('click', doSearch);

function getSelectedSources() {
  const boxes = document.querySelectorAll('.src');
  const sel = [];
  boxes.forEach(b => { if (b.checked) sel.push(b.value); });
  return sel;
}

async function doSearch() {
  const q = document.getElementById('q').value.trim();
  if (!q) return alert('Enter a search term');
  const sources = getSelectedSources().join(',');
  const resDiv = document.getElementById('results');
  resDiv.innerHTML = 'Searching...';
  try {
    const resp = await fetch(`/api/search?q=${encodeURIComponent(q)}&sources=${encodeURIComponent(sources)}`);
    const data = await resp.json();
    renderResults(data, resDiv);
  } catch (err) {
    resDiv.innerHTML = 'Error: ' + err.message;
  }
}

function renderResults(data, container) {
  container.innerHTML = '';
  if (!data.results) return container.innerText = 'No results';
  data.results.forEach(src => {
    const h = document.createElement('div');
    h.innerHTML = `<h3>${src.source}</h3>`;
    container.appendChild(h);
    if (src.error) {
      const e = document.createElement('div'); e.innerText = 'Error: ' + src.error; container.appendChild(e); return;
    }
    const list = document.createElement('div');
    (src.results || []).forEach(r => {
      const item = document.createElement('div'); item.className = 'result';
      const left = document.createElement('div'); left.className = 'flex';
      if (r.thumbnail) {
        const img = document.createElement('img'); img.src = r.thumbnail; img.className = 'thumb'; left.appendChild(img);
      }
      const meta = document.createElement('div');
      const title = document.createElement('div'); title.innerHTML = `<a href="${r.url}" target="_blank" rel="noopener">${r.title || r.url}</a>`;
      const sub = document.createElement('div'); sub.style.fontSize='90%'; sub.style.color='#555'; sub.innerText = r.repository || r.url || '';
      meta.appendChild(title); meta.appendChild(sub);
      left.appendChild(meta);
      item.appendChild(left);
      list.appendChild(item);
    });
    container.appendChild(list);
  });
}
