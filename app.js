const STORAGE_KEY = 'angel-homepage-data-v1';
const DEFAULT_CENTER = [49.1244, 8.5980]; // Bruchsal-Region als Startpunkt

const SPECIES_SUGGESTIONS = [
  'Hecht', 'Zander', 'Barsch', 'Karpfen', 'Schleie', 'Aal', 'Wels',
  'Rotauge', 'Rotfeder', 'Brasse', 'Döbel', 'Aland', 'Rapfen', 'Äsche',
  'Bachforelle', 'Regenbogenforelle', 'Meerforelle', 'Dorsch', 'Hering',
  'Makrele', 'Wolfsbarsch', 'Scholle'
];

function migrateCatches(list) {
  return (list || []).map(c => {
    if (!Array.isArray(c.photos)) {
      c.photos = c.photo ? [c.photo] : [];
      delete c.photo;
    }
    if (typeof c.coverIndex !== 'number' || c.coverIndex < 0 || c.coverIndex >= c.photos.length) {
      c.coverIndex = 0;
    }
    return c;
  });
}

function loadData() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed.wishlist)) parsed.wishlist = [...SPECIES_SUGGESTIONS];
      if (!Array.isArray(parsed.trips)) parsed.trips = seedTrips();
      parsed.catches = migrateCatches(parsed.catches);
      return parsed;
    } catch (e) { console.error('Konnte gespeicherte Daten nicht lesen', e); }
  }
  return { catches: seedData(), wishlist: [...SPECIES_SUGGESTIONS], trips: seedTrips() };
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function seedData() {
  return [
    {
      id: 'seed-1',
      species: 'Hecht',
      date: new Date(Date.now() - 12 * 86400000).toISOString().slice(0, 10),
      weight: 3.2,
      length: 68,
      location: { lat: 49.1244, lng: 8.5980, name: 'Beispielsee (zum Löschen)' },
      note: 'Das ist ein Beispiel-Eintrag. Kann jederzeit über den Papierkorb gelöscht werden.',
      photos: [],
      coverIndex: 0,
      isExample: true
    },
    {
      id: 'seed-2',
      species: 'Karpfen',
      date: new Date(Date.now() - 5 * 86400000).toISOString().slice(0, 10),
      weight: 5.0,
      length: 55,
      location: { lat: 49.0500, lng: 8.5300, name: 'Beispielteich (zum Löschen)' },
      note: 'Auch ein Beispiel-Eintrag zum Ausprobieren.',
      photos: [],
      coverIndex: 0,
      isExample: true
    }
  ];
}

function seedTrips() {
  return [
    {
      id: 'trip-seed-1',
      title: 'Beispiel-Ausflug (zum Löschen)',
      date: new Date(Date.now() - 8 * 86400000).toISOString().slice(0, 10),
      endDate: '',
      location: 'Beispielsee',
      text: 'Das ist ein Beispiel-Ausflug. Hier kann später ein kurzer Bericht vom Angeltag stehen — wie das Wetter war, was gebissen hat, was besonders in Erinnerung geblieben ist. Kann jederzeit über den Papierkorb gelöscht werden.',
      photos: [],
      coverIndex: 0,
      isExample: true
    }
  ];
}

let state = loadData();
let map, formMap, formMarker;
const mapMarkers = [];

let editingId = null;
let editingTripId = null;

// ---------- Foto-Manager (mehrere Fotos, Vorschaubild auswählen) ----------
// Wiederverwendbar für Fänge und Angelausflüge.

