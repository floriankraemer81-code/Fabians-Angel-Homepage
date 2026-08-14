import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut,
  setPersistence, browserLocalPersistence
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore, collection, doc, setDoc, deleteDoc, onSnapshot,
  getDoc, getDocs, updateDoc, arrayUnion, arrayRemove
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCAVngjarEu2ffYJOrzDuzd_GuGM3CWzBo",
  authDomain: "fabians-angel-homepage.firebaseapp.com",
  projectId: "fabians-angel-homepage",
  storageBucket: "fabians-angel-homepage.firebasestorage.app",
  messagingSenderId: "503468923853",
  appId: "1:503468923853:web:9cb1a6bc35f4f6f9c70284"
};

const LOGIN_EMAIL = "familie@fabians-angeln.de";
const MAX_PHOTO_CHARS_TOTAL = 700000; // Sicherheitsbudget pro Eintrag (Firestore-Dokumentlimit 1 MB)

const firebaseApp = initializeApp(firebaseConfig);
const auth = getAuth(firebaseApp);
const db = getFirestore(firebaseApp);

const SPECIES_SUGGESTIONS = [
  'Hecht', 'Zander', 'Barsch', 'Karpfen', 'Schleie', 'Aal', 'Wels',
  'Rotauge', 'Rotfeder', 'Brasse', 'Döbel', 'Aland', 'Rapfen', 'Äsche',
  'Bachforelle', 'Regenbogenforelle', 'Meerforelle', 'Dorsch', 'Hering',
  'Makrele', 'Wolfsbarsch', 'Scholle'
];

const BAIT_SUGGESTIONS = [
  'Wurm', 'Made', 'Mais', 'Teig', 'Boilie', 'Pellets', 'Gummifisch',
  'Spinner', 'Wobbler', 'Blinker', 'Twister', 'Fliege', 'Köderfisch', 'Pose'
];

// Echte Fotos für die Wunschliste (Wikimedia Commons, freie Lizenz, siehe images/fish/SOURCES.txt)
const FISH_PHOTOS = new Set([
  'hecht', 'zander', 'barsch', 'karpfen', 'schleie', 'aal', 'wels',
  'rotauge', 'rotfeder', 'brasse', 'doebel', 'aland', 'rapfen', 'aesche',
  'bachforelle', 'regenbogenforelle', 'meerforelle', 'dorsch', 'hering',
  'makrele', 'wolfsbarsch', 'scholle'
]);

function normalizeSpeciesKey(name) {
  return name.trim().toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/\s+/g, '');
}

function fishPhotoFor(name) {
  const key = normalizeSpeciesKey(name);
  return FISH_PHOTOS.has(key) ? `images/fish/${key}.jpg` : null;
}

// Feste Farbpalette für Karten-Icons je Fischart (deterministisch per Namens-Hash)
const MARKER_COLORS = ['#0b3d5c', '#2a9d8f', '#e76f51', '#e9c46a', '#264653', '#6a4c93', '#b5838d', '#1982c4', '#8ac926', '#ff595e'];

function colorForSpecies(species) {
  const key = species.trim().toLowerCase();
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  return MARKER_COLORS[hash % MARKER_COLORS.length];
}

