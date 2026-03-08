// ===== Storage =====
const STORAGE_KEY = 'telecom_data';

function getState() {
  try { const d = localStorage.getItem(STORAGE_KEY); if (d) return JSON.parse(d); } catch {}
  return { msans: [], srs: [], pcs: [], abonnes: [] };
}
function saveState(s) { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); }

function getMSANs() { return getState().msans; }
function getSRs() { return getState().srs; }
function getPCs() { return getState().pcs; }
function getAbonnes() { return getState().abonnes; }

function addMSAN(m) { const s = getState(); s.msans.push(m); saveState(s); }
function addSR(r) { const s = getState(); s.srs.push(r); saveState(s); }
function addPC(p) { const s = getState(); s.pcs.push(p); saveState(s); }
function addAbonne(a) { const s = getState(); s.abonnes.push(a); saveState(s); }
function updateMSAN(m) { const s = getState(); const i = s.msans.findIndex(x => x.id === m.id); if (i >= 0) s.msans[i] = m; saveState(s); }
function updateSR(r) { const s = getState(); const i = s.srs.findIndex(x => x.id === r.id); if (i >= 0) s.srs[i] = r; saveState(s); }
function updatePC(p) { const s = getState(); const i = s.pcs.findIndex(x => x.id === p.id); if (i >= 0) s.pcs[i] = p; saveState(s); }

function deleteMSAN(id) { const s = getState(); s.msans = s.msans.filter(x => x.id !== id); s.abonnes = s.abonnes.filter(a => a.msanId !== id); saveState(s); }
function deleteSR(id) { const s = getState(); s.srs = s.srs.filter(x => x.id !== id); s.abonnes = s.abonnes.filter(a => a.srId !== id); saveState(s); }
function deletePC(id) { const s = getState(); s.pcs = s.pcs.filter(x => x.id !== id); s.abonnes = s.abonnes.filter(a => a.pcId !== id); saveState(s); }

// ===== Data factories =====
function createPorts(count, start = 0) {
  return Array.from({ length: count }, (_, i) => ({ number: start + i, status: 'empty' }));
}
function createDispos(count) {
  return Array.from({ length: count }, (_, i) => ({ number: i + 1, paires: createPorts(28, 1) }));
}
function createTite(num) { return { number: num, dispos: createDispos(4) }; }
function createDistributionTite(num) { return { number: num, dispos: createDispos(4) }; }
function createCarte(num) { return { number: num, ports: createPorts(64, 0) }; }
function uuid() { return crypto.randomUUID(); }

// ===== Map =====
let map, markersLayer;
let pickingCoords = false, coordsCallback = null;

function initMap() {
  map = L.map('map').setView([35.006, -5.908], 13);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap' }).addTo(map);
  markersLayer = L.layerGroup().addTo(map);

  map.on('click', function (e) {
    if (pickingCoords && coordsCallback) {
      coordsCallback(e.latlng.lat, e.latlng.lng);
      coordsCallback = null;
      pickingCoords = false;
      document.getElementById('pickBanner').classList.add('hidden');
    }
  });

  refreshMarkers();
}

function makeIcon(label, bg, border) {
  return L.divIcon({
    html: `<div style="background:${bg};color:#000;font-weight:bold;font-size:10px;padding:2px 6px;border-radius:4px;white-space:nowrap;border:2px solid ${border};">${label}</div>`,
    className: '',
    iconSize: [50, 24],
    iconAnchor: [25, 12],
  });
}

const msanIcon = makeIcon('MSAN', 'hsl(185,70%,45%)', 'hsl(185,70%,35%)');
const srIcon = makeIcon('SR', 'hsl(35,90%,55%)', 'hsl(35,90%,40%)');
const pcIcon = makeIcon('PC', 'hsl(145,65%,42%)', 'hsl(145,65%,32%)');

function refreshMarkers() {
  markersLayer.clearLayers();
  const hoverInfo = document.getElementById('hover-info');

  getMSANs().forEach(m => {
    const marker = L.marker([m.lat, m.lng], { icon: msanIcon });
    marker.on('mouseover', () => { hoverInfo.textContent = m.name; });
    marker.on('mouseout', () => { hoverInfo.textContent = ''; });
    marker.bindPopup(`<div style="color:#000"><strong>MSAN: ${m.name}</strong><br/>Type: ${m.type === 'indoor' ? 'Indoor' : 'Outdoor'}<br/>Cartes: ${m.cartes.length} | Fermes: ${m.fermes.length}<br/><button onclick="openDetail('msan','${m.id}')" style="margin-top:4px;padding:2px 8px;background:hsl(185,70%,45%);color:#000;border:none;border-radius:4px;cursor:pointer;">Ouvrir détails</button></div>`);
    markersLayer.addLayer(marker);
  });
  getSRs().forEach(s => {
    const marker = L.marker([s.lat, s.lng], { icon: srIcon });
    marker.on('mouseover', () => { hoverInfo.textContent = s.name; });
    marker.on('mouseout', () => { hoverInfo.textContent = ''; });
    marker.bindPopup(`<div style="color:#000"><strong>SR: ${s.name}</strong><br/>Transport Fermes: ${s.transportFermes ? s.transportFermes.length : 0} | Distribution: ${s.distributionTites.length}<br/><button onclick="openDetail('sr','${s.id}')" style="margin-top:4px;padding:2px 8px;background:hsl(35,90%,55%);color:#000;border:none;border-radius:4px;cursor:pointer;">Ouvrir détails</button></div>`);
    markersLayer.addLayer(marker);
  });
  getPCs().forEach(p => {
    const marker = L.marker([p.lat, p.lng], { icon: pcIcon });
    marker.on('mouseover', () => { hoverInfo.textContent = 'PC ' + p.number; });
    marker.on('mouseout', () => { hoverInfo.textContent = ''; });
    marker.bindPopup(`<div style="color:#000"><strong>PC: ${p.number}</strong><br/><button onclick="openDetail('pc','${p.id}')" style="margin-top:4px;padding:2px 8px;background:hsl(145,65%,42%);color:#000;border:none;border-radius:4px;cursor:pointer;">Ouvrir détails</button></div>`);
    markersLayer.addLayer(marker);
  });
}

// ===== Modal helpers =====
function showModal(html) {
  document.getElementById('modalContent').innerHTML = html;
  document.getElementById('modal').classList.remove('hidden');
}
function hideModal() { document.getElementById('modal').classList.add('hidden'); }

// ===== Port choice modal =====
function showPortChoice(callback) {
  const html = `
    <div class="noc-header"><span>État du port</span><span style="cursor:pointer" onclick="hidePortChoice()">✕</span></div>
    <div class="noc-body space-y">
      <div class="device-card" onclick="portChoiceResult('empty')"><span class="text-muted font-bold">○ Port vide</span><p class="text-xs text-muted">Par défaut - non utilisé</p></div>
      <div class="device-card" onclick="portChoiceResult('ok')"><span class="text-success font-bold">✓ Port bon</span><p class="text-xs text-muted">Fonctionne correctement</p></div>
      <div class="device-card" onclick="portChoiceResult('bad')"><span class="text-destructive font-bold">✗ Port cassé</span><p class="text-xs text-muted">En panne / défectueux</p></div>
    </div>
  `;
  document.getElementById('portChoiceContent').innerHTML = html;
  document.getElementById('portChoiceModal').classList.remove('hidden');
  window._portChoiceCallback = callback;
}
function hidePortChoice() { document.getElementById('portChoiceModal').classList.add('hidden'); }
function portChoiceResult(status) {
  hidePortChoice();
  if (window._portChoiceCallback) window._portChoiceCallback(status);
}

