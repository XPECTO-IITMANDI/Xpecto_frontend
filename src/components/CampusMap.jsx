import 'leaflet/dist/leaflet.css';
import '../styles/campus-map.css';
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { CAMPUS_CENTER, directionsUrl } from '../lib/places';

const escape = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const pin = (label, cls) => L.divIcon({
  className: `map-pin ${cls}`,
  html: `<span></span><b>${escape(label)}</b>`,
  iconSize: [18, 18], iconAnchor: [9, 9], popupAnchor: [0, -10],
});

/**
 * OpenStreetMap of the campus.
 * places: [{ id, name, lat, lng, description }]; highlight: Set of place ids (the viewer's venues);
 * selectedId: place to focus; onSelect(id); onPick({ lat, lng }) makes the map clickable (admin);
 * draft: { lat, lng } marker being placed; me: { lat, lng, accuracy } the viewer's location.
 */
export default function CampusMap({ places, highlight, selectedId, onSelect, onPick, draft, me, label = 'Campus map' }) {
  const box = useRef(null);
  const map = useRef(null);
  const layer = useRef(null);
  const extra = useRef(null);
  const fitted = useRef(false);
  const handlers = useRef({});
  handlers.current = { onSelect, onPick };

  useEffect(() => {
    const m = L.map(box.current, { center: CAMPUS_CENTER, zoom: 16, zoomControl: true, attributionControl: true });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(m);
    layer.current = L.layerGroup().addTo(m);
    extra.current = L.layerGroup().addTo(m);
    m.on('click', e => handlers.current.onPick?.({ lat: +e.latlng.lat.toFixed(6), lng: +e.latlng.lng.toFixed(6) }));
    // Names overlap when zoomed out, so only the viewer's venues and the selection keep theirs.
    const zoomClass = () => box.current?.classList.toggle('far', m.getZoom() < 17);
    m.on('zoomend', zoomClass); zoomClass();
    map.current = m;
    // The map may mount inside a container that is still being laid out.
    const resize = new ResizeObserver(() => m.invalidateSize());
    resize.observe(box.current);
    return () => { resize.disconnect(); m.remove(); map.current = null; fitted.current = false; };
  }, []);

  // Place markers.
  useEffect(() => {
    const m = map.current, group = layer.current;
    if (!m) return;
    group.clearLayers();
    const valid = places.filter(p => Number.isFinite(p.lat) && Number.isFinite(p.lng));
    for (const p of valid) {
      const mine = highlight?.has(p.id);
      const cls = [mine && 'mine', p.id === selectedId && 'on'].filter(Boolean).join(' ');
      const marker = L.marker([p.lat, p.lng], { icon: pin(p.name, cls), title: p.name, zIndexOffset: mine ? 500 : 0, keyboard: true });
      marker.bindPopup(`<strong>${escape(p.name)}</strong>${p.description ? `<br>${escape(p.description)}` : ''}`
        + `<br><a href="${directionsUrl(p)}" target="_blank" rel="noopener">Walking directions</a>`);
      marker.on('click', () => handlers.current.onSelect?.(p.id));
      marker.addTo(group);
    }
    // Frame the campus once: the viewer's venues if any, otherwise every place.
    if (!fitted.current && valid.length) {
      const focus = valid.filter(p => highlight?.has(p.id));
      const pts = (focus.length ? focus : valid).map(p => [p.lat, p.lng]);
      if (pts.length === 1) m.setView(pts[0], 17); else m.fitBounds(pts, { padding: [40, 40], maxZoom: 17 });
      fitted.current = true;
    }
  }, [places, highlight, selectedId]);

  // Fly to the selected place.
  useEffect(() => {
    const p = places.find(x => x.id === selectedId);
    if (!map.current || !p || !Number.isFinite(p.lat)) return;
    map.current.flyTo([p.lat, p.lng], Math.max(map.current.getZoom(), 17), { duration: 0.6 });
    layer.current.eachLayer(marker => {
      const at = marker.getLatLng();
      if (at.lat === p.lat && at.lng === p.lng) marker.openPopup();
    });
  }, [selectedId, places]);

  // The viewer's location and the marker being placed by an admin.
  useEffect(() => {
    const group = extra.current;
    if (!group) return;
    group.clearLayers();
    if (me) {
      L.circle([me.lat, me.lng], { radius: Math.min(me.accuracy || 30, 200), color: '#5aa9ff', weight: 1, fillOpacity: 0.12 }).addTo(group);
      L.circleMarker([me.lat, me.lng], { radius: 7, color: '#fff', weight: 2, fillColor: '#2f80ff', fillOpacity: 1 }).bindTooltip('You are here').addTo(group);
    }
    if (draft && Number.isFinite(draft.lat)) {
      L.marker([draft.lat, draft.lng], { icon: pin('New spot', 'draft') }).addTo(group);
    }
  }, [me, draft]);

  return <div ref={box} className={`campus-map${onPick ? ' picking' : ''}`} role="region" aria-label={label} />;
}
