/* ═══════════════════════════════════════════════════════════════════════
   SUNGAI AUTOFIT - BULLETPROOF VERSION
   Dengan semua error checking & safety measures
═══════════════════════════════════════════════════════════════════════ */

let sungaiLayer = null;
let sungaiReady = false;

console.log("🚀 Mulai load sungai GeoJSON...");

fetch('geojson/sungai.geojson')
  .then(res => {
    console.log(`📡 Response status: ${res.status}`);
    
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: ${res.statusText}`);
    }
    
    return res.json();
  })
  .then(data => {
    console.log("✓ GeoJSON sungai dimuat!");
    
    // ✅ VALIDASI DATA
    if (!data || !data.features) {
      throw new Error("GeoJSON tidak valid - missing 'features'");
    }
    
    if (data.features.length === 0) {
      throw new Error("GeoJSON kosong - tidak ada features!");
    }
    
    console.log(`📊 Total features sungai: ${data.features.length}`);
    console.log(`📐 Feature pertama:`, data.features[0]);

    // ✅ BUAT LAYER
    sungaiLayer = L.geoJSON(data, {
      style: {
        color: '#1565c0',
        weight: 3
      },

      onEachFeature: function(feature, layer) {
        // Popup
        let isi = "";
        for (let key in feature.properties) {
          isi += `<b>${key}</b>: ${feature.properties[key]}<br>`;
        }
        if (isi) layer.bindPopup(isi);

        // Hover effect
        layer.on({
          mouseover: e => {
            e.target.setStyle({ weight: 5, color: '#0d47a1' });
          },
          mouseout: e => {
            if (sungaiLayer) {
              sungaiLayer.resetStyle(e.target);
            }
          }
        });
      }
    });

    console.log("🎨 Layer dibuat:", sungaiLayer);

    // ✅ CEK BOUNDS
    const bounds = sungaiLayer.getBounds();
    console.log("📍 Bounds:", bounds);
    console.log("✓ Bounds valid?", bounds.isValid());

    if (!bounds.isValid()) {
      console.warn("⚠️ WARNING: Bounds tidak valid!");
      console.warn("Kemungkinan: GeoJSON format salah atau koordinat invalid");
    }

    // ✅ MASUK KE OVERLAYS
    overlays["sungai"] = sungaiLayer;
    sungaiReady = true;

    console.log("✅ SUNGAI SIAP!");
    console.log("Overlays sekarang:", Object.keys(overlays));

  })
  .catch(err => {
    console.error("❌ ERROR LOAD SUNGAI!");
    console.error("Error message:", err.message);
    console.error("Full error:", err);
    console.error("");
    console.error("Debugging tips:");
    console.error("1. Cek path: fetch('geojson/sungai.geojson')");
    console.error("2. Cek file ada: folder geojson/, file sungai.geojson");
    console.error("3. Cek format GeoJSON di https://geojson.org/");
    console.error("4. Cek koordinat: [longitude, latitude] bukan [latitude, longitude]");
  });

/* ──────────────────────────────────────────
   TOGGLE LAYER + AUTO FIT (DENGAN SAFETY CHECKS)
────────────────────────────────────────── */

function toggleLayer(name, on) {
  console.log(`\n🔄 toggleLayer('${name}', ${on})`);

  // ✅ CEK LAYER ADA
  const layer = overlays[name];

  if (!layer) {
    console.error(`❌ Layer '${name}' tidak ditemukan!`);
    console.error(`Available layers: ${Object.keys(overlays).join(", ")}`);
    
    // Khusus untuk sungai, give specific hint
    if (name === 'sungai' && !sungaiReady) {
      console.error("⏳ Sungai masih loading... tunggu beberapa detik");
    }
    
    return;
  }

  if (on) {
    // ✅ ADD LAYER KE MAP
    layer.addTo(map);
    console.log("✓ Layer ditambahkan ke map");

    // ✅ GET BOUNDS
    const bounds = layer.getBounds();
    console.log("📍 Bounds:", bounds);

    // ✅ CEK BOUNDS VALID
    if (!bounds.isValid()) {
      console.error(`❌ Bounds tidak valid untuk '${name}'!`);
      console.error("Kemungkinan penyebab:");
      console.error("- GeoJSON file kosong (0 features)");
      console.error("- Format GeoJSON salah");
      console.error("- Koordinat format [lat, lng] seharusnya [lng, lat]");
      return;
    }

    // ✅ FIT BOUNDS
    try {
      map.fitBounds(bounds, {
        padding: [30, 30],
        maxZoom: 14,
        duration: 0.5
      });

      console.log("✅ FIT BOUNDS BERHASIL!");
      console.log("📍 Map center:", map.getCenter());
      console.log("🔍 Map zoom:", map.getZoom());

    } catch (err) {
      console.error("❌ Gagal fitBounds:", err);
    }

  } else {
    // ✅ REMOVE LAYER
    try {
      map.removeLayer(layer);
      console.log("✓ Layer dihapus dari map");
    } catch (err) {
      console.error("⚠️ Layer mungkin belum di-add ke map:", err);
    }
  }
}

/* ═══════════════════════════════════════════════════════════════════════
   HELPER FUNCTIONS UNTUK DEBUGGING
═══════════════════════════════════════════════════════════════════════ */

// Cek status sungai
function checkSungaiStatus() {
  console.log("=== SUNGAI STATUS ===");
  console.log("Ready?", sungaiReady);
  console.log("Layer:", overlays.sungai);
  
  if (overlays.sungai) {
    const bounds = overlays.sungai.getBounds();
    console.log("Bounds valid?", bounds.isValid());
    if (bounds.isValid()) {
      console.log("SW:", bounds.getSouthWest());
      console.log("NE:", bounds.getNorthEast());
    }
  }
}

// Manual fit ke sungai (test)
function manualFitSungai() {
  console.log("Attempting manual fit to sungai...");
  
  if (!overlays.sungai) {
    console.error("Sungai layer not found!");
    return;
  }
  
  const bounds = overlays.sungai.getBounds();
  
  if (!bounds.isValid()) {
    console.error("Bounds not valid!");
    return;
  }
  
  map.fitBounds(bounds, {
    padding: [30, 30],
    maxZoom: 14,
    duration: 1
  });
  
  console.log("✓ Manual fit done!");
}

// Log semua overlays
function listAllLayers() {
  console.log("=== ALL LAYERS IN OVERLAYS ===");
  for (let key in overlays) {
    const layer = overlays[key];
    if (layer) {
      const hasGetBounds = typeof layer.getBounds === 'function';
      const boundsValid = hasGetBounds ? layer.getBounds().isValid() : "N/A";
      console.log(`${key}:`, {
        type: layer.constructor.name,
        hasBounds: hasGetBounds,
        boundsValid: boundsValid
      });
    } else {
      console.log(`${key}: null`);
    }
  }
}

/* ═══════════════════════════════════════════════════════════════════════
   KONSOL COMMANDS (GUNAKAN SAAT TESTING):
   
   checkSungaiStatus()    → Lihat status sungai
   manualFitSungai()      → Test manual fit ke sungai
   listAllLayers()        → Lihat semua layers
   
   Contoh:
   - Buka F12 (Console tab)
   - Ketik: checkSungaiStatus()
   - Press Enter
═══════════════════════════════════════════════════════════════════════ */

console.log("\n💡 DEBUG COMMANDS TERSEDIA:");
console.log("  checkSungaiStatus()   - Cek status sungai");
console.log("  manualFitSungai()     - Manual fit ke sungai");
console.log("  listAllLayers()       - Lihat semua layers");
console.log("\nContoh: Ketik di console: checkSungaiStatus()");