function createPhotoManager(containerId, hintId) {
  let photos = []; // { id, dataURL }
  let coverId = null;

  function render() {
    const container = document.getElementById(containerId);
    const hint = document.getElementById(hintId);
    if (hint) hint.style.display = photos.length ? 'none' : '';
    container.innerHTML = '';

    photos.forEach(p => {
      const isCover = p.id === coverId;
      const div = document.createElement('div');
      div.className = 'photo-thumb' + (isCover ? ' cover' : '');
      div.innerHTML = `
        <img src="${p.dataURL}" alt="Foto">
        <button type="button" class="star-btn" title="Als Vorschaubild festlegen">${isCover ? '★' : '☆'}</button>
        <button type="button" class="remove-photo-btn" title="Foto entfernen">✕</button>
        ${isCover ? '<span class="cover-label">Vorschau</span>' : ''}
      `;
      div.querySelector('.star-btn').addEventListener('click', () => {
        coverId = p.id;
        render();
      });
      div.querySelector('.remove-photo-btn').addEventListener('click', () => {
        photos = photos.filter(x => x.id !== p.id);
        if (coverId === p.id) coverId = photos[0]?.id || null;
        render();
      });
      container.appendChild(div);
    });
  }

  async function handleInputChange(e) {
    const files = [...e.target.files];
    for (const file of files) {
      try {
        const dataURL = await resizeImage(file);
        const id = 'p-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);
        photos.push({ id, dataURL });
        if (!coverId) coverId = id;
      } catch (err) {
        console.error(err);
      }
    }
    e.target.value = '';
    render();
  }

  function load(existingPhotos, existingCoverIndex, idPrefix) {
    photos = (existingPhotos || []).map((url, i) => ({ id: idPrefix + '-' + i, dataURL: url }));
    coverId = photos[existingCoverIndex]?.id || photos[0]?.id || null;
    render();
  }

  function reset() {
    photos = [];
    coverId = null;
    render();
  }

  function getResult() {
    const urls = photos.map(p => p.dataURL);
    let coverIndex = photos.findIndex(p => p.id === coverId);
    if (coverIndex === -1) coverIndex = 0;
    return { photos: urls, coverIndex };
  }

  return { render, handleInputChange, load, reset, getResult };
}

const catchPhotoManager = createPhotoManager('photo-manager', 'photo-manager-hint');
const tripPhotoManager = createPhotoManager('trip-photo-manager', 'trip-photo-manager-hint');

// ---------- Rendering ----------

function formatDateDE(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}

function coverPhotoOf(c) {
  if (!c.photos || !c.photos.length) return null;
  return c.photos[c.coverIndex] || c.photos[0];
}

function renderCatchCard(c) {
  const div = document.createElement('div');
  div.className = 'catch-card';

  const cover = coverPhotoOf(c);
  const thumb = cover
    ? `<img class="thumb" src="${cover}" alt="${escapeHtml(c.species)}">`
    : `<div class="thumb-placeholder">🐟</div>`;
  const photoBadge = c.photos && c.photos.length > 1
    ? `<span class="photo-count-badge">📷 ${c.photos.length}</span>`
    : '';

  const details = [];
  if (c.weight) details.push(`${c.weight} kg`);
  if (c.length) details.push(`${c.length} cm`);

  div.innerHTML = `
    <div class="card-actions">
      <button class="edit-btn" title="Fang bearbeiten">✏️</button>
      <button class="delete-btn" title="Eintrag löschen">🗑️</button>
    </div>
    ${photoBadge}
    ${thumb}
    <div class="content">
      ${c.isExample ? '<span class="example-badge">Beispiel</span>' : ''}
      <h3>${escapeHtml(c.species)}</h3>
      <div class="catch-meta">${formatDateDE(c.date)}${details.length ? ' · ' + details.join(' · ') : ''}</div>
      ${c.location && c.location.name ? `<div class="catch-meta">📍 ${escapeHtml(c.location.name)}</div>` : ''}
      ${c.note ? `<div class="catch-note">${escapeHtml(c.note)}</div>` : ''}
    </div>
  `;

  div.querySelector('.delete-btn').addEventListener('click', () => {
    if (confirm(`"${c.species}" vom ${formatDateDE(c.date)} wirklich löschen?`)) {
      state.catches = state.catches.filter(x => x.id !== c.id);
      saveData();
      renderAll();
    }
  });

  div.querySelector('.edit-btn').addEventListener('click', () => startEditCatch(c));

  return div;
}

function renderCatches() {
  const grid = document.getElementById('catch-grid');
  grid.innerHTML = '';
  const sorted = [...state.catches].sort((a, b) => b.date.localeCompare(a.date));
  sorted.forEach(c => grid.appendChild(renderCatchCard(c)));

  const info = document.getElementById('catch-count-info');
  info.textContent = state.catches.length
    ? `${state.catches.length} Fang${state.catches.length === 1 ? '' : '-Einträge'} bisher.`
    : 'Noch keine Fänge eingetragen — trag unten den ersten ein!';
}

