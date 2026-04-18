/* ──────────────────────────────────────────
   MAP INITIALIZATION
────────────────────────────────────────── */
const map = L.map('umarmaps', {
  center: [-7.5, 110.0],
  zoom: 7,
  zoomControl: true
});

// Basemap tiles
const basemaps = {
  osm: L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors', maxZoom: 19
  }),
  topo: L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenTopoMap', maxZoom: 17
  }),
  satellite: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    attribution: 'Tiles © Esri', maxZoom: 19
  }),
  dark: L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution: '© CARTO', maxZoom: 19
  })
};

let currentBasemap = basemaps.osm.addTo(map);

// Demo overlay layers (placeholder circles for gambut kawasan)
const overlays = {
  gambut: L.layerGroup([
    L.circle([-2.5, 113.0], { radius: 120000, color: '#4caf62', fillColor: '#4caf62', fillOpacity: 0.25, weight: 1.5 }).bindPopup('<b>Kawasan Gambut Kalimantan Tengah</b><br>Luas: ± 4.2 juta ha'),
    L.circle([-1.0, 101.5], { radius: 90000, color: '#ffb300', fillColor: '#ffb300', fillOpacity: 0.25, weight: 1.5 }).bindPopup('<b>Kawasan Gambut Riau</b><br>Luas: ± 3.8 juta ha'),
  ]),
  admin: L.layerGroup([
    L.rectangle([[-8.8, 105.2], [-5.5, 115.7]], { color: '#78909c', weight: 1.5, fill: false, dashArray: '5,5' }).bindPopup('Pulau Jawa'),
  ]),
  sungai: L.layerGroup([
    L.polyline([[-2.0, 110.5], [-3.5, 113.0], [-4.0, 115.5]], { color: '#1565c0', weight: 2 }).bindPopup('Sungai Kapuas'),
  ]),
  jalan: L.layerGroup()
};

// Move zoom control to top-right
map.zoomControl.remove();
L.control.zoom({ position: 'topleft' }).addTo(map);

// Drawing layer
const drawLayer = L.layerGroup().addTo(map);
const measureLayer = L.layerGroup().addTo(map);

/* ──────────────────────────────────────────
   COORD BAR UPDATE
────────────────────────────────────────── */
map.on('mousemove', e => {
  document.getElementById('coordLat').textContent = e.latlng.lat.toFixed(5);
  document.getElementById('coordLng').textContent = e.latlng.lng.toFixed(5);
});
map.on('zoomend', () => {
  document.getElementById('coordZoom').textContent = map.getZoom();
});

/* ──────────────────────────────────────────
   IDENTIFY ON CLICK
────────────────────────────────────────── */
map.on('click', e => {
  document.getElementById('identifyResult').innerHTML =
    `<strong>Koordinat Klik</strong><br>
     Lat: ${e.latlng.lat.toFixed(6)}<br>
     Lng: ${e.latlng.lng.toFixed(6)}<br>
     Zoom: ${map.getZoom()}`;
});

/* ──────────────────────────────────────────
   ACCORDION
────────────────────────────────────────── */
function toggleAcc(header) {
  header.classList.toggle('open');
  const body = header.nextElementSibling;
  body.classList.toggle('open');
}

/* ──────────────────────────────────────────
   LAYER TOGGLE
────────────────────────────────────────── */
function toggleLayer(name, on) {
  if (overlays[name]) {

    if (on) {
      overlays[name].addTo(map);

      // 🔍 AUTO FIT ke layer
      if (name === "Kawasan Risiko Banjir") {
        const bounds = overlays[name].getBounds();

        if (bounds.isValid()) {
          map.fitBounds(bounds, {
            padding: [40, 40],
            maxZoom: 13
          });
        }
      }

    } else {
      map.removeLayer(overlays[name]);
    }
  }
}

/* ──────────────────────────────────────────
   GEOJSON DENGAN HIGHLIGHT & ZOOM
────────────────────────────────────────── */

let geojsonLayer = null;
let selectedLayer = null; // ← TRACKING POLYGON YANG DIPILIH

map.createPane('topPane');
map.getPane('topPane').style.zIndex = 650;