// ===== Picking coords =====
function startPickCoords(cb) {
  coordsCallback = cb;
  pickingCoords = true;
  document.getElementById('pickBanner').classList.remove('hidden');
  hideModal();
}

// ===== Creation wizard =====
function openCreation() {
  showModal(`
    <div class="noc-header"><span>⚡ Nouvelle création</span><span style="cursor:pointer" onclick="hideModal()">✕</span></div>
    <div class="noc-body space-y">
      <p class="text-muted text-sm">Entrez le mot de passe administrateur pour continuer</p>
      <input id="pwInput" type="password" class="form-input" placeholder="Mot de passe" />
      <div id="pwError" class="text-destructive text-sm"></div>
      <button class="btn-primary" onclick="checkPassword()">Entrer</button>
    </div>
  `);
  setTimeout(() => { const el = document.getElementById('pwInput'); if (el) el.focus(); }, 100);
}

function checkPassword() {
  if (document.getElementById('pwInput').value === '1212') {
    showChooseType();
  } else {
    document.getElementById('pwError').textContent = 'Mot de passe incorrect';
  }
}

function showChooseType() {
  showModal(`
    <div class="noc-header"><span>⚡ Nouvelle création</span><span style="cursor:pointer" onclick="hideModal()">✕</span></div>
    <div class="noc-body space-y">
      <p class="text-muted text-sm">Choisissez le type d'élément à créer</p>
      <div class="device-card" onclick="showMSANType()"><span class="text-primary font-bold">📡 MSAN</span><p class="text-xs text-muted mt-2">Créer un nouveau MSAN (Indoor ou Outdoor)</p></div>
      <div class="device-card" onclick="showSRForm()"><span class="text-accent font-bold">🔌 SR</span><p class="text-xs text-muted mt-2">Créer un sous-répartiteur</p></div>
      <div class="device-card" onclick="showPCForm()"><span class="text-success font-bold">📦 PC</span><p class="text-xs text-muted mt-2">Créer un point de concentration</p></div>
    </div>
  `);
}

// ===== MSAN Creation =====
let msanFormData = { type: 'indoor', name: '', lat: '', lng: '', cartes: 8, fermes: [{ number: 1, tites: [{ number: 1 }] }] };

function showMSANType() {
  showModal(`
    <div class="noc-header"><span>📡 Type MSAN</span><span style="cursor:pointer" onclick="hideModal()">✕</span></div>
    <div class="noc-body space-y">
      <div class="device-card" onclick="msanFormData.type='indoor';showMSANForm()"><span class="text-primary font-bold">🏢 Indoor</span><p class="text-xs text-muted mt-2">MSAN à l'intérieur du bâtiment</p></div>
      <div class="device-card" onclick="msanFormData.type='outdoor';showMSANForm()"><span class="text-primary font-bold">🌍 Outdoor</span><p class="text-xs text-muted mt-2">MSAN à l'extérieur</p></div>
    </div>
  `);
}

function saveMSANFormInputs() {
  const n = document.getElementById('msanName');
  const la = document.getElementById('msanLat');
  const ln = document.getElementById('msanLng');
  const c = document.getElementById('msanCartes');
  if (n) msanFormData.name = n.value;
  if (la) msanFormData.lat = la.value;
  if (ln) msanFormData.lng = ln.value;
  if (c) msanFormData.cartes = parseInt(c.value) || 8;
}

function showMSANForm() {
  // Save current inputs before re-render
  saveMSANFormInputs();

  let fermesHTML = msanFormData.fermes.map((f, fi) => {
    let titesHTML = f.tites.map((t, ti) => `
      <div class="flex-row">
        <span class="text-xs text-muted">Tite:</span>
        <input type="number" class="form-input" style="width:60px" value="${t.number}" onchange="saveMSANFormInputs();msanFormData.fermes[${fi}].tites[${ti}].number=parseInt(this.value)||0" />
        <button class="btn-danger" onclick="saveMSANFormInputs();msanFormData.fermes[${fi}].tites.splice(${ti},1);showMSANForm()">✕</button>
      </div>
    `).join('');
    return `
      <div style="background:var(--muted);border-radius:var(--radius);padding:8px;" class="space-y-sm">
        <div class="flex-row">
          <span class="text-xs text-muted">Ferme n°:</span>
          <input type="number" class="form-input" style="width:60px" value="${f.number}" onchange="saveMSANFormInputs();msanFormData.fermes[${fi}].number=parseInt(this.value)||0" />
          <button class="btn-danger" onclick="saveMSANFormInputs();msanFormData.fermes.splice(${fi},1);showMSANForm()">Suppr</button>
        </div>
        <div style="padding-left:16px;" class="space-y-sm">
          <div class="flex-row" style="justify-content:space-between"><span class="text-xs text-muted">Tites:</span><button class="text-primary text-xs" style="background:none;border:none;cursor:pointer;color:var(--primary)" onclick="saveMSANFormInputs();msanFormData.fermes[${fi}].tites.push({number:msanFormData.fermes[${fi}].tites.length+1});showMSANForm()">+ Tite</button></div>
          ${titesHTML}
        </div>
      </div>
    `;
  }).join('');

  showModal(`
    <div class="noc-header"><span>📡 Créer MSAN (${msanFormData.type === 'indoor' ? 'Indoor' : 'Outdoor'})</span><span style="cursor:pointer" onclick="hideModal()">✕</span></div>
    <div class="noc-body space-y">
      <div id="msanError" class="text-destructive text-sm"></div>
      <input id="msanName" class="form-input" placeholder="Nom du MSAN (ex: KSARKEBIR4-1)" value="${msanFormData.name}" />
      <div class="flex-row flex-wrap">
        <input id="msanLat" class="form-input" style="flex:1;min-width:80px" placeholder="Latitude" value="${msanFormData.lat}" />
        <input id="msanLng" class="form-input" style="flex:1;min-width:80px" placeholder="Longitude" value="${msanFormData.lng}" />
        <button class="btn-secondary" onclick="saveMSANFormInputs();startPickCoords(function(lat,lng){msanFormData.lat=lat.toFixed(6);msanFormData.lng=lng.toFixed(6);showMSANForm();})">📍</button>
      </div>
      <input id="msanCartes" type="number" class="form-input" placeholder="Nombre de cartes" value="${msanFormData.cartes}" min="1" max="20" />
      <div style="border:1px solid var(--border);border-radius:var(--radius);padding:10px;" class="space-y-sm">
        <div class="flex-row" style="justify-content:space-between">
          <span class="text-sm font-bold text-primary">Fermes</span>
          <button style="background:none;border:none;cursor:pointer;color:var(--primary);font-size:0.75rem" onclick="saveMSANFormInputs();msanFormData.fermes.push({number:msanFormData.fermes.length+1,tites:[{number:1}]});showMSANForm()">+ Ajouter Ferme</button>
        </div>
        ${fermesHTML}
      </div>
      <div class="flex-row">
        <button class="btn-secondary" onclick="showChooseType()">Retour</button>
        <button class="btn-primary" onclick="submitMSAN()">Créer MSAN</button>
      </div>
    </div>
  `);
}