function renderSpeciesOverview() {
  const grid = document.getElementById('species-grid');
  grid.innerHTML = '';

  const bySpecies = new Map();
  state.catches.forEach(c => {
    const key = c.species.trim().toLowerCase();
    if (!bySpecies.has(key)) {
      bySpecies.set(key, { name: c.species.trim(), count: 0, photo: null });
    }
    const entry = bySpecies.get(key);
    entry.count++;
    if (!entry.photo) {
      const cover = coverPhotoOf(c);
      if (cover) entry.photo = cover;
    }
  });

  [...bySpecies.values()]
    .sort((a, b) => a.name.localeCompare(b.name, 'de'))
    .forEach(entry => {
      const div = document.createElement('div');
      div.className = 'species-card';
      const thumb = entry.photo
        ? `<img class="thumb" src="${entry.photo}" alt="${escapeHtml(entry.name)}">`
        : `<div class="thumb-placeholder">🐟</div>`;
      div.innerHTML = `
        ${thumb}
        <div class="content">
          <h4>${escapeHtml(entry.name)}</h4>
          <div class="count">${entry.count}× gefangen</div>
        </div>
      `;
      grid.appendChild(div);
    });

  // Wunschliste: Zielarten, die noch nicht gefangen wurden
  const caughtKeys = new Set(bySpecies.keys());
  const wishlistEntries = state.wishlist
    .filter(name => !caughtKeys.has(name.trim().toLowerCase()))
    .sort((a, b) => a.localeCompare(b, 'de'));

  wishlistEntries.forEach(name => {
    const div = document.createElement('div');
    div.className = 'species-card wishlist-card';
    div.innerHTML = `
      <button class="remove-wishlist-btn" title="Von der Wunschliste entfernen">✕</button>
      <div class="thumb-placeholder">🎯</div>
      <div class="content">
        <h4>${escapeHtml(name)}</h4>
        <div class="count">Noch nicht gefangen</div>
      </div>
    `;
    div.querySelector('.remove-wishlist-btn').addEventListener('click', () => {
      state.wishlist = state.wishlist.filter(w => w.trim().toLowerCase() !== name.trim().toLowerCase());
      saveData();
      renderSpeciesOverview();
    });
    grid.appendChild(div);
  });

  if (bySpecies.size === 0 && wishlistEntries.length === 0) {
    grid.innerHTML = '<p class="section-hint">Noch keine Fischarten erfasst.</p>';
  }

  // Formular zum Ergänzen der Wunschliste
  const addForm = document.createElement('div');
  addForm.className = 'add-wishlist-form';
  addForm.innerHTML = `
    <input type="text" id="wishlist-input" placeholder="Neue Zielart, z.B. Quappe">
    <button type="button" class="btn-secondary" id="wishlist-add-btn">＋ Zielart hinzufügen</button>
  `;
  grid.appendChild(addForm);

  addForm.querySelector('#wishlist-add-btn').addEventListener('click', () => {
    const input = document.getElementById('wishlist-input');
    const value = input.value.trim();
    if (!value) return;
    const exists = state.wishlist.some(w => w.trim().toLowerCase() === value.toLowerCase());
    if (!exists) {
      state.wishlist.push(value);
      saveData();
    }
    renderSpeciesOverview();
  });
}

