// mapa feito com leaflet dentro de uma webview (não precisa de chave do google)
import { formatDate, formatPrice, formatTime } from '@/lib/format';
import type { EventWithDetails } from '@/lib/types';
import { colors } from '@/theme';

export type MapMarker = {
  id: number;
  lat: number;
  lng: number;
  name: string;
  subtitle: string;
  price: string;
};

export function eventsToMarkers(events: EventWithDetails[]): MapMarker[] {
  return events.map((e) => ({
    id: e.id,
    lat: e.latitude,
    lng: e.longitude,
    name: e.name,
    subtitle: `${formatDate(e.event_date)} às ${formatTime(e.event_time)}`,
    price: formatPrice(e.price),
  }));
}

const DEFAULT_CENTER = { lat: -23.5505, lng: -46.6333 };

export function buildMapHtml(markers: MapMarker[]): string {
  const data = JSON.stringify(markers).replace(/</g, '\\u003c');

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>
  html, body, #map { height: 100%; margin: 0; padding: 0; font-family: sans-serif; }
  .pin { width: 34px; height: 34px; border-radius: 50% 50% 50% 0; background: ${colors.primary};
         transform: rotate(-45deg); border: 3px solid #fff; box-shadow: 0 2px 6px rgba(0,0,0,.35); }
  .pin::after { content: ''; position: absolute; width: 10px; height: 10px; background: #fff;
                border-radius: 50%; top: 9px; left: 9px; }
  .leaflet-popup-content-wrapper { border-radius: 16px; }
  .leaflet-popup-content { margin: 14px 16px; min-width: 190px; }
  .title { font-size: 16px; font-weight: 800; color: ${colors.text}; margin-bottom: 4px; }
  .sub { font-size: 13px; color: ${colors.textMuted}; }
  .price { font-size: 15px; font-weight: 800; color: ${colors.primary}; margin: 6px 0 10px; }
  .btn { display: block; width: 100%; border: 0; border-radius: 10px; padding: 10px;
         background: ${colors.primary}; color: #fff; font-size: 14px; font-weight: 700; }
  .empty { position: absolute; top: 12px; left: 12px; right: 12px; z-index: 999; background: #fff;
           border-radius: 12px; padding: 12px; text-align: center; color: ${colors.textMuted};
           box-shadow: 0 2px 8px rgba(0,0,0,.15); }
</style>
</head>
<body>
<div id="map"></div>
<script>
  var markers = ${data};
  var map = L.map('map', { zoomControl: false }).setView([${DEFAULT_CENTER.lat}, ${DEFAULT_CENTER.lng}], 12);
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap'
  }).addTo(map);

  var icon = L.divIcon({ className: '', html: '<div class="pin"></div>', iconSize: [34, 34], iconAnchor: [17, 34], popupAnchor: [0, -34] });

  function popup(m) {
    var box = document.createElement('div');
    var t = document.createElement('div'); t.className = 'title'; t.textContent = m.name;
    var s = document.createElement('div'); s.className = 'sub'; s.textContent = m.subtitle;
    var p = document.createElement('div'); p.className = 'price'; p.textContent = m.price;
    var b = document.createElement('button'); b.className = 'btn'; b.textContent = 'Ver detalhes';
    b.onclick = function () { window.ReactNativeWebView.postMessage(String(m.id)); };
    box.appendChild(t); box.appendChild(s); box.appendChild(p); box.appendChild(b);
    return box;
  }

  var bounds = [];
  markers.forEach(function (m) {
    L.marker([m.lat, m.lng], { icon: icon }).addTo(map).bindPopup(popup(m));
    bounds.push([m.lat, m.lng]);
  });

  if (bounds.length > 1) map.fitBounds(bounds, { padding: [50, 50] });
  else if (bounds.length === 1) map.setView(bounds[0], 15);
  else {
    var e = document.createElement('div'); e.className = 'empty';
    e.textContent = 'Nenhum evento cadastrado ainda.';
    document.body.appendChild(e);
  }
</script>
</body>
</html>`;
}