function submitMSAN() {
  saveMSANFormInputs();
  const name = msanFormData.name.trim();
  const lat = parseFloat(msanFormData.lat);
  const lng = parseFloat(msanFormData.lng);
  const cartes = msanFormData.cartes || 8;
  if (!name || isNaN(lat) || isNaN(lng)) { document.getElementById('msanError').textContent = 'Veuillez remplir tous les champs'; return; }
  
  const msan = {
    id: uuid(), name, type: msanFormData.type, lat, lng,
    cartes: Array.from({ length: cartes }, (_, i) => createCarte(i + 1)),
    fermes: msanFormData.fermes.map(f => ({ number: f.number, tites: f.tites.map(t => createTite(t.number)) }))
  };
  addMSAN(msan);
  msanFormData = { type: 'indoor', name: '', lat: '', lng: '', cartes: 8, fermes: [{ number: 1, tites: [{ number: 1 }] }] };
  hideModal();
  refreshMarkers();
}

// ===== SR Creation =====
let srFormData = { name: '', lat: '', lng: '', transportFermes: [{ number: 1, tites: [{ number: 1 }] }], distTites: [{ number: 1 }] };

function saveSRFormInputs() {
  const n = document.getElementById('srName');
  const la = document.getElementById('srLat');
  const ln = document.getElementById('srLng');
  if (n) srFormData.name = n.value;
  if (la) srFormData.lat = la.value;
  if (ln) srFormData.lng = ln.value;
}

function showSRForm() {
  saveSRFormInputs();

  let trFermesHTML = srFormData.transportFermes.map((f, fi) => {
    let titesHTML = f.tites.map((t, ti) => `
      <div class="flex-row">
        <span class="text-xs text-muted">Tite:</span>
        <input type="number" class="form-input" style="width:60px" value="${t.number}" onchange="saveSRFormInputs();srFormData.transportFermes[${fi}].tites[${ti}].number=parseInt(this.value)||0" />
        <button class="btn-danger" onclick="saveSRFormInputs();srFormData.transportFermes[${fi}].tites.splice(${ti},1);showSRForm()">✕</button>
      </div>
    `).join('');
    return `
      <div style="background:var(--muted);border-radius:var(--radius);padding:8px;" class="space-y-sm">
        <div class="flex-row">
          <span class="text-xs text-muted">Ferme n°:</span>
          <input type="number" class="form-input" style="width:60px" value="${f.number}" onchange="saveSRFormInputs();srFormData.transportFermes[${fi}].number=parseInt(this.value)||0" />
          <button class="btn-danger" onclick="saveSRFormInputs();srFormData.transportFermes.splice(${fi},1);showSRForm()">Suppr</button>
        </div>
        <div style="padding-left:16px;" class="space-y-sm">
          <div class="flex-row" style="justify-content:space-between"><span class="text-xs text-muted">Tites:</span><button class="text-primary text-xs" style="background:none;border:none;cursor:pointer;color:var(--accent)" onclick="saveSRFormInputs();srFormData.transportFermes[${fi}].tites.push({number:srFormData.transportFermes[${fi}].tites.length+1});showSRForm()">+ Tite</button></div>
          ${titesHTML}
        </div>
      </div>
    `;
  }).join('');

  let dtHTML = srFormData.distTites.map((t, i) => `
    <div class="flex-row"><span class="text-xs text-muted">Tite:</span><input type="number" class="form-input" style="width:60px" value="${t.number}" onchange="saveSRFormInputs();srFormData.distTites[${i}].number=parseInt(this.value)||0" /><button class="btn-danger" onclick="saveSRFormInputs();srFormData.distTites.splice(${i},1);showSRForm()">✕</button></div>
  `).join('');

  showModal(`
    <div class="noc-header"><span>🔌 Créer SR</span><span style="cursor:pointer" onclick="hideModal()">✕</span></div>
    <div class="noc-body space-y">
      <div id="srError" class="text-destructive text-sm"></div>
      <input id="srName" class="form-input" placeholder="Nom du SR (ex: Moulay Mehdi)" value="${srFormData.name}" />
      <div class="flex-row flex-wrap">
        <input id="srLat" class="form-input" style="flex:1;min-width:80px" placeholder="Latitude" value="${srFormData.lat}" />
        <input id="srLng" class="form-input" style="flex:1;min-width:80px" placeholder="Longitude" value="${srFormData.lng}" />
        <button class="btn-secondary" onclick="saveSRFormInputs();startPickCoords(function(lat,lng){srFormData.lat=lat.toFixed(6);srFormData.lng=lng.toFixed(6);showSRForm();})">📍</button>
      </div>
      <div style="border:1px solid var(--border);border-radius:var(--radius);padding:10px;" class="space-y-sm">
        <div class="flex-row" style="justify-content:space-between">
          <span class="text-sm font-bold text-accent">Fermes Transport</span>
          <button style="background:none;border:none;cursor:pointer;color:var(--accent);font-size:0.75rem" onclick="saveSRFormInputs();srFormData.transportFermes.push({number:srFormData.transportFermes.length+1,tites:[{number:1}]});showSRForm()">+ Ajouter Ferme</button>
        </div>
        ${trFermesHTML}
      </div>
      <div style="border:1px solid var(--border);border-radius:var(--radius);padding:10px;" class="space-y-sm">
        <div class="flex-row" style="justify-content:space-between"><span class="text-sm font-bold text-accent">Distribution Tites</span><button style="background:none;border:none;cursor:pointer;color:var(--accent);font-size:0.75rem" onclick="saveSRFormInputs();srFormData.distTites.push({number:srFormData.distTites.length+1});showSRForm()">+ Ajouter</button></div>
        ${dtHTML}
      </div>
      <div class="flex-row">
        <button class="btn-secondary" onclick="showChooseType()">Retour</button>
        <button class="btn-primary" onclick="submitSR()">Créer SR</button>
      </div>
    </div>
  `);
}

function submitSR() {
  saveSRFormInputs();
  const name = srFormData.name.trim();
  const lat = parseFloat(srFormData.lat);
  const lng = parseFloat(srFormData.lng);
  if (!name || isNaN(lat) || isNaN(lng)) { document.getElementById('srError').textContent = 'Veuillez remplir tous les champs'; return; }
  
  const sr = {
    id: uuid(), name, lat, lng,
    transportFermes: srFormData.transportFermes.map(f => ({
      number: f.number,
      tites: f.tites.map(t => createTite(t.number))
    })),
    distributionTites: srFormData.distTites.map(t => createDistributionTite(t.number))
  };
  addSR(sr);
  srFormData = { name: '', lat: '', lng: '', transportFermes: [{ number: 1, tites: [{ number: 1 }] }], distTites: [{ number: 1 }] };
  hideModal();
  refreshMarkers();
}

// ===== PC Creation =====
function showPCForm() {
  showModal(`
    <div class="noc-header"><span>📦 Créer PC</span><span style="cursor:pointer" onclick="hideModal()">✕</span></div>
    <div class="noc-body space-y">
      <div id="pcError" class="text-destructive text-sm"></div>
      <input id="pcNum" class="form-input" placeholder="Numéro PC (ex: 221/1)" />
      <div class="flex-row flex-wrap">
        <input id="pcLat" class="form-input" style="flex:1;min-width:80px" placeholder="Latitude" />
        <input id="pcLng" class="form-input" style="flex:1;min-width:80px" placeholder="Longitude" />
        <button class="btn-secondary" onclick="startPickCoords(function(lat,lng){document.getElementById('pcLat').value=lat.toFixed(6);document.getElementById('pcLng').value=lng.toFixed(6);showPCForm();})">📍</button>
      </div>
      <p class="text-xs text-muted">Le PC contient automatiquement 7 paires</p>
      <div class="flex-row">
        <button class="btn-secondary" onclick="showChooseType()">Retour</button>
        <button class="btn-primary" onclick="submitPC()">Créer PC</button>
      </div>
    </div>
  `);
}