function renderRecords() {
  const grid = document.getElementById('records-grid');
  grid.innerHTML = '';

  if (state.catches.length === 0) {
    grid.innerHTML = '<div class="record-card empty">Noch keine Fänge — trag den ersten ein, dann erscheinen hier die Rekorde! 🏆</div>';
    return;
  }

  const cards = [];

  cards.push({
    icon: '🎣',
    label: 'Insgesamt',
    value: `${state.catches.length} Fänge`,
    sub: `${new Set(state.catches.map(c => c.species.trim().toLowerCase())).size} verschiedene Arten`
  });

  const byWeight = state.catches.filter(c => c.weight).sort((a, b) => b.weight - a.weight)[0];
  if (byWeight) {
    cards.push({
      icon: '🥇',
      label: 'Größter Fang (Gewicht)',
      value: `${byWeight.weight} kg`,
      sub: `${byWeight.species} · ${formatDateDE(byWeight.date)}`
    });
  }

  const byLength = state.catches.filter(c => c.length).sort((a, b) => b.length - a.length)[0];
  if (byLength) {
    cards.push({
      icon: '📏',
      label: 'Längster Fang',
      value: `${byLength.length} cm`,
      sub: `${byLength.species} · ${formatDateDE(byLength.date)}`
    });
  }

  const countByDate = new Map();
  state.catches.forEach(c => countByDate.set(c.date, (countByDate.get(c.date) || 0) + 1));
  const busiestDay = [...countByDate.entries()].sort((a, b) => b[1] - a[1])[0];
  if (busiestDay && busiestDay[1] > 1) {
    cards.push({
      icon: '🔥',
      label: 'Bester Tag',
      value: `${busiestDay[1]} Fänge`,
      sub: formatDateDE(busiestDay[0])
    });
  }

  const now = new Date();
  const currentMonthKey = now.toISOString().slice(0, 7);
  const monthCatches = state.catches.filter(c => c.date.slice(0, 7) === currentMonthKey);
  const monthBest = [...monthCatches].sort((a, b) => (b.weight || 0) - (a.weight || 0))[0];
  cards.push({
    icon: '📅',
    label: `Fang des Monats (${now.toLocaleDateString('de-DE', { month: 'long' })})`,
    value: monthBest ? monthBest.species : '—',
    sub: monthBest
      ? `${formatDateDE(monthBest.date)}${monthBest.weight ? ' · ' + monthBest.weight + ' kg' : ''}`
      : 'Noch kein Fang in diesem Monat'
  });

  const sortedDates = [...new Set(state.catches.map(c => c.date))].sort();
  if (sortedDates.length > 1) {
    let maxGap = -1, gapFrom = '', gapTo = '';
    for (let i = 1; i < sortedDates.length; i++) {
      const gap = Math.round((new Date(sortedDates[i]) - new Date(sortedDates[i - 1])) / 86400000);
      if (gap > maxGap) { maxGap = gap; gapFrom = sortedDates[i - 1]; gapTo = sortedDates[i]; }
    }
    cards.push({
      icon: '⏳',
      label: 'Längste Pause',
      value: `${maxGap} Tage`,
      sub: `${formatDateDE(gapFrom)} → ${formatDateDE(gapTo)}`
    });
  }

  cards.forEach(c => {
    const div = document.createElement('div');
    div.className = 'record-card';
    div.innerHTML = `
      <div class="record-icon">${c.icon}</div>
      <div class="record-value">${escapeHtml(String(c.value))}</div>
      <div class="record-label">${escapeHtml(c.label)}</div>
      <div class="record-sub">${escapeHtml(c.sub)}</div>
    `;
    grid.appendChild(div);
  });
}

function renderMap() {
  if (!map) {
    map = L.map('map').setView(DEFAULT_CENTER, 9);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19
    }).addTo(map);
  }

  mapMarkers.forEach(m => map.removeLayer(m));
  mapMarkers.length = 0;

  // Fänge nach Ort gruppieren (gerundet), damit mehrere Fänge am selben Platz einen Marker teilen
  const byLocation = new Map();
  state.catches.forEach(c => {
    if (!c.location) return;
    const key = `${c.location.lat.toFixed(4)},${c.location.lng.toFixed(4)}`;
    if (!byLocation.has(key)) byLocation.set(key, []);
    byLocation.get(key).push(c);
  });

  byLocation.forEach((list, key) => {
    const [lat, lng] = key.split(',').map(Number);
    const name = list[0].location.name || 'Angelplatz';
    const popupList = list
      .sort((a, b) => b.date.localeCompare(a.date))
      .map(c => `${escapeHtml(c.species)} (${formatDateDE(c.date)})`)
      .join('<br>');
    const marker = L.marker([lat, lng]).addTo(map);
    marker.bindPopup(`<strong>${escapeHtml(name)}</strong><br>${popupList}`);
    mapMarkers.push(marker);
  });

  if (mapMarkers.length) {
    const group = L.featureGroup(mapMarkers);
    map.fitBounds(group.getBounds().pad(0.3));
  }

  setTimeout(() => map.invalidateSize(), 100);
}

function renderAll() {
  renderCatches();
  renderTrips();
  renderRecords();
  renderSpeciesOverview();
  renderMap();
}

function populateSpeciesDatalist() {
  const list = document.getElementById('species-list');
  list.innerHTML = SPECIES_SUGGESTIONS.map(s => `<option value="${escapeHtml(s)}">`).join('');
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str ?? '';
  return div.innerHTML;
}

// ---------- Formular-Karte (Ort auswählen) ----------

