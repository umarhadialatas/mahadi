let jalanLayer = null;

fetch('geojson/jalan.geojson')
  .then(res => res.json())
  .then(data => {

    jalanLayer = L.geoJSON(data, {

      // 🎨 STYLE JALAN (polyline)
      style: function(feature) {
        return {
          color: '#c015b2',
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
            jalanLayer.resetStyle(e.target);
          }
        });

      }

    });

    // ❌ JANGAN addTo(map) kalau pakai checkbox

    // ✅ masukkan ke overlay system
    overlays["jalan"] = jalanLayer;

  })
  .catch(err => console.error("Error jalan:", err));

  function toggleLayer(name, on) {
  if (overlays[name]) {

    if (on) {
      overlays[name].addTo(map);

      // 🔥 AUTO FIT untuk jalan
      if (name === "jalan") {
        const bounds = overlays[name].getBounds();

        if (bounds.isValid()) {
          map.fitBounds(bounds, {
            padding: [30, 30],
            maxZoom: 14
          });
        }
      }

    } else {
      map.removeLayer(overlays[name]);
    }

  }
}
  