function submitPC() {
  const num = document.getElementById('pcNum').value.trim();
  const lat = parseFloat(document.getElementById('pcLat').value);
  const lng = parseFloat(document.getElementById('pcLng').value);
  if (!num || isNaN(lat) || isNaN(lng)) { document.getElementById('pcError').textContent = 'Veuillez remplir tous les champs'; return; }
  
  const pc = { id: uuid(), number: num, lat, lng, paires: createPorts(7, 1) };
  addPC(pc);
  hideModal();
  refreshMarkers();
}

// ===== Delete functions =====
function askDeletePassword(type, id, name) {
  const html = `
    <div class="noc-header"><span>🗑️ Supprimer ${name}</span><span style="cursor:pointer" onclick="hideDeleteModal()">✕</span></div>
    <div class="noc-body space-y">
      <p class="text-destructive text-sm">Êtes-vous sûr de vouloir supprimer <strong>${name}</strong> ? Cette action est irréversible.</p>
      <input id="delPw" type="password" class="form-input" placeholder="Mot de passe administrateur" />
      <div id="delError" class="text-destructive text-sm"></div>
      <div class="flex-row">
        <button class="btn-secondary" onclick="hideDeleteModal()">Annuler</button>
        <button class="btn-delete" onclick="confirmDelete('${type}','${id}')">Supprimer</button>
      </div>
    </div>
  `;
  document.getElementById('portChoiceContent').innerHTML = html;
  document.getElementById('portChoiceModal').classList.remove('hidden');
  setTimeout(() => { const el = document.getElementById('delPw'); if (el) el.focus(); }, 100);
}

function hideDeleteModal() {
  document.getElementById('portChoiceModal').classList.add('hidden');
}

function confirmDelete(type, id) {
  if (document.getElementById('delPw').value !== '1212') {
    document.getElementById('delError').textContent = 'Mot de passe incorrect';
    return;
  }
  if (type === 'msan') deleteMSAN(id);
  else if (type === 'sr') deleteSR(id);
  else if (type === 'pc') deletePC(id);
  hideDeleteModal();
  closeDetail();
  refreshMarkers();
}

function deleteFermeFromMSAN(msanId, fermeIdx) {
  const html = `
    <div class="noc-header"><span>🗑️ Supprimer Ferme</span><span style="cursor:pointer" onclick="hideDeleteModal()">✕</span></div>
    <div class="noc-body space-y">
      <p class="text-destructive text-sm">Supprimer cette ferme ?</p>
      <input id="delFermePw" type="password" class="form-input" placeholder="Mot de passe administrateur" />
      <div id="delFermeError" class="text-destructive text-sm"></div>
      <div class="flex-row">
        <button class="btn-secondary" onclick="hideDeleteModal()">Annuler</button>
        <button class="btn-delete" onclick="confirmDeleteFerme('${msanId}',${fermeIdx})">Supprimer</button>
      </div>
    </div>
  `;
  document.getElementById('portChoiceContent').innerHTML = html;
  document.getElementById('portChoiceModal').classList.remove('hidden');
}

function confirmDeleteFerme(msanId, fermeIdx) {
  if (document.getElementById('delFermePw').value !== '1212') {
    document.getElementById('delFermeError').textContent = 'Mot de passe incorrect';
    return;
  }
  const dev = getMSANs().find(x => x.id === msanId);
  if (dev) {
    dev.fermes.splice(fermeIdx, 1);
    updateMSAN(dev);
    currentDetail.device = dev;
  }
  hideDeleteModal();
  showFermes();
}

// ===== Detail View =====
let currentDetail = null;
let naData = {};
let naStep = 'idle';

function openDetail(type, id) {
  map.closePopup();
  let device;
  if (type === 'msan') device = getMSANs().find(m => m.id === id);
  else if (type === 'sr') device = getSRs().find(s => s.id === id);
  else device = getPCs().find(p => p.id === id);
  if (!device) return;
  
  currentDetail = { type, device };
  naData = {};
  naStep = 'idle';
  showDetailOverview();
}

function showDetailOverview() {
  const { type, device } = currentDetail;
  let title = '', bodyHTML = '';

  if (type === 'msan') {
    title = `📡 MSAN: ${device.name} (${device.type === 'indoor' ? 'Indoor' : 'Outdoor'})`;
    bodyHTML = `
      <div class="grid-2">
        <div class="device-card" onclick="showCartes()"><span class="text-primary font-bold">🃏 Cartes</span><p class="text-muted text-sm">${device.cartes.length} cartes × 64 ports</p></div>
        <div class="device-card" onclick="showFermes()"><span class="text-primary font-bold">🔧 Transport (Fermes)</span><p class="text-muted text-sm">${device.fermes.length} fermes</p></div>
      </div>
      <div class="mt-3"><button class="btn-delete w-full" onclick="askDeletePassword('msan','${device.id}','MSAN ${device.name}')">🗑️ Supprimer ce MSAN</button></div>
    `;
  } else if (type === 'sr') {
    title = `🔌 SR: ${device.name}`;
    const fermesCount = device.transportFermes ? device.transportFermes.length : 0;
    bodyHTML = `
      <div class="grid-2">
        <div class="device-card" onclick="showSRTransport()"><span class="text-accent font-bold">🔄 Transport (Fermes)</span><p class="text-muted text-sm">${fermesCount} fermes</p></div>
        <div class="device-card" onclick="showSRDistribution()"><span class="text-accent font-bold">📤 Distribution</span><p class="text-muted text-sm">${device.distributionTites.length} tites</p></div>
      </div>
      <div class="mt-3"><button class="btn-delete w-full" onclick="askDeletePassword('sr','${device.id}','SR ${device.name}')">🗑️ Supprimer ce SR</button></div>
    `;
  } else {
    title = `📦 PC: ${device.number}`;
    bodyHTML = `<h3 class="text-success font-bold mb-3">PC ${device.number} - 7 Paires</h3>` + renderPortGrid(device.paires, 7, 'handlePCPortClick');
    bodyHTML += `<div class="mt-3"><button class="btn-delete w-full" onclick="askDeletePassword('pc','${device.id}','PC ${device.number}')">🗑️ Supprimer ce PC</button></div>`;
  }

  showDetailPanel(title, bodyHTML);
}

function showDetailPanel(title, bodyHTML) {
  let existing = document.getElementById('detailOverlay');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = 'detailOverlay';
  overlay.innerHTML = `
    <div id="detailHeader"><span>${title}</span><button onclick="closeDetail()" style="background:none;border:none;color:var(--muted-fg);cursor:pointer;font-size:1.1rem">← Retour</button></div>
    <div id="detailBody">${bodyHTML}</div>
  `;
  document.body.appendChild(overlay);
}