function initFormMap() {
  formMap = L.map('form-map').setView(DEFAULT_CENTER, 9);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap',
    maxZoom: 19
  }).addTo(formMap);

  formMap.on('click', (e) => {
    setFormLocation(e.latlng.lat, e.latlng.lng);
  });
}

function setFormLocation(lat, lng) {
  if (formMarker) {
    formMarker.setLatLng([lat, lng]);
  } else {
    formMarker = L.marker([lat, lng], { draggable: true }).addTo(formMap);
    formMarker.on('dragend', () => {
      const pos = formMarker.getLatLng();
      setFormLocation(pos.lat, pos.lng);
    });
  }
  document.getElementById('f-lat').value = lat;
  document.getElementById('f-lng').value = lng;
  document.getElementById('map-selected-text').textContent =
    `Ausgewählt: ${lat.toFixed(4)}, ${lng.toFixed(4)}`;
}

function clearFormLocation() {
  if (formMarker) {
    formMap.removeLayer(formMarker);
    formMarker = null;
  }
  document.getElementById('f-lat').value = '';
  document.getElementById('f-lng').value = '';
  document.getElementById('map-selected-text').textContent = 'Noch kein Ort ausgewählt.';
}

// ---------- Foto verkleinern ----------

function resizeImage(file, maxDim = 1280, quality = 0.75) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round(height * (maxDim / width));
            width = maxDim;
          } else {
            width = Math.round(width * (maxDim / height));
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d').drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// ---------- Formular absenden ----------

function setFormMode(mode) {
  const heading = document.getElementById('form-heading');
  const submitBtn = document.getElementById('form-submit-btn');
  const cancelBtn = document.getElementById('form-cancel-btn');
  if (mode === 'edit') {
    heading.textContent = '✏️ Fang bearbeiten';
    submitBtn.textContent = 'Änderungen speichern';
    cancelBtn.style.display = '';
  } else {
    heading.textContent = '➕ Neuen Fang eintragen';
    submitBtn.textContent = 'Fang speichern';
    cancelBtn.style.display = 'none';
  }
}

function startEditCatch(c) {
  editingId = c.id;

  document.getElementById('f-species').value = c.species;
  document.getElementById('f-date').value = c.date;
  document.getElementById('f-weight').value = c.weight ?? '';
  document.getElementById('f-length').value = c.length ?? '';
  document.getElementById('f-locname').value = c.location?.name || '';
  document.getElementById('f-note').value = c.note || '';

  clearFormLocation();
  if (c.location) setFormLocation(c.location.lat, c.location.lng);

  catchPhotoManager.load(c.photos, c.coverIndex, 'existing-' + c.id);

  setFormMode('edit');
  document.getElementById('neuer-fang').scrollIntoView({ behavior: 'smooth' });
}

function resetFormToAddMode() {
  document.getElementById('catch-form').reset();
  document.getElementById('f-date').value = new Date().toISOString().slice(0, 10);
  clearFormLocation();
  editingId = null;
  catchPhotoManager.reset();
  setFormMode('add');
}

async function handleFormSubmit(e) {
  e.preventDefault();
  const status = document.getElementById('form-status');
  const species = document.getElementById('f-species').value.trim();
  const date = document.getElementById('f-date').value;
  const weight = parseFloat(document.getElementById('f-weight').value) || null;
  const length = parseFloat(document.getElementById('f-length').value) || null;
  const locName = document.getElementById('f-locname').value.trim();
  const note = document.getElementById('f-note').value.trim();
  const lat = parseFloat(document.getElementById('f-lat').value);
  const lng = parseFloat(document.getElementById('f-lng').value);

  if (!species || !date) {
    status.textContent = 'Bitte mindestens Fischart und Datum angeben.';
    status.style.color = '#c0392b';
    return;
  }

  const { photos, coverIndex } = catchPhotoManager.getResult();

  const location = (!isNaN(lat) && !isNaN(lng)) ? { lat, lng, name: locName } : null;

  if (editingId) {
    const idx = state.catches.findIndex(x => x.id === editingId);
    if (idx !== -1) {
      state.catches[idx] = {
        ...state.catches[idx],
        species, date, weight, length, location, note, photos, coverIndex,
        isExample: false
      };
    }
  } else {
    state.catches.push({
      id: 'c-' + Date.now(),
      species, date, weight, length, location, note, photos, coverIndex,
      isExample: false
    });
  }

  saveData();
  renderAll();

  const wasEditing = !!editingId;
  resetFormToAddMode();
  status.style.color = '#218074';
  status.textContent = wasEditing ? `"${species}" wurde aktualisiert! ✅` : `"${species}" wurde gespeichert! 🎉`;
  setTimeout(() => { status.textContent = ''; }, 4000);
}

// ---------- Angelausflüge (Blog-Einträge) ----------

function renderTripCard(t) {
  const div = document.createElement('div');
  div.className = 'trip-card';

  const cover = coverPhotoOf(t);
  const thumb = cover
    ? `<img class="trip-thumb" src="${cover}" alt="${escapeHtml(t.title)}">`
    : `<div class="trip-thumb-placeholder">🎒</div>`;
  const photoBadge = t.photos && t.photos.length > 1
    ? `<span class="photo-count-badge">📷 ${t.photos.length}</span>`
    : '';

  const dateRange = (t.endDate && t.endDate !== t.date)
    ? `${formatDateDE(t.date)} – ${formatDateDE(t.endDate)}`
    : formatDateDE(t.date);

  const thumbStrip = (t.photos && t.photos.length > 1)
    ? `<div class="trip-thumb-strip">${t.photos.map((url, i) =>
        `<img src="${url}" class="${i === t.coverIndex ? 'active' : ''}" data-index="${i}" alt="Foto ${i + 1}">`
      ).join('')}</div>`
    : '';

  div.innerHTML = `
    <div class="card-actions">
      <button class="edit-btn" title="Ausflug bearbeiten">✏️</button>
      <button class="delete-btn" title="Ausflug löschen">🗑️</button>
    </div>
    ${photoBadge}
    ${thumb}
    <div class="content">
      ${t.isExample ? '<span class="example-badge">Beispiel</span>' : ''}
      <h3>${escapeHtml(t.title)}</h3>
      <div class="trip-meta">${dateRange}${t.location ? ' · 📍 ' + escapeHtml(t.location) : ''}</div>
      ${t.text ? `<div class="trip-text">${escapeHtml(t.text)}</div>` : ''}
      ${thumbStrip}
    </div>
  `;

  const mainImg = div.querySelector('.trip-thumb');
  div.querySelectorAll('.trip-thumb-strip img').forEach(thumbImg => {
    thumbImg.addEventListener('click', () => {
      if (mainImg) mainImg.src = t.photos[Number(thumbImg.dataset.index)];
      div.querySelectorAll('.trip-thumb-strip img').forEach(el => el.classList.remove('active'));
      thumbImg.classList.add('active');
    });
  });

  div.querySelector('.delete-btn').addEventListener('click', () => {
    if (confirm(`Ausflug "${t.title}" wirklich löschen?`)) {
      state.trips = state.trips.filter(x => x.id !== t.id);
      saveData();
      renderTrips();
    }
  });

  div.querySelector('.edit-btn').addEventListener('click', () => startEditTrip(t));

  return div;
}

function renderTrips() {
  const grid = document.getElementById('trip-grid');
  grid.innerHTML = '';
  const sorted = [...state.trips].sort((a, b) => b.date.localeCompare(a.date));
  sorted.forEach(t => grid.appendChild(renderTripCard(t)));

  const info = document.getElementById('trip-count-info');
  info.textContent = state.trips.length
    ? `${state.trips.length} Angelausflug${state.trips.length === 1 ? '' : '-Berichte'} bisher.`
    : 'Noch keine Ausflüge eingetragen — trag unten den ersten ein!';
}

function setTripFormMode(mode) {
  const heading = document.getElementById('trip-form-heading');
  const submitBtn = document.getElementById('trip-form-submit-btn');
  const cancelBtn = document.getElementById('trip-form-cancel-btn');
  if (mode === 'edit') {
    heading.textContent = '✏️ Ausflug bearbeiten';
    submitBtn.textContent = 'Änderungen speichern';
    cancelBtn.style.display = '';
  } else {
    heading.textContent = '➕ Neuen Ausflug eintragen';
    submitBtn.textContent = 'Ausflug speichern';
    cancelBtn.style.display = 'none';
  }
}

function startEditTrip(t) {
  editingTripId = t.id;

  document.getElementById('t-title').value = t.title;
  document.getElementById('t-date').value = t.date;
  document.getElementById('t-enddate').value = t.endDate || '';
  document.getElementById('t-location').value = t.location || '';
  document.getElementById('t-text').value = t.text || '';

  tripPhotoManager.load(t.photos, t.coverIndex, 'existing-' + t.id);

  setTripFormMode('edit');
  document.getElementById('neuer-ausflug').scrollIntoView({ behavior: 'smooth' });
}

function resetTripFormToAddMode() {
  document.getElementById('trip-form').reset();
  editingTripId = null;
  tripPhotoManager.reset();
  setTripFormMode('add');
}

async function handleTripFormSubmit(e) {
  e.preventDefault();
  const status = document.getElementById('trip-form-status');
  const title = document.getElementById('t-title').value.trim();
  const date = document.getElementById('t-date').value;
  const endDate = document.getElementById('t-enddate').value;
  const locationName = document.getElementById('t-location').value.trim();
  const text = document.getElementById('t-text').value.trim();

  if (!title || !date) {
    status.textContent = 'Bitte mindestens Titel und Datum angeben.';
    status.style.color = '#c0392b';
    return;
  }

  const { photos, coverIndex } = tripPhotoManager.getResult();

  if (editingTripId) {
    const idx = state.trips.findIndex(x => x.id === editingTripId);
    if (idx !== -1) {
      state.trips[idx] = {
        ...state.trips[idx],
        title, date, endDate, location: locationName, text, photos, coverIndex,
        isExample: false
      };
    }
  } else {
    state.trips.push({
      id: 'trip-' + Date.now(),
      title, date, endDate, location: locationName, text, photos, coverIndex,
      isExample: false
    });
  }

  saveData();
  renderTrips();

  const wasEditing = !!editingTripId;
  resetTripFormToAddMode();
  status.style.color = '#218074';
  status.textContent = wasEditing ? `"${title}" wurde aktualisiert! ✅` : `"${title}" wurde gespeichert! 🎉`;
  setTimeout(() => { status.textContent = ''; }, 4000);
}

// ---------- Export / Import ----------

function exportData() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const today = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `angel-faenge-sicherung-${today}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function importData(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const parsed = JSON.parse(e.target.result);
      if (!parsed.catches || !Array.isArray(parsed.catches)) {
        throw new Error('Ungültiges Format');
      }
      parsed.catches = migrateCatches(parsed.catches);
      if (!Array.isArray(parsed.trips)) parsed.trips = [];
      const replace = confirm(
        'Sicherung gefunden. OK = aktuelle Daten ersetzen, Abbrechen = mit vorhandenen Daten zusammenführen.'
      );
      if (replace) {
        state = parsed;
      } else {
        const existingIds = new Set(state.catches.map(c => c.id));
        parsed.catches.forEach(c => {
          if (!existingIds.has(c.id)) state.catches.push(c);
        });
        const existingTripIds = new Set(state.trips.map(t => t.id));
        parsed.trips.forEach(t => {
          if (!existingTripIds.has(t.id)) state.trips.push(t);
        });
      }
      saveData();
      renderAll();
      alert('Daten erfolgreich wiederhergestellt.');
    } catch (err) {
      alert('Die Datei konnte nicht gelesen werden. Ist es eine gültige Sicherungsdatei?');
      console.error(err);
    }
  };
  reader.readAsText(file);
}

// ---------- Init ----------

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('f-date').value = new Date().toISOString().slice(0, 10);

  populateSpeciesDatalist();
  renderAll();
  initFormMap();

  catchPhotoManager.render();
  tripPhotoManager.render();

  document.getElementById('catch-form').addEventListener('submit', handleFormSubmit);
  document.getElementById('f-photo').addEventListener('change', catchPhotoManager.handleInputChange);
  document.getElementById('form-cancel-btn').addEventListener('click', resetFormToAddMode);

  document.getElementById('trip-form').addEventListener('submit', handleTripFormSubmit);
  document.getElementById('t-photo').addEventListener('change', tripPhotoManager.handleInputChange);
  document.getElementById('trip-form-cancel-btn').addEventListener('click', resetTripFormToAddMode);

  document.getElementById('export-btn').addEventListener('click', exportData);
  document.getElementById('import-input').addEventListener('change', (e) => {
    if (e.target.files[0]) importData(e.target.files[0]);
    e.target.value = '';
  });

  // App-Icon / Offline-Grundgerüst (funktioniert nur über http/https, nicht bei file://)
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(err => console.warn('Service Worker nicht registriert:', err));
  }
});