function seedData() {
  return [
    {
      id: 'seed-1',
      species: 'Hecht',
      date: new Date(Date.now() - 12 * 86400000).toISOString().slice(0, 10),
      weight: 3.2,
      length: 68,
      bait: 'Gummifisch',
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
      bait: 'Boilie',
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

const state = { catches: [], trips: [], wishlist: [...SPECIES_SUGGESTIONS] };
let map, formMap, formMarker;
const mapMarkers = [];

let editingId = null;
let editingTripId = null;

// ---------- Foto-Manager (mehrere Fotos, Vorschaubild auswählen) ----------
// Wiederverwendbar für Fänge und Angelausflüge. Fotos werden als komprimierte
// Base64-Strings direkt im Datenbank-Dokument gespeichert (kein Datei-Speicher nötig).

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
        const currentTotal = photos.reduce((sum, p) => sum + p.dataURL.length, 0);
        if (currentTotal + dataURL.length > MAX_PHOTO_CHARS_TOTAL) {
          alert('Zu viele bzw. zu große Fotos für einen Eintrag. Bitte erst ein Foto entfernen oder weniger auswählen.');
          continue;
        }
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

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str ?? '';
  return div.innerHTML;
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
      ${c.bait ? `<div class="catch-meta">🪱 ${escapeHtml(c.bait)}</div>` : ''}
      ${c.location && c.location.name ? `<div class="catch-meta">📍 ${escapeHtml(c.location.name)}</div>` : ''}
      ${c.note ? `<div class="catch-note">${escapeHtml(c.note)}</div>` : ''}
    </div>
  `;

  div.querySelector('.delete-btn').addEventListener('click', async () => {
    if (confirm(`"${c.species}" vom ${formatDateDE(c.date)} wirklich löschen?`)) {
      await deleteDoc(doc(db, 'catches', c.id));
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
      bySpecies.set(key, { name: c.species.trim(), count: 0, photo: null, baitCounts: new Map() });
    }
    const entry = bySpecies.get(key);
    entry.count++;
    if (!entry.photo) {
      const cover = coverPhotoOf(c);
      if (cover) entry.photo = cover;
    }
    if (c.bait && c.bait.trim()) {
      const baitKey = c.bait.trim();
      entry.baitCounts.set(baitKey, (entry.baitCounts.get(baitKey) || 0) + 1);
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
      const bestBait = [...entry.baitCounts.entries()].sort((a, b) => b[1] - a[1])[0];
      div.innerHTML = `
        ${thumb}
        <div class="content">
          <h4>${escapeHtml(entry.name)}</h4>
          <div class="count">${entry.count}× gefangen</div>
          ${bestBait ? `<div class="best-bait">🪱 ${escapeHtml(bestBait[0])} (${bestBait[1]}×)</div>` : ''}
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
    const photo = fishPhotoFor(name);
    const thumb = photo
      ? `<img class="thumb" src="${photo}" alt="${escapeHtml(name)}">`
      : `<div class="thumb-placeholder">🎯</div>`;
    div.innerHTML = `
      <button class="remove-wishlist-btn" title="Von der Wunschliste entfernen">✕</button>
      ${thumb}
      <div class="content">
        <h4>${escapeHtml(name)}</h4>
        <div class="count">Noch nicht gefangen</div>
      </div>
    `;
    div.querySelector('.remove-wishlist-btn').addEventListener('click', async () => {
      await setDoc(doc(db, 'meta', 'wishlist'), { species: arrayRemove(name) }, { merge: true });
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

  addForm.querySelector('#wishlist-add-btn').addEventListener('click', async () => {
    const input = document.getElementById('wishlist-input');
    const value = input.value.trim();
    if (!value) return;
    const exists = state.wishlist.some(w => w.trim().toLowerCase() === value.toLowerCase());
    if (!exists) {
      await setDoc(doc(db, 'meta', 'wishlist'), { species: arrayUnion(value) }, { merge: true });
    }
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

function populateMapFilters() {
  const speciesSelect = document.getElementById('map-filter-species');
  const yearSelect = document.getElementById('map-filter-year');
  const prevSpecies = speciesSelect.value;
  const prevYear = yearSelect.value;

  const species = [...new Set(state.catches.map(c => c.species.trim()))].sort((a, b) => a.localeCompare(b, 'de'));
  const years = [...new Set(state.catches.map(c => c.date.slice(0, 4)))].sort((a, b) => b.localeCompare(a));

  speciesSelect.innerHTML = '<option value="">Alle Arten</option>' +
    species.map(s => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('');
  yearSelect.innerHTML = '<option value="">Alle Jahre</option>' +
    years.map(y => `<option value="${y}">${y}</option>`).join('');

  if (species.includes(prevSpecies)) speciesSelect.value = prevSpecies;
  if (years.includes(prevYear)) yearSelect.value = prevYear;
}

function speciesMarkerIcon(species) {
  const color = colorForSpecies(species);
  return L.divIcon({
    className: '',
    html: `<div class="species-marker" style="background:${color}"><span>🐟</span></div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 28],
    popupAnchor: [0, -28]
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

  populateMapFilters();

  mapMarkers.forEach(m => map.removeLayer(m));
  mapMarkers.length = 0;

  const speciesFilter = document.getElementById('map-filter-species').value;
  const yearFilter = document.getElementById('map-filter-year').value;
  const filtered = state.catches.filter(c => {
    if (speciesFilter && c.species.trim() !== speciesFilter) return false;
    if (yearFilter && c.date.slice(0, 4) !== yearFilter) return false;
    return true;
  });

  // Fänge nach Ort gruppieren (gerundet), damit mehrere Fänge am selben Platz einen Marker teilen
  const byLocation = new Map();
  filtered.forEach(c => {
    if (!c.location) return;
    const key = `${c.location.lat.toFixed(4)},${c.location.lng.toFixed(4)}`;
    if (!byLocation.has(key)) byLocation.set(key, []);
    byLocation.get(key).push(c);
  });

  byLocation.forEach((list, key) => {
    const [lat, lng] = key.split(',').map(Number);
    const sorted = list.sort((a, b) => b.date.localeCompare(a.date));
    const name = sorted[0].location.name || 'Angelplatz';
    const popupList = sorted
      .map(c => `${escapeHtml(c.species)} (${formatDateDE(c.date)})`)
      .join('<br>');
    const marker = L.marker([lat, lng], { icon: speciesMarkerIcon(sorted[0].species) }).addTo(map);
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
  const baitList = document.getElementById('bait-list');
  baitList.innerHTML = BAIT_SUGGESTIONS.map(s => `<option value="${escapeHtml(s)}">`).join('');
}

const DEFAULT_CENTER = [49.1244, 8.5980]; // Bruchsal-Region als Startpunkt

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

function resizeImage(file, maxDim = 900, quality = 0.65) {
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

function resizeDataURL(dataURL, maxDim = 900, quality = 0.65) {
  return new Promise((resolve, reject) => {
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
    img.src = dataURL;
  });
}

// ---------- Modal (Neuer Fang / Neuer Ausflug) ----------

function openEntryModal(tab) {
  document.getElementById('entry-modal').style.display = 'flex';
  if (tab) switchModalTab(tab);
}

function closeEntryModal() {
  document.getElementById('entry-modal').style.display = 'none';
}

function switchModalTab(tab) {
  document.querySelectorAll('.modal-tab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
  document.getElementById('modal-tab-fang').style.display = tab === 'fang' ? '' : 'none';
  document.getElementById('modal-tab-ausflug').style.display = tab === 'ausflug' ? '' : 'none';
}

function initEntryModal() {
  document.getElementById('add-entry-fab').addEventListener('click', () => openEntryModal('fang'));
  document.getElementById('modal-close-btn').addEventListener('click', closeEntryModal);
  document.getElementById('entry-modal').addEventListener('click', (e) => {
    if (e.target.id === 'entry-modal') closeEntryModal();
  });
  document.querySelectorAll('.modal-tab').forEach(btn => {
    btn.addEventListener('click', () => switchModalTab(btn.dataset.tab));
  });
}

// ---------- Formular absenden (Fänge) ----------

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
  document.getElementById('f-bait').value = c.bait || '';
  document.getElementById('f-locname').value = c.location?.name || '';
  document.getElementById('f-note').value = c.note || '';

  clearFormLocation();
  if (c.location) setFormLocation(c.location.lat, c.location.lng);

  catchPhotoManager.load(c.photos, c.coverIndex, 'existing-' + c.id);

  setFormMode('edit');
  openEntryModal('fang');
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
  const bait = document.getElementById('f-bait').value.trim();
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
  const id = editingId || ('c-' + Date.now());
  const wasEditing = !!editingId;

  status.style.color = '#218074';
  status.textContent = 'Speichere...';

  try {
    await setDoc(doc(db, 'catches', id), {
      species, date, weight, length, bait, location, note, photos, coverIndex, isExample: false
    });
  } catch (err) {
    console.error(err);
    status.style.color = '#c0392b';
    status.textContent = 'Fehler beim Speichern: ' + err.message;
    return;
  }

  resetFormToAddMode();
  status.style.color = '#218074';
  status.textContent = wasEditing ? `"${species}" wurde aktualisiert! ✅` : `"${species}" wurde gespeichert! 🎉`;
  setTimeout(() => { status.textContent = ''; }, 4000);
  setTimeout(closeEntryModal, 1200);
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

  div.querySelector('.delete-btn').addEventListener('click', async () => {
    if (confirm(`Ausflug "${t.title}" wirklich löschen?`)) {
      await deleteDoc(doc(db, 'trips', t.id));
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
  openEntryModal('ausflug');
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
  const id = editingTripId || ('trip-' + Date.now());
  const wasEditing = !!editingTripId;

  status.style.color = '#218074';
  status.textContent = 'Speichere...';

  try {
    await setDoc(doc(db, 'trips', id), {
      title, date, endDate, location: locationName, text, photos, coverIndex, isExample: false
    });
  } catch (err) {
    console.error(err);
    status.style.color = '#c0392b';
    status.textContent = 'Fehler beim Speichern: ' + err.message;
    return;
  }

  resetTripFormToAddMode();
  status.style.color = '#218074';
  status.textContent = wasEditing ? `"${title}" wurde aktualisiert! ✅` : `"${title}" wurde gespeichert! 🎉`;
  setTimeout(() => { status.textContent = ''; }, 4000);
  setTimeout(closeEntryModal, 1200);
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
  reader.onload = async (e) => {
    try {
      const parsed = JSON.parse(e.target.result);
      if (!parsed.catches || !Array.isArray(parsed.catches)) {
        throw new Error('Ungültiges Format');
      }
      if (!Array.isArray(parsed.trips)) parsed.trips = [];

      const proceed = confirm(
        `Sicherung gefunden mit ${parsed.catches.length} Fängen und ${parsed.trips.length} Ausflügen. ` +
        `Jetzt in die gemeinsame Cloud-Datenbank importieren? (Bestehende Einträge mit gleicher ID werden überschrieben)`
      );
      if (!proceed) return;

      for (const c of parsed.catches) {
        const oldPhotos = c.photos || (c.photo ? [c.photo] : []);
        const photos = [];
        for (const p of oldPhotos) photos.push(await resizeDataURL(p));
        const id = c.id || ('c-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7));
        await setDoc(doc(db, 'catches', id), {
          species: c.species, date: c.date, weight: c.weight ?? null, length: c.length ?? null,
          location: c.location || null, note: c.note || '', photos,
          coverIndex: Math.min(c.coverIndex || 0, Math.max(photos.length - 1, 0)),
          isExample: false
        });
      }

      for (const t of parsed.trips) {
        const photos = [];
        for (const p of (t.photos || [])) photos.push(await resizeDataURL(p));
        const id = t.id || ('trip-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7));
        await setDoc(doc(db, 'trips', id), {
          title: t.title, date: t.date, endDate: t.endDate || '', location: t.location || '',
          text: t.text || '', photos,
          coverIndex: Math.min(t.coverIndex || 0, Math.max(photos.length - 1, 0)),
          isExample: false
        });
      }

      if (Array.isArray(parsed.wishlist) && parsed.wishlist.length) {
        await setDoc(doc(db, 'meta', 'wishlist'), { species: arrayUnion(...parsed.wishlist) }, { merge: true });
      }

      alert('Import abgeschlossen!');
    } catch (err) {
      alert('Die Datei konnte nicht importiert werden: ' + err.message);
      console.error(err);
    }
  };
  reader.readAsText(file);
}

// ---------- Cloud-Datenbank: Live-Synchronisierung ----------

async function ensureSeedData() {
  const catchesSnap = await getDocs(collection(db, 'catches'));
  if (catchesSnap.empty) {
    for (const c of seedData()) {
      const { id, ...data } = c;
      await setDoc(doc(db, 'catches', id), data);
    }
  }
  const tripsSnap = await getDocs(collection(db, 'trips'));
  if (tripsSnap.empty) {
    for (const t of seedTrips()) {
      const { id, ...data } = t;
      await setDoc(doc(db, 'trips', id), data);
    }
  }
  const wishlistSnap = await getDoc(doc(db, 'meta', 'wishlist'));
  if (!wishlistSnap.exists()) {
    await setDoc(doc(db, 'meta', 'wishlist'), { species: SPECIES_SUGGESTIONS });
  }
}

function startRealtimeSync() {
  onSnapshot(collection(db, 'catches'), snap => {
    state.catches = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderCatches();
    renderRecords();
    renderSpeciesOverview();
    renderMap();
  });
  onSnapshot(collection(db, 'trips'), snap => {
    state.trips = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderTrips();
  });
  onSnapshot(doc(db, 'meta', 'wishlist'), snap => {
    state.wishlist = snap.exists() ? (snap.data().species || []) : [...SPECIES_SUGGESTIONS];
    renderSpeciesOverview();
  });
}

// ---------- Login / Auth ----------

async function initAuth() {
  await setPersistence(auth, browserLocalPersistence);

  document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const pw = document.getElementById('login-password').value;
    const errorEl = document.getElementById('login-error');
    errorEl.textContent = '';
    try {
      await signInWithEmailAndPassword(auth, LOGIN_EMAIL, pw);
    } catch (err) {
      console.error(err);
      errorEl.textContent = 'Falscher Zugangscode.';
    }
  });

  document.getElementById('logout-btn').addEventListener('click', () => signOut(auth));

  onAuthStateChanged(auth, async (user) => {
    if (user) {
      document.getElementById('login-gate').style.display = 'none';
      document.getElementById('app-content').style.display = '';
      document.getElementById('login-password').value = '';
      try {
        await ensureSeedData();
      } catch (err) {
        console.error('Konnte Beispieldaten nicht anlegen:', err);
      }
      startRealtimeSync();
    } else {
      document.getElementById('login-gate').style.display = '';
      document.getElementById('app-content').style.display = 'none';
    }
  });
}

// ---------- Init ----------

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('f-date').value = new Date().toISOString().slice(0, 10);

  populateSpeciesDatalist();
  initFormMap();

  catchPhotoManager.render();
  tripPhotoManager.render();

  document.getElementById('catch-form').addEventListener('submit', handleFormSubmit);
  document.getElementById('f-photo').addEventListener('change', catchPhotoManager.handleInputChange);
  document.getElementById('form-cancel-btn').addEventListener('click', () => { resetFormToAddMode(); closeEntryModal(); });

  document.getElementById('trip-form').addEventListener('submit', handleTripFormSubmit);
  document.getElementById('t-photo').addEventListener('change', tripPhotoManager.handleInputChange);
  document.getElementById('trip-form-cancel-btn').addEventListener('click', () => { resetTripFormToAddMode(); closeEntryModal(); });

  document.getElementById('export-btn').addEventListener('click', exportData);
  document.getElementById('import-input').addEventListener('change', (e) => {
    if (e.target.files[0]) importData(e.target.files[0]);
    e.target.value = '';
  });

  document.getElementById('map-filter-species').addEventListener('change', renderMap);
  document.getElementById('map-filter-year').addEventListener('change', renderMap);

  initEntryModal();
  initAuth();

  // App-Icon / Offline-Grundgerüst (funktioniert nur über http/https, nicht bei file://)
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(err => console.warn('Service Worker nicht registriert:', err));
  }
});