function closeDetail() {
  const el = document.getElementById('detailOverlay');
  if (el) el.remove();
  currentDetail = null;
  naStep = 'idle';
  naData = {};
  refreshMarkers();
}

function renderPortGrid(ports, cols = 8, onClickFn) {
  return `<div class="port-grid" style="grid-template-columns:repeat(${cols},1fr)">${ports.map((p, i) => {
    const cls = p.status === 'ok' ? 'port-ok' : p.status === 'bad' ? 'port-bad' : 'port-empty';
    const click = onClickFn ? ` onclick="${onClickFn}(${i})"` : '';
    return `<div class="port-cell ${cls}" title="Port ${p.number} - ${p.status}"${click}>${p.number}</div>`;
  }).join('')}</div>`;
}

// ===== PC Port Click (modify status) =====
function handlePCPortClick(idx) {
  const pc = getPCs().find(p => p.id === currentDetail.device.id);
  if (!pc) return;
  showPortChoice(function(status) {
    pc.paires[idx].status = status;
    updatePC(pc);
    currentDetail.device = pc;
    showDetailOverview();
  });
}

// ===== MSAN Detail =====
function showCartes() {
  const m = currentDetail.device;
  currentDetail.device = getMSANs().find(x => x.id === m.id) || m;
  const dev = currentDetail.device;
  let html = `<button class="text-primary text-sm mb-3" style="background:none;border:none;cursor:pointer;color:var(--primary)" onclick="showDetailOverview()">← Retour</button>`;
  html += `<h3 class="text-primary font-bold mb-3">Cartes (${dev.cartes.length})</h3><div class="grid-4">`;
  dev.cartes.forEach((c, i) => {
    const ok = c.ports.filter(p => p.status === 'ok').length;
    const bad = c.ports.filter(p => p.status === 'bad').length;
    html += `<div class="device-card" onclick="showCarteDetail(${i})"><span class="text-primary font-bold">Carte ${c.number}</span><div class="flex-row mt-2 text-xs"><span class="text-success">${ok} ✓</span><span class="text-destructive">${bad} ✗</span><span class="text-muted">${64 - ok - bad} ○</span></div></div>`;
  });
  html += '</div>';
  showDetailPanel(`📡 MSAN: ${dev.name}`, html);
}

function showCarteDetail(idx) {
  const dev = getMSANs().find(x => x.id === currentDetail.device.id) || currentDetail.device;
  currentDetail.device = dev;
  currentDetail.selectedCarteIdx = idx;
  const carte = dev.cartes[idx];
  let html = `<button class="text-primary text-sm mb-3" style="background:none;border:none;cursor:pointer;color:var(--primary)" onclick="showCartes()">← Retour aux cartes</button>`;
  html += `<h3 class="text-primary font-bold mb-2">Carte ${carte.number} - 64 Ports</h3>`;
  html += `<p class="text-xs text-muted mb-3">Cliquez sur un port pour définir son état et créer un nouvel abonné</p>`;
  html += renderPortGrid(carte.ports, 8, 'handlePortClick');
  html += '<div id="naFlowArea"></div>';
  showDetailPanel(`📡 MSAN: ${dev.name}`, html);
}

function handlePortClick(portIdx) {
  const dev = getMSANs().find(x => x.id === currentDetail.device.id);
  if (!dev) return;
  const carte = dev.cartes[currentDetail.selectedCarteIdx];
  const port = carte.ports[portIdx];

  showPortChoice(function(status) {
    dev.cartes[currentDetail.selectedCarteIdx].ports[portIdx].status = status;
    updateMSAN(dev);
    currentDetail.device = dev;

    if (status === 'ok') {
      naData = { msanId: dev.id, carteIdx: currentDetail.selectedCarteIdx, carteNum: dev.cartes[currentDetail.selectedCarteIdx].number, portIdx: portIdx, portNum: carte.ports[portIdx].number };
      naStep = 'msan-ferme';
      showCarteDetail(currentDetail.selectedCarteIdx);
      setTimeout(() => showNAFerme(), 50);
    } else {
      showCarteDetail(currentDetail.selectedCarteIdx);
    }
  });
}

// ===== NA Flow =====
function showNAFerme() {
  const dev = getMSANs().find(x => x.id === naData.msanId);
  let html = `<div style="margin-top:16px;background:var(--card);border:1px solid var(--border);border-radius:var(--radius)">`;
  html += `<div class="noc-header">Choisir Ferme - Nouvel abonné</div><div class="noc-body"><div class="grid-4">`;
  dev.fermes.forEach((f, i) => {
    html += `<div class="device-card text-center" onclick="selectNAFerme(${i},${f.number})"><span class="text-primary font-bold">F${f.number}</span><p class="text-xs text-muted">${f.tites.length} tites</p></div>`;
  });
  html += '</div></div></div>';
  document.getElementById('naFlowArea').innerHTML = html;
}

function selectNAFerme(idx, num) {
  naData.fermeIdx = idx;
  naData.fermeNum = num;
  naStep = 'msan-tite';
  showNATite();
}

function showNATite() {
  const dev = getMSANs().find(x => x.id === naData.msanId);
  const ferme = dev.fermes[naData.fermeIdx];
  let html = `<div style="margin-top:16px;background:var(--card);border:1px solid var(--border);border-radius:var(--radius)">`;
  html += `<div class="noc-header">Choisir Tite dans Ferme ${ferme.number}</div><div class="noc-body"><div class="grid-4">`;
  ferme.tites.forEach((t, i) => {
    html += `<div class="device-card text-center" onclick="selectNATite(${i},${t.number})"><span class="text-primary font-bold">T${t.number}</span><p class="text-xs text-muted">4 dispos</p></div>`;
  });
  html += '</div></div></div>';
  document.getElementById('naFlowArea').innerHTML = html;
}

function selectNATite(idx, num) {
  naData.titeIdx = idx;
  naData.titeNum = num;
  naStep = 'msan-transport-port';
  showNATransportPort();
}

function showNATransportPort() {
  const dev = getMSANs().find(x => x.id === naData.msanId);
  const tite = dev.fermes[naData.fermeIdx].tites[naData.titeIdx];
  let html = `<div style="margin-top:16px;background:var(--card);border:1px solid var(--border);border-radius:var(--radius)">`;
  html += `<div class="noc-header">Choisir Port dans Tite ${tite.number} (Transport)</div><div class="noc-body space-y">`;
  tite.dispos.forEach((d, di) => {
    html += `<p class="text-xs text-muted mb-2">Dispo ${d.number} (28 paires)</p>`;
    html += `<div class="port-grid" style="grid-template-columns:repeat(7,1fr)">`;
    d.paires.forEach((p, pi) => {
      const cls = p.status === 'ok' ? 'port-ok' : p.status === 'bad' ? 'port-bad' : 'port-empty';
      html += `<div class="port-cell ${cls}" onclick="selectNATransportPaire(${di},${pi},${d.number},${p.number})">${p.number}</div>`;
    });
    html += '</div>';
  });
  html += '</div></div>';
  document.getElementById('naFlowArea').innerHTML = html;
}