fetch('geojson/banjir.geojson')
  .then(res => res.json())
  .then(data => {
    console.log("✓ GeoJSON dimuat:", data);

    geojsonLayer = L.geoJSON(data, {
      style: function(feature) {
  let risiko = feature.properties.kls_risiko;

  if (!risiko) {
    return { color: "blue", fillColor: "blue", fillOpacity: 0.3, weight: 2 };
  }

  // 🔥 NORMALISASI
  risiko = risiko.toString().trim().toLowerCase();

  if (risiko === "tinggi") {
    return { color: "red", fillColor: "red", fillOpacity: 0.6, weight: 2 };
  }

  if (risiko === "sedang") {
    return { color: "yellow", fillColor: "yellow", fillOpacity: 0.5, weight: 2 };
  }

  if (risiko === "rendah") {
    return { color: "green", fillColor: "green", fillOpacity: 0.4, weight: 2 };
  }

  return { color: "blue", fillColor: "blue", fillOpacity: 0.3, weight: 2 };
},

      onEachFeature: function(feature, layer) {

        // Buat popup dengan semua properties
        let isi = "<div style='max-width: 200px;'>";
        for (let key in feature.properties) {
          isi += `<b>${key}</b>: ${feature.properties[key]}<br>`;
        }
        isi += "</div>";
        layer.bindPopup(isi);

        // Simpan style original
        layer.originalStyle = {
          color: layer.options.color,
          fillColor: layer.options.fillColor,
          fillOpacity: layer.options.fillOpacity,
          weight: layer.options.weight
        };

        // ════════════════════════════════════════════════════
        // EVENT CLICK: HIGHLIGHT + ZOOM
        // ════════════════════════════════════════════════════
        layer.on('click', function(e) {
          L.DomEvent.stopPropagation(e);

          // Reset polygon sebelumnya jika ada
          if (selectedLayer && selectedLayer !== layer) {
            geojsonLayer.resetStyle(selectedLayer);
          }

          // 🟨 HIGHLIGHT dengan warna kuning cerah
          /*e.target.setStyle({
            weight: 4,
            color: '#ffff00',
            fillColor: '#ffff00',
            fillOpacity: 0.85
          });*/

          selectedLayer = layer;

          // 🔍 AUTO-ZOOM ke polygon
          /*const bounds = e.target.getBounds();
          map.fitBounds(bounds, { 
            padding: [50, 50],
            maxZoom: 14,
            duration: 0.5  // Animasi smooth 0.5 detik
          });

          // Buka popup
          layer.openPopup();*/

          console.log("✓ Polygon diklik & di-zoom:", feature.properties);
        });

        // ════════════════════════════════════════════════════
        // HOVER EFFECT (hanya jika belum diklik)
        // ════════════════════════════════════════════════════
        layer.on({
          mouseover: function(e) {
            if (selectedLayer !== layer) {  // Jangan override jika sedang diklik
              e.target.setStyle({
                weight: 3,
                color: '#000000',
                opacity: 0.8
              });
            }
          },
          mouseout: function(e) {
            if (selectedLayer !== layer) {  // Jangan reset jika sedang diklik
              geojsonLayer.resetStyle(e.target);
            }
          }
        });
      }

    });

    geojsonLayer.addTo(map);
    overlays["Kawasan Risiko Banjir"] = geojsonLayer;

  })
  .catch(err => console.error("❌ Error loading GeoJSON:", err));


// ════════════════════════════════════════════════════
// FUNGSI RESET SELECTION
// ════════════════════════════════════════════════════
function resetPolygonSelection() {
  if (selectedLayer) {
    geojsonLayer.resetStyle(selectedLayer);
    selectedLayer = null;
    map.closePopup();
    console.log("✓ Selection di-reset");
  }
}

// Optional: Reset saat klik area kosong
// (Uncomment jika ingin fitur ini)

map.on('click', function(e) {
  if (!e.target.feature) {
    resetPolygonSelection();
  }
});

//Sungai//
let sungaiLayer = null;

fetch('geojson/sungai.geojson')
  .then(res => res.json())
  .then(data => {

    sungaiLayer = L.geoJSON(data, {

      // 🎨 STYLE SUNGAI (polyline)
      style: function(feature) {
        return {
          color: '#1565c0',
          weight: 3
        };
      },

      onEachFeature: function(feature, layer) {

        // popup (opsional)
        let isi = "";
        for (let key in feature.properties) {
          isi += `<b>${key}</b>: ${feature.properties[key]}<br>`;
        }

        if (isi) layer.bindPopup(isi);

        // highlight saat hover
        layer.on({
          mouseover: function(e) {
            e.target.setStyle({
              weight: 5,
              color: '#0d47a1'
            });
          },
          mouseout: function(e) {
            sungaiLayer.resetStyle(e.target);
          }
        });

      }

    });

    // ❌ JANGAN addTo(map) kalau pakai checkbox

    // ✅ masukkan ke overlay system
    overlays["sungai"] = sungaiLayer;

  })
  .catch(err => console.error("Error sungai:", err));



