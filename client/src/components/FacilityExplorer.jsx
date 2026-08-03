import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Hospital, Building2, Pill, Ambulance, LayoutGrid, Phone, Navigation,
  MapPin, LocateFixed, Star, AlertTriangle,
} from 'lucide-react';
import Button from './ui/Button.jsx';
import { useToast } from '../context/ToastContext.jsx';

const FACILITY_META = {
  hospital: { icon: Hospital, cls: 'hospital', label: 'Hospitals' },
  clinic: { icon: Building2, cls: 'clinic', label: 'Clinics' },
  pharmacy: { icon: Pill, cls: 'pharmacy', label: 'Pharmacies' },
  emergency: { icon: Ambulance, cls: 'emergency', label: 'Emergency 24×7' },
};

const FILTERS = [
  ['all', 'All', LayoutGrid],
  ['hospital', 'Hospitals', Hospital],
  ['clinic', 'Clinics', Building2],
  ['pharmacy', 'Pharmacies', Pill],
  ['emergency', 'Emergency 24×7', Ambulance],
];

export default function FacilityExplorer({ defaultType = 'all' }) {
  const { showToast } = useToast();
  const mapRef = useRef(null);
  const [coords, setCoords] = useState(null);
  const [facilities, setFacilities] = useState([]);
  const [facilityType, setFacilityType] = useState(defaultType);
  const [locating, setLocating] = useState(true);

  const fetchFacilities = useCallback(async (lat, lng, type) => {
    try {
      const res = await fetch(
        `/api/facilities/nearby?lat=${lat}&lng=${lng}&type=${type}&radius=60&limit=12`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('careassist_token')}` } }
      );
      const data = await res.json();
      setFacilities(data.facilities || []);
    } catch {
      setFacilities([]);
    }
  }, []);

  const locate = useCallback(
    (type) => {
      setLocating(true);
      const fallback = (lat, lng) => {
        setCoords({ lat, lng });
        fetchFacilities(lat, lng, type);
        setLocating(false);
      };
      if (!navigator.geolocation) {
        fallback(12.9716, 77.5946);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => fallback(pos.coords.latitude, pos.coords.longitude),
        () => {
          showToast('Location unavailable — showing Bengaluru area', 'warning');
          fallback(12.9716, 77.5946);
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    },
    [fetchFacilities, showToast]
  );

  useEffect(() => {
    locate(facilityType);
  }, [facilityType, locate]);

  useEffect(() => {
    if (!coords || !window.L) return;
    const L = window.L;
    const container = mapRef.current;
    if (!container) return;

    const map = L.map(container).setView([coords.lat, coords.lng], 11);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 18,
    }).addTo(map);

    const userIcon = L.divIcon({
      className: '',
      html: '<div style="width:28px;height:28px;border-radius:50%;background:var(--primary,#2f80ed);border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.4)"></div>',
      iconSize: [28, 28],
    });
    L.marker([coords.lat, coords.lng], { icon: userIcon }).addTo(map).bindPopup('<b>You are here</b>').openPopup();

    facilities.slice(0, 10).forEach((f) => {
      const color = { hospital: '#ef4444', clinic: '#3b82f6', pharmacy: '#10b981' }[f.type] || '#f59e0b';
      const icon = L.divIcon({
        className: '',
        html: `<div style="width:22px;height:22px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:${color};border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35)"></div>`,
        iconSize: [22, 22],
      });
      L.marker([f.lat, f.lng], { icon })
        .addTo(map)
        .bindPopup(
          `<b>${f.name}</b><br/>${f.distanceLabel}<br/><a href="tel:${f.phone}" style="color:#2f80ed">${f.phone}</a><br/><a href="${f.directionsUrl}" target="_blank" rel="noreferrer" style="color:#7c3aed">Directions &rarr;</a>`
        );
    });

    if (facilities.length > 0) {
      map.fitBounds([coords, ...facilities.slice(0, 10).map((f) => [f.lat, f.lng])], { padding: [30, 30] });
    }

    return () => map.remove();
  }, [coords, facilities]);

  return (
    <div className="animate-up">
      <div className="urgency-banner normal mb-16">
        <div className="urgency-icon"><Ambulance size={20} /></div>
        <div>
          <h4>Emergency? Call 108 / 112</h4>
          <p>In India, dial 108 (ambulance) or 112 (all emergencies). The map below also lists the nearest emergency-capable hospitals.</p>
        </div>
      </div>

      <div className="filter-chips mb-16">
        {FILTERS.map(([v, label, Icon]) => (
          <button key={v} className={`filter-chip ${facilityType === v ? 'active' : ''}`} onClick={() => setFacilityType(v)}>
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      {locating && (
        <div className="empty" style={{ padding: 20 }}>
          <div className="empty-art"><LocateFixed /></div>
          <p>Detecting your location…</p>
        </div>
      )}

      <div ref={mapRef} style={{ height: 340, width: '100%', borderRadius: 16, border: '1px solid var(--border)', marginBottom: 16 }} />

      {facilities.length === 0 && !locating ? (
        <div className="empty"><div className="empty-art"><MapPin /></div><p>No care centers found in this area.</p></div>
      ) : (
        <div className="facility-grid">
          {facilities.map((f) => {
            const meta = FACILITY_META[f.type] || FACILITY_META.clinic;
            const Icon = meta.icon;
            const isEmergency = f.isEmergency;
            return (
              <div className="facility-card" key={f._id}>
                <div className={`facility-icon ${meta.cls}`}><Icon size={18} /></div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="facility-name">
                    {f.name}
                    <span className="facility-dist">{f.distanceLabel}</span>
                    {isEmergency && <span className="badge badge-caution" style={{ fontSize: 9, padding: '1px 7px' }}>24×7 ER</span>}
                  </div>
                  <div className="facility-addr">
                    <MapPin size={10} style={{ marginRight: 5 }} />
                    {f.address}, {f.city}
                  </div>
                  <div className="text-xs text-2 mt-8">
                    {f.specialty?.slice(0, 2).join(' · ')}
                    {f.rating ? <span style={{ marginLeft: 8 }}><Star size={11} style={{ color: '#f59e0b', verticalAlign: -1 }} /> {f.rating}</span> : null}
                  </div>
                  <div className="facility-actions">
                    {f.phone && (
                      <a className="btn btn-sm btn-accent" href={`tel:${f.phone}`} style={{ textDecoration: 'none' }}>
                        <Phone size={13} /> Call
                      </a>
                    )}
                    <a className="btn btn-sm btn-ghost" href={f.directionsUrl} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
                      <Navigation size={13} /> Directions
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {facilities.length > 0 && (
        <p className="text-xs text-3 mt-16 text-center" style={{ lineHeight: 1.6, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          <AlertTriangle size={12} />
          Tap "Directions" to open turn-by-turn navigation in Google Maps. Contact numbers connect you directly to each facility.
        </p>
      )}
    </div>
  );
}