function selectNATransportPaire(dispoIdx, paireIdx, dispoNum, paireNum) {
  const dev = getMSANs().find(x => x.id === naData.msanId);
  const paire = dev.fermes[naData.fermeIdx].tites[naData.titeIdx].dispos[dispoIdx].paires[paireIdx];
  if (paire.status !== 'empty') return;

  showPortChoice(function(status) {
    if (status === 'bad') {
      // Mark as bad and stay
      dev.fermes[naData.fermeIdx].tites[naData.titeIdx].dispos[dispoIdx].paires[paireIdx].status = 'bad';
      updateMSAN(dev);
      currentDetail.device = dev;
      showCarteDetail(currentDetail.selectedCarteIdx);
      setTimeout(() => { showNATransportPort(); }, 50);
      return;
    }
    if (status === 'empty') return;

    // Mark as ok
    dev.fermes[naData.fermeIdx].tites[naData.titeIdx].dispos[dispoIdx].paires[paireIdx].status = 'ok';
    naData.transportDispoIdx = dispoIdx;
    naData.transportPaireIdx = paireIdx;
    updateMSAN(dev);
    currentDetail.device = dev;

    naData.dispoNum = dispoNum;
    naData.paireNum = paireNum;
    naStep = 'sr-select';
    showNASRSelect();
  });
}

function showNASRSelect() {
  const srs = getSRs();
  let html = `<div style="margin-top:16px;background:var(--card);border:1px solid var(--border);border-radius:var(--radius)">`;
  html += `<div class="noc-header">Choisir SR à relier</div><div class="noc-body space-y">`;
  srs.forEach(s => {
    const fermesList = (s.transportFermes || []).map(f => 'F' + f.number).join(', ');
    html += `<div class="device-card" onclick="selectNASR('${s.id}','${s.name}')"><span class="text-accent font-bold">🔌 ${s.name}</span><p class="text-xs text-muted">Fermes Transport: ${fermesList}</p></div>`;
  });
  if (!srs.length) html += '<p class="text-muted text-sm">Aucun SR - Créez-en un d\'abord</p>';
  html += '</div></div>';
  document.getElementById('naFlowArea').innerHTML = html;
}

function selectNASR(id, name) {
  const sr = getSRs().find(s => s.id === id);
  naData.srId = id;
  naData.srName = name;

  // Find the matching ferme/tite in SR transport that matches MSAN's ferme/tite
  let foundFermeIdx = -1, foundTiteIdx = -1;
  (sr.transportFermes || []).forEach((f, fi) => {
    f.tites.forEach((t, ti) => {
      if (t.number === naData.titeNum && foundFermeIdx === -1) {
        foundFermeIdx = fi;
        foundTiteIdx = ti;
      }
    });
  });

  if (foundFermeIdx === -1) {
    alert(`SR ${name} ne contient pas de Transport Tite ${naData.titeNum}`);
    return;
  }

  naData.srTransportFermeIdx = foundFermeIdx;
  naData.srTransportTiteIdx = foundTiteIdx;
  const dispoIdx = naData.transportDispoIdx;
  const paireIdx = naData.transportPaireIdx;
  naData.srTransportDispoIdx = dispoIdx;
  naData.srTransportPaireIdx = paireIdx;

  // Mark SR transport port as ok
  sr.transportFermes[foundFermeIdx].tites[foundTiteIdx].dispos[dispoIdx].paires[paireIdx].status = 'ok';
  updateSR(sr);

  // Skip to distribution tite selection
  naStep = 'sr-dist-tite';
  showNADistTite();
}

// ===== SR Transport Port selection =====
function showNASRTransportPort() {
  const sr = getSRs().find(s => s.id === naData.srId);
  const ferme = sr.transportFermes[naData.srTransportFermeIdx];
  const tite = ferme.tites[naData.srTransportTiteIdx];
  let html = `<div style="margin-top:16px;background:var(--card);border:1px solid var(--border);border-radius:var(--radius)">`;
  html += `<div class="noc-header">Choisir Port Transport SR (Ferme ${ferme.number} - Tite ${tite.number})</div><div class="noc-body space-y">`;
  tite.dispos.forEach((d, di) => {
    html += `<p class="text-xs text-muted mb-2">Dispo ${d.number} (28 paires)</p>`;
    html += `<div class="port-grid" style="grid-template-columns:repeat(7,1fr)">`;
    d.paires.forEach((p, pi) => {
      const cls = p.status === 'ok' ? 'port-ok' : p.status === 'bad' ? 'port-bad' : 'port-empty';
      html += `<div class="port-cell ${cls}" onclick="selectSRTransportPaire(${di},${pi},${d.number},${p.number})">${p.number}</div>`;
    });
    html += '</div>';
  });
  html += '</div></div>';
  document.getElementById('naFlowArea').innerHTML = html;
}

function selectSRTransportPaire(dispoIdx, paireIdx, dispoNum, paireNum) {
  const sr = getSRs().find(s => s.id === naData.srId);
  const paire = sr.transportFermes[naData.srTransportFermeIdx].tites[naData.srTransportTiteIdx].dispos[dispoIdx].paires[paireIdx];
  if (paire.status !== 'empty') return;

  showPortChoice(function(status) {
    if (status === 'bad') {
      sr.transportFermes[naData.srTransportFermeIdx].tites[naData.srTransportTiteIdx].dispos[dispoIdx].paires[paireIdx].status = 'bad';
      updateSR(sr);
      showNASRTransportPort();
      return;
    }
    if (status === 'empty') return;

    sr.transportFermes[naData.srTransportFermeIdx].tites[naData.srTransportTiteIdx].dispos[dispoIdx].paires[paireIdx].status = 'ok';
    naData.srTransportDispoIdx = dispoIdx;
    naData.srTransportPaireIdx = paireIdx;
    updateSR(sr);

    naStep = 'sr-dist-tite';
    showNADistTite();
  });
}

function showNADistTite() {
  const sr = getSRs().find(s => s.id === naData.srId);
  let html = `<div style="margin-top:16px;background:var(--card);border:1px solid var(--border);border-radius:var(--radius)">`;
  html += `<div class="noc-header">Choisir Tite Distribution dans SR ${sr.name}</div><div class="noc-body"><div class="grid-4">`;
  sr.distributionTites.forEach((t, i) => {
    html += `<div class="device-card text-center" onclick="selectNADistTite(${i},${t.number})"><span class="text-accent font-bold">DT${t.number}</span></div>`;
  });
  html += '</div></div></div>';
  document.getElementById('naFlowArea').innerHTML = html;
}

function selectNADistTite(idx, num) {
  naData.distTiteIdx = idx;
  naData.distTiteNum = num;
  naStep = 'sr-dist-layout';
  showNADistLayout();
}