/* ──────────────────────────────────────────
   BASEMAP
────────────────────────────────────────── */
function setBasemap(key, el) {
  map.removeLayer(currentBasemap);
  currentBasemap = basemaps[key].addTo(map);
  currentBasemap.bringToBack();
  document.querySelectorAll('.basemap-option').forEach(o => o.classList.remove('selected'));
  if (el) el.classList.add('selected');
  document.getElementById('basemapMenu').classList.remove('open');
}

function toggleBasemapMenu() {
  document.getElementById('basemapMenu').classList.toggle('open');
}

document.addEventListener('click', e => {
  if (!e.target.closest('.basemap-dropdown')) {
    document.getElementById('basemapMenu').classList.remove('open');
  }
});

/* ──────────────────────────────────────────
   SEARCH
────────────────────────────────────────── */
async function searchLocation() {
  const q = document.getElementById('searchInput').value.trim();
  if (!q) return;
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=1`);
    const data = await res.json();
    if (data.length) {
      map.setView([parseFloat(data[0].lat), parseFloat(data[0].lon)], 12);
      L.marker([parseFloat(data[0].lat), parseFloat(data[0].lon)])
        .addTo(map)
        .bindPopup(data[0].display_name)
        .openPopup();
    } else {
      alert('Lokasi tidak ditemukan.');
    }
  } catch { alert('Gagal mencari lokasi.'); }
}

/* ──────────────────────────────────────────
   DRAW TOOLS (simple click)
────────────────────────────────────────── */
let drawMode = null;
let drawPoints = [];
let tempLine = null;

document.querySelectorAll('.tool-btn').forEach(b => {
  b.addEventListener('click', () => {
    document.querySelectorAll('.tool-btn').forEach(x => x.classList.remove('active'));
  });
});

function activateDraw(mode) {
  drawMode = mode;
  drawPoints = [];
  document.querySelector(`[onclick="activateDraw('${mode}')"]`).classList.add('active');
  map.getContainer().style.cursor = 'crosshair';

  map.once('click', e => {
    if (mode === 'point') {
      L.circleMarker(e.latlng, { radius: 6, color: '#ff6f00', fillColor: '#ff6f00', fillOpacity: 1 })
        .addTo(drawLayer).bindPopup('Titik ditambahkan').openPopup();
      map.getContainer().style.cursor = '';
    }
  });
}

function clearDrawings() {
  drawLayer.clearLayers();
  drawMode = null;
  map.getContainer().style.cursor = '';
}

/* ──────────────────────────────────────────
   MEASURE TOOLS
────────────────────────────────────────── */
function measureLength() {
  document.getElementById('measureResult').textContent = 'Klik dua titik untuk mengukur jarak.';
  let pts = [];
  map.getContainer().style.cursor = 'crosshair';
  const handler = e => {
    pts.push(e.latlng);
    L.circleMarker(e.latlng, { radius: 4, color: '#1565c0' }).addTo(measureLayer);
    if (pts.length === 2) {
      map.off('click', handler);
      const d = (pts[0].distanceTo(pts[1]) / 1000).toFixed(2);
      L.polyline(pts, { color: '#1565c0', dashArray: '6,4' }).addTo(measureLayer);
      document.getElementById('measureResult').textContent = `Jarak: ${d} km`;
      map.getContainer().style.cursor = '';
    }
  };
  map.on('click', handler);
}

function measureArea() {
  document.getElementById('measureResult').textContent = 'Klik minimal 3 titik, lalu tekan "Hapus" untuk selesai.';
}

function clearMeasure() {
  measureLayer.clearLayers();
  document.getElementById('measureResult').textContent = 'Klik tombol untuk memulai pengukuran.';
}

/* ──────────────────────────────────────────
   SIDEBAR COLLAPSE
────────────────────────────────────────── */
function toggleSidebar() {
  const body = document.getElementById('appBody');
  body.classList.toggle('collapsed');
  const icon = document.getElementById('collapseIcon');
  icon.classList.toggle('fa-chevron-left');
  icon.classList.toggle('fa-chevron-right');
  setTimeout(() => map.invalidateSize(), 260);
}

/* ──────────────────────────────────────────
   RESET VIEW
────────────────────────────────────────── */
function resetView() {
  map.setView([-7.5, 110.0], 7);
  resetPolygonSelection(); // Reset selection juga
}

/* ──────────────────────────────────────────
   EXPORT PNG
────────────────────────────────────────── */
function exportPNG() {
  alert('Fitur export PNG memerlukan library leaflet-image. Silakan integrasikan sesuai kebutuhan.');
}