function showNADistLayout() {
  const sr = getSRs().find(s => s.id === naData.srId);
  const dt = sr.distributionTites[naData.distTiteIdx];
  let html = `<div style="margin-top:16px;background:var(--card);border:1px solid var(--border);border-radius:var(--radius)">`;
  html += `<div class="noc-header">Distribution Tite ${dt.number} - Choisir Paire</div><div class="noc-body space-y">`;
  dt.dispos.forEach((d, di) => {
    html += `<div style="border:1px solid var(--border);border-radius:var(--radius);padding:10px" class="space-y-sm">`;
    html += `<p class="text-sm font-bold text-accent mb-2">Dispo ${d.number}</p>`;
    html += `<div class="grid-2">`;
    html += `<div><p class="text-xs text-muted mb-2">14 premières</p><div class="space-y-sm">`;
    html += `<div><p class="text-xs text-muted">7 premières</p><div class="port-grid" style="grid-template-columns:repeat(7,1fr)">`;
    d.paires.slice(0, 7).forEach((p, pi) => {
      const cls = p.status === 'ok' ? 'port-ok' : p.status === 'bad' ? 'port-bad' : 'port-empty';
      html += `<div class="port-cell ${cls}" onclick="selectDistPaire(${di},${pi},1,1,${d.number},${dt.number})">${p.number}</div>`;
    });
    html += `</div></div><div><p class="text-xs text-muted">7 suivantes</p><div class="port-grid" style="grid-template-columns:repeat(7,1fr)">`;
    d.paires.slice(7, 14).forEach((p, pi) => {
      const cls = p.status === 'ok' ? 'port-ok' : p.status === 'bad' ? 'port-bad' : 'port-empty';
      html += `<div class="port-cell ${cls}" onclick="selectDistPaire(${di},${pi + 7},1,2,${d.number},${dt.number})">${p.number}</div>`;
    });
    html += `</div></div></div></div>`;
    html += `<div><p class="text-xs text-muted mb-2">14 suivantes</p><div class="space-y-sm">`;
    html += `<div><p class="text-xs text-muted">7 premières</p><div class="port-grid" style="grid-template-columns:repeat(7,1fr)">`;
    d.paires.slice(14, 21).forEach((p, pi) => {
      const cls = p.status === 'ok' ? 'port-ok' : p.status === 'bad' ? 'port-bad' : 'port-empty';
      html += `<div class="port-cell ${cls}" onclick="selectDistPaire(${di},${pi + 14},2,1,${d.number},${dt.number})">${p.number}</div>`;
    });
    html += `</div></div><div><p class="text-xs text-muted">7 suivantes</p><div class="port-grid" style="grid-template-columns:repeat(7,1fr)">`;
    d.paires.slice(21, 28).forEach((p, pi) => {
      const cls = p.status === 'ok' ? 'port-ok' : p.status === 'bad' ? 'port-bad' : 'port-empty';
      html += `<div class="port-cell ${cls}" onclick="selectDistPaire(${di},${pi + 21},2,2,${d.number},${dt.number})">${p.number}</div>`;
    });
    html += `</div></div></div></div>`;
    html += `</div></div>`;
  });
  html += '</div></div>';
  document.getElementById('naFlowArea').innerHTML = html;
}

function selectDistPaire(dispoIdx, paireIdx, half, seven, dispoNum, titeNum) {
  const sr = getSRs().find(s => s.id === naData.srId);
  const paire = sr.distributionTites[naData.distTiteIdx].dispos[dispoIdx].paires[paireIdx];
  if (paire.status !== 'empty') return;
  naData.distDispoNum = dispoNum;
  naData.distHalf = half;
  naData.distSeven = seven;
  naData.distPaire = paire.number;
  naData.distPaireIdx = paireIdx;
  naData.distDispoIdx = dispoIdx;
  naStep = 'pc-select';
  showNAPCSelect();
}

function showNAPCSelect() {
  const pcs = getPCs();
  const pcNum = `${naData.distTiteNum}${naData.distDispoNum}/${naData.distHalf}`;
  const matching = pcs.filter(p => p.number === pcNum);
  let html = `<div style="margin-top:16px;background:var(--card);border:1px solid var(--border);border-radius:var(--radius)">`;
  html += `<div class="noc-header">Choisir PC ${pcNum}</div><div class="noc-body space-y">`;
  if (matching.length > 0) {
    matching.forEach(p => {
      html += `<div class="device-card" onclick="selectNAPC('${p.id}','${p.number}')"><span class="text-success font-bold">📦 PC ${p.number}</span></div>`;
    });
  } else {
    html += `<p class="text-muted text-sm">Aucun PC avec le numéro ${pcNum}</p><p class="text-xs text-muted">Choisir un PC disponible :</p>`;
    pcs.forEach(p => {
      html += `<div class="device-card mt-2" onclick="selectNAPC('${p.id}','${p.number}')"><span class="text-success font-bold">📦 PC ${p.number}</span></div>`;
    });
  }
  html += '</div></div>';
  document.getElementById('naFlowArea').innerHTML = html;
}

function selectNAPC(id, number) {
  naData.pcId = id;
  naData.pcNumber = number;
  naStep = 'pc-port';
  showNAPCPort();
}

function showNAPCPort() {
  const pc = getPCs().find(p => p.id === naData.pcId);
  let html = `<div style="margin-top:16px;background:var(--card);border:1px solid var(--border);border-radius:var(--radius)">`;
  html += `<div class="noc-header">Choisir Paire dans PC ${pc.number}</div><div class="noc-body">`;
  html += `<div class="port-grid" style="grid-template-columns:repeat(7,1fr);gap:6px">`;
  pc.paires.forEach((p, i) => {
    const cls = p.status === 'ok' ? 'port-ok' : p.status === 'bad' ? 'port-bad' : 'port-empty';
    html += `<div class="port-cell ${cls}" style="height:48px" onclick="finalizeNA(${i})">${p.number}</div>`;
  });
  html += '</div></div></div>';
  document.getElementById('naFlowArea').innerHTML = html;
}

function finalizeNA(pcPaireIdx) {
  const pc = getPCs().find(p => p.id === naData.pcId);
  if (pc.paires[pcPaireIdx].status !== 'empty') return;
  const dev = getMSANs().find(m => m.id === naData.msanId);
  const typeCode = dev.type === 'indoor' ? 'IN' : 'OUT';
  const constitution = `MH${typeCode}-TA-${dev.name}:1-0-${naData.carteNum}-${naData.portNum}, TR:${naData.fermeNum}/${naData.titeNum}-${naData.dispoNum} p${naData.paireNum}, TR-${naData.srName}:${naData.fermeNum}/${naData.titeNum}-${naData.dispoNum} p${naData.paireNum}, D:${naData.distTiteNum}${naData.distDispoNum}/${naData.distHalf} p${naData.distPaire}, PC ${naData.pcNumber} p${pc.paires[pcPaireIdx].number}`;

  // Update MSAN carte port
  dev.cartes[naData.carteIdx].ports[naData.portIdx].status = 'ok';
  // Update MSAN transport port
  dev.fermes[naData.fermeIdx].tites[naData.titeIdx].dispos[naData.transportDispoIdx].paires[naData.transportPaireIdx].status = 'ok';
  updateMSAN(dev);

  // Update SR transport port
  const sr = getSRs().find(s => s.id === naData.srId);
  if (sr) {
    sr.transportFermes[naData.srTransportFermeIdx].tites[naData.srTransportTiteIdx].dispos[naData.srTransportDispoIdx].paires[naData.srTransportPaireIdx].status = 'ok';
    sr.distributionTites[naData.distTiteIdx].dispos[naData.distDispoIdx].paires[naData.distPaireIdx].status = 'ok';
    updateSR(sr);
  }

  // Update PC port
  pc.paires[pcPaireIdx].status = 'ok';
  updatePC(pc);

  addAbonne({
    id: uuid(), msanId: naData.msanId, carteNum: naData.carteNum, portNum: naData.portNum,
    fermeNum: naData.fermeNum, titeNum: naData.titeNum, dispoNum: naData.dispoNum, paireNum: naData.paireNum,
    srId: naData.srId, distTiteNum: naData.distTiteNum, distDispoNum: naData.distDispoNum,
    distHalf: naData.distHalf, distSeven: naData.distSeven, distPaire: naData.distPaire,
    pcId: pc.id, pcPaire: pc.paires[pcPaireIdx].number, constitution
  });

  let html = `<div style="margin-top:16px;background:var(--card);border:1px solid var(--border);border-radius:var(--radius)">`;
  html += `<div class="noc-header">✅ Abonné créé avec succès</div><div class="noc-body">`;
  html += `<p class="text-success font-bold text-sm break-all" style="font-family:monospace">${constitution}</p>`;
  html += `<button class="btn-primary mt-3" onclick="closeDetail()">Fermer</button>`;
  html += '</div></div>';
  document.getElementById('naFlowArea').innerHTML = html;
  refreshMarkers();
}

// ===== MSAN Fermes =====
function showFermes() {
  const dev = getMSANs().find(x => x.id === currentDetail.device.id) || currentDetail.device;
  currentDetail.device = dev;
  let html = `<button class="text-primary text-sm mb-3" style="background:none;border:none;cursor:pointer;color:var(--primary)" onclick="showDetailOverview()">← Retour</button>`;
  html += `<h3 class="text-primary font-bold mb-3">Fermes (${dev.fermes.length})</h3><div class="grid-4">`;
  dev.fermes.forEach((f, i) => {
    html += `<div class="device-card" onclick="showFermeDetail(${i})"><span class="text-primary font-bold">Ferme ${f.number}</span><p class="text-xs text-muted">${f.tites.length} tites</p></div>`;
  });
  html += '</div>';
  showDetailPanel(`📡 MSAN: ${dev.name}`, html);
}

function showFermeDetail(fi) {
  const dev = getMSANs().find(x => x.id === currentDetail.device.id) || currentDetail.device;
  currentDetail.device = dev;
  const ferme = dev.fermes[fi];
  let html = `<button class="text-primary text-sm mb-3" style="background:none;border:none;cursor:pointer;color:var(--primary)" onclick="showFermes()">← Retour aux fermes</button>`;
  html += `<h3 class="text-primary font-bold mb-3">Ferme ${ferme.number}</h3>`;
  ferme.tites.forEach(t => {
    html += `<div style="margin-bottom:16px;background:var(--card);border:1px solid var(--border);border-radius:var(--radius)">`;
    html += `<div class="noc-header">Tite ${t.number}</div><div class="noc-body space-y">`;
    t.dispos.forEach(d => {
      html += `<p class="text-xs text-muted mb-2">Dispo ${d.number} (28 paires)</p>`;
      html += renderPortGrid(d.paires, 7);
    });
    html += '</div></div>';
  });
  html += `<button class="btn-delete w-full mt-3" onclick="deleteFermeFromMSAN('${dev.id}',${fi})">🗑️ Supprimer cette Ferme</button>`;
  showDetailPanel(`📡 MSAN: ${dev.name}`, html);
}

// ===== SR Detail =====
function showSRTransport() {
  const dev = getSRs().find(x => x.id === currentDetail.device.id) || currentDetail.device;
  currentDetail.device = dev;
  let html = `<button class="text-accent text-sm mb-3" style="background:none;border:none;cursor:pointer;color:var(--accent)" onclick="showDetailOverview()">← Retour</button>`;
  html += `<h3 class="text-accent font-bold mb-3">Transport (Fermes)</h3>`;
  (dev.transportFermes || []).forEach(f => {
    html += `<div style="margin-bottom:16px;background:var(--muted);border-radius:var(--radius);padding:10px;">`;
    html += `<h4 class="text-accent font-bold mb-2">Ferme ${f.number}</h4>`;
    f.tites.forEach(t => {
      html += `<div style="margin-bottom:12px;background:var(--card);border:1px solid var(--border);border-radius:var(--radius)">`;
      html += `<div class="noc-header">Tite ${t.number}</div><div class="noc-body space-y">`;
      t.dispos.forEach(d => {
        html += `<p class="text-xs text-muted mb-2">Dispo ${d.number}</p>`;
        html += renderPortGrid(d.paires, 7);
      });
      html += '</div></div>';
    });
    html += '</div>';
  });
  showDetailPanel(`🔌 SR: ${dev.name}`, html);
}

function showSRDistribution() {
  const dev = getSRs().find(x => x.id === currentDetail.device.id) || currentDetail.device;
  currentDetail.device = dev;
  let html = `<button class="text-accent text-sm mb-3" style="background:none;border:none;cursor:pointer;color:var(--accent)" onclick="showDetailOverview()">← Retour</button>`;
  html += `<h3 class="text-accent font-bold mb-3">Distribution Tites</h3>`;
  dev.distributionTites.forEach(dt => {
    html += `<div style="margin-bottom:16px;background:var(--card);border:1px solid var(--border);border-radius:var(--radius)">`;
    html += `<div class="noc-header">Tite ${dt.number}</div><div class="noc-body space-y">`;
    dt.dispos.forEach(d => {
      html += `<div style="border:1px solid var(--border);border-radius:var(--radius);padding:10px" class="space-y-sm">`;
      html += `<p class="text-sm font-bold text-accent mb-2">Dispo ${d.number}</p><div class="grid-2">`;
      html += `<div><p class="text-xs text-muted mb-2">14 premières</p><div class="space-y-sm"><div><p class="text-xs text-muted">7 premières</p>${renderPortGrid(d.paires.slice(0, 7), 7)}</div><div><p class="text-xs text-muted">7 suivantes</p>${renderPortGrid(d.paires.slice(7, 14), 7)}</div></div></div>`;
      html += `<div><p class="text-xs text-muted mb-2">14 suivantes</p><div class="space-y-sm"><div><p class="text-xs text-muted">7 premières</p>${renderPortGrid(d.paires.slice(14, 21), 7)}</div><div><p class="text-xs text-muted">7 suivantes</p>${renderPortGrid(d.paires.slice(21, 28), 7)}</div></div></div>`;
      html += '</div></div>';
    });
    html += '</div></div>';
  });
  showDetailPanel(`🔌 SR: ${dev.name}`, html);
}

// ===== Search =====
function handleSearch() {
  const query = document.getElementById('searchInput').value.trim().toLowerCase();
  if (!query) return;
  const abonnes = getAbonnes();
  const msans = getMSANs();
  const results = abonnes.filter(a => {
    const m = msans.find(x => x.id === a.msanId);
    if (!m) return false;
    return m.name.toLowerCase().includes(query) || a.constitution.toLowerCase().includes(query);
  });

  let html = `<div class="noc-header"><span>🔍 Résultats (${results.length})</span><span style="cursor:pointer" onclick="document.getElementById('searchModal').classList.add('hidden')">✕</span></div><div class="noc-body space-y">`;
  if (!results.length) {
    html += '<p class="text-muted text-sm">Aucun résultat trouvé</p>';
  } else {
    results.forEach(a => {
      html += `<div class="device-card"><p class="text-primary text-sm break-all" style="font-family:monospace">${a.constitution}</p></div>`;
    });
  }
  html += '</div>';
  document.getElementById('searchContent').innerHTML = html;
  document.getElementById('searchModal').classList.remove('hidden');
}

// ===== Init =====
document.addEventListener('DOMContentLoaded', () => {
  initMap();
  document.getElementById('createBtn').addEventListener('click', openCreation);
  document.getElementById('searchBtn').addEventListener('click', handleSearch);
  document.getElementById('searchInput').addEventListener('keydown', e => { if (e.key === 'Enter') handleSearch(); });
});
