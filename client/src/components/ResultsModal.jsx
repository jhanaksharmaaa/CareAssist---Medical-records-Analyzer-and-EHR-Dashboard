import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Stethoscope, User, Clock, Activity, ListChecks, Route,
  Pill, MapPin, Phone, Navigation, TriangleAlert, ShieldCheck,
  CheckCircle2, Gauge, BrainCircuit, FileWarning, Sparkles,
  HeartPulse, Droplet, Heart, Wind, Thermometer, Clock3,
} from 'lucide-react';
import Modal from './ui/Modal.jsx';
import Button from './ui/Button.jsx';
import Badge from './ui/Badge.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { readingMeta, urgencyMeta, formatDateTime } from '../utils/format.js';

const READING_ICONS = { blood_pressure: HeartPulse, blood_sugar: Droplet, heart_rate: Heart, oxygen_saturation: Wind, temperature: Thermometer };

const FACILITY_STYLE = {
  hospital: { icon: 'fa-hospital', cls: 'hospital' },
  clinic: { icon: 'fa-user-doctor', cls: 'clinic' },
  pharmacy: { icon: 'fa-prescription-bottle-medical', cls: 'pharmacy' },
  emergency: { icon: 'fa-truck-medical', cls: 'emergency' },
};

const FACILITY_LABELS = { hospital: 'Hospital', clinic: 'Clinic', pharmacy: 'Pharmacy', emergency: 'Emergency' };
const FACILITY_COLORS = { hospital: '#ef4444', clinic: '#3b82f6', pharmacy: '#10b981', emergency: '#f59e0b' };

function scoreFor(urgency) {
  return { normal: 96, monitor: 82, caution: 64, urgent: 38 }[urgency] ?? 82;
}
function riskFor(urgency) {
  return { normal: ['Low', 'risk-low'], monitor: ['Moderate', 'risk-moderate'], caution: ['Elevated', 'risk-elevated'], urgent: ['High', 'risk-high'] }[urgency] ?? ['Moderate', 'risk-moderate'];
}

function Sparkline({ values, color }) {
  if (!values || values.length < 2) return null;
  const w = 120, h = 34;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const pts = values.map((v, i) => [ (i / (values.length - 1)) * w, h - 4 - ((v - min) / range) * (h - 8) ]);
  const path = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <path d={path} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r={3} fill={color} />
    </svg>
  );
}

export default function ResultsModal({ result, onClose }) {
  const { showToast } = useToast();
  const { reading, patient } = result || {};
  const meta = readingMeta(reading?.type);
  const urgency = urgencyMeta(reading?.urgency);
  const score = scoreFor(reading?.urgency);
  const [riskLabel, riskCls] = riskFor(reading?.urgency);
  const mapRef = useRef(null);

  const [coords, setCoords] = useState(null);
  const [facilities, setFacilities] = useState([]);
  const [facilityType, setFacilityType] = useState('all');
  const [trends, setTrends] = useState(null);

  const ringC = 2 * Math.PI * 45;
  const ringColor = score >= 80 ? '#10b981' : score >= 60 ? '#f59e0b' : '#ef4444';

  const fetchFacilities = useCallback(async (lat, lng, type) => {
    try {
      const res = await fetch(
        `/api/facilities/nearby?lat=${lat}&lng=${lng}&type=${type}&radius=50&limit=6`,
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
      const fallback = (lat, lng) => {
        setCoords({ lat, lng });
        fetchFacilities(lat, lng, type);
      };
      if (!navigator.geolocation) return fallback(12.9716, 77.5946);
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

  useEffect(() => { locate(facilityType); }, [facilityType, locate]);

  useEffect(() => {
    if (!coords || !window.L) return;
    const L = window.L;
    const container = mapRef.current;
    if (!container) return;

    const map = L.map(container).setView([coords.lat, coords.lng], 11);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap', maxZoom: 18,
    }).addTo(map);

    const userIcon = L.divIcon({
      className: '',
      html: '<div style="width:26px;height:26px;border-radius:50%;background:#2f80ed;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.4)"></div>',
      iconSize: [26, 26],
    });
    L.marker([coords.lat, coords.lng], { icon: userIcon }).addTo(map).bindPopup('<b>You are here</b>').openPopup();

    facilities.forEach((f) => {
      const color = FACILITY_COLORS[f.type] || '#f59e0b';
      const icon = L.divIcon({
        className: '',
        html: `<div style="width:20px;height:20px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:${color};border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35)"></div>`,
        iconSize: [20, 20],
      });
      L.marker([f.lat, f.lng], { icon })
        .addTo(map)
        .bindPopup(`<b>${f.name}</b><br/>${f.distanceLabel}<br/><a href="tel:${f.phone}" style="color:#2f80ed">${f.phone}</a><br/><a href="${f.directionsUrl}" target="_blank" rel="noreferrer">Directions &rarr;</a>`);
    });

    if (facilities.length > 0) {
      map.fitBounds([coords, ...facilities.map((f) => [f.lat, f.lng])], { padding: [30, 30] });
    }
    return () => map.remove();
  }, [coords, facilities]);

  useEffect(() => {
    if (!patient?._id || !reading?.type) return;
    fetch(`/api/readings/trends/${patient._id}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('careassist_token')}` },
    })
      .then((r) => r.json())
      .then((d) => setTrends(d.series || null))
      .catch(() => setTrends(null));
  }, [patient?._id, reading?.type]);

  const issues = [];
  if (reading?.status) issues.push({ title: reading.status, desc: reading.careRequired || 'One or more values are outside the expected range for this patient.' });
  if (['caution', 'urgent'].includes(reading?.urgency)) {
    issues.push({
      title: reading?.urgency === 'urgent' ? 'Immediate attention advised' : 'Follow-up recommended',
      desc: reading?.nextSteps || 'Please consult a healthcare professional soon.',
    });
  }

  const values = Object.entries(reading?.values || {});
  const trendSeries = trends?.[reading?.type] || [];
  const trendSeriesMap = {};
  trendSeries.forEach((d) => {
    Object.keys(d).forEach((k) => {
      if (k === 'date') return;
      if (!trendSeriesMap[k]) trendSeriesMap[k] = [];
      trendSeriesMap[k].push(Number(d[k]));
    });
  });

  const typeIcon = READING_ICONS[reading?.type] || Activity;

  return (
    <Modal
      title="AI Analysis Report"
      subtitle={`Generated ${reading?.createdAt ? formatDateTime(reading.createdAt) : 'just now'} · ${meta.label}`}
      icon={Stethoscope}
      onClose={onClose}
      size="xl"
    >
      <div className="animate-in">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-12 mb-16">
          <div>
            <h3 className="fw-800" style={{ fontSize: 21 }}>
              <typeIcon size={22} style={{ color: 'var(--primary)', marginRight: 8, verticalAlign: -3 }} />
              {meta.label}
            </h3>
            <p className="text-sm text-2 mt-8" style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
              <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}><User size={14} /> {patient?.firstName} {patient?.lastName} ({patient?.age} yrs)</span>
              <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}><Clock size={14} /> {formatDateTime(reading?.createdAt)}</span>
            </p>
          </div>
          <Badge tone={urgency.cls} icon={CheckCircle2} className="fw-700" style={{ fontSize: 13, padding: '8px 16px' }}>
            {urgency.label} — {urgency.badge}
          </Badge>
        </div>

        {/* Urgency banner */}
        <div className={`urgency-banner ${urgency.cls} mb-16`}>
          <div className="urgency-icon"><typeIcon size={22} /></div>
          <div style={{ flex: 1 }}>
            <h4>{reading?.status}</h4>
            <p>{reading?.careRequired}</p>
          </div>
        </div>

        {/* Health score + risk + values + interpretation */}
        <div className="grid grid-2 gap-16 mb-16" style={{ gridTemplateColumns: '1fr 1.6fr' }}>
          <div className="card card-pad" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <div className="report-score">
              <div className="rs-ring" style={{ background: `conic-gradient(${ringColor} ${score}%, #f1f5f9 0)` }}>
                <div className="inner">
                  <div>
                    <div className="rs-num">{score}</div>
                    <div className="rs-of">/ 100</div>
                  </div>
                </div>
              </div>
              <h5>Health score</h5>
              <div style={{ marginTop: 10 }}>
                <span className={`risk-badge ${riskCls}`}><Gauge size={16} /> Risk level: {riskLabel}</span>
              </div>
            </div>
          </div>

          <div className="info-block">
            <h5><Activity size={15} /> Extracted values</h5>
            <div className="grid grid-2 gap-8" style={{ gap: 10 }}>
              {values.map(([k, v]) => (
                <div className="reading-value" key={k}>
                  <div className="rv-num">{v} <span style={{ fontSize: 13, color: 'var(--text-3)', fontWeight: 600 }}>{reading?.unit || meta.unit}</span></div>
                  <div className="rv-label">{k.replace(/([A-Z])/g, ' $1').trim()}</div>
                </div>
              ))}
            </div>
            <p className="text-xs text-3 mt-12" style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
              <Sparkles size={12} />
              {reading?.ocrText ? `OCR: ${reading.ocrText} · ` : 'No raw text extracted · '} confidence {Math.round((reading?.confidence || 0) * 100)}% · {reading?.engine}
            </p>
          </div>
        </div>

        {/* Issues + interpretation */}
        <div className="grid grid-2 gap-16 mb-16">
          <div>
            <div className="section-title"><span className="lead"><FileWarning size={18} /> Detected issues</span></div>
            {issues.length === 0 ? (
              <div className="info-block"><p style={{ display: 'flex', gap: 8, alignItems: 'center' }}><CheckCircle2 size={15} style={{ color: 'var(--success)' }} /> No significant issues detected in this reading.</p></div>
            ) : (
              issues.map((iss, i) => (
                <div className="issue-item" key={i}>
                  <div className="iss-icon" style={{ background: ['caution', 'urgent'].includes(reading?.urgency) ? 'var(--warning-soft)' : 'var(--danger-soft)', color: ['caution', 'urgent'].includes(reading?.urgency) ? '#b45309' : '#dc2626' }}>
                    <TriangleAlert size={16} />
                  </div>
                  <div>
                    <div className="iss-title">{iss.title}</div>
                    <div className="iss-desc">{iss.desc}</div>
                  </div>
                </div>
              ))
            )}
          </div>
          <div className="info-block" style={{ borderColor: 'var(--primary-soft-2)', background: 'var(--primary-soft)' }}>
            <h5><BrainCircuit size={15} style={{ color: 'var(--primary)' }} /> AI summary</h5>
            <p style={{ color: 'var(--text)' }}>{reading?.interpretation}</p>
            <div className="divider" style={{ margin: '14px 0', background: 'var(--primary-soft-2)' }} />
            <h5 style={{ color: 'var(--primary-700)' }}><Route size={15} /> Recommended next steps</h5>
            <p style={{ color: 'var(--text)' }}>{reading?.nextSteps}</p>
          </div>
        </div>

        {/* Recommendations */}
        {(reading?.recommendations || []).length > 0 && (
          <div className="mb-16">
            <div className="section-title"><span className="lead"><ListChecks size={18} /> Recommendations</span></div>
            <div className="info-block">
              <ul>
                {reading.recommendations.map((r, i) => (
                  <li key={i}><CheckCircle2 size={15} style={{ color: 'var(--primary)' }} /> {r}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* Trend sparklines */}
        {Object.keys(trendSeriesMap).length > 0 && (
          <div className="mb-16">
            <div className="section-title"><span className="lead"><Clock3 size={18} /> Recent trend</span></div>
            <div className="grid grid-3 gap-8">
              {Object.entries(trendSeriesMap).map(([k, arr]) => (
                <div className="info-block" key={k} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ flex: 1 }}>
                    <div className="text-xs" style={{ color: 'var(--text-3)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>{k}</div>
                    <div className="fw-800" style={{ fontSize: 18 }}>{arr[arr.length - 1]} <span className="text-sm text-3 fw-500">{meta.unit}</span></div>
                  </div>
                  <Sparkline values={arr} color="#2f80ed" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Medicines */}
        {(reading?.suggestedMedicines || []).length > 0 && (
          <div className="mb-16">
            <div className="section-title">
              <span className="lead"><Pill size={18} /> Suggested medicines</span>
              <span className="badge badge-neutral">Informational</span>
            </div>
            <p className="text-xs text-3 mb-8" style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
              <ShieldCheck size={12} /> Guidance only — never start a medicine without your doctor's advice.
            </p>
            {reading.suggestedMedicines.map((m, i) => (
              <div className="med-suggest" key={i}>
                <span className="ms-pill">{m.type}</span>
                <div>
                  <div className="ms-name">{m.name} <span className="ms-dosage">· {m.dosage}</span></div>
                  <div className="ms-purpose">{m.purpose}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Nearby care */}
        <div>
          <div className="flex items-center justify-between flex-wrap gap-8 mb-12">
            <div className="section-title" style={{ marginBottom: 0 }}><span className="lead"><MapPin size={18} /> Nearby doctors & care centers</span></div>
            <div className="filter-chips">
              {[['all', 'All'], ['hospital', 'Hospitals'], ['clinic', 'Clinics'], ['pharmacy', 'Pharmacies']].map(([v, label]) => (
                <button key={v} className={`filter-chip ${facilityType === v ? 'active' : ''}`} onClick={() => setFacilityType(v)}>{label}</button>
              ))}
            </div>
          </div>

          <div ref={mapRef} style={{ height: 320, width: '100%', borderRadius: 16, border: '1px solid var(--border)', marginBottom: 14 }} />

          {facilities.length === 0 ? (
            <div className="empty small"><div className="empty-art"><MapPin /></div><h4>No care centers found</h4><p>Try widening the search or choosing another filter.</p></div>
          ) : (
            <div className="grid grid-2 gap-8">
              {facilities.map((f) => (
                <div className="facility-card" key={f._id}>
                  <div className={`facility-icon ${FACILITY_STYLE[f.type]?.cls || 'clinic'}`} style={{ color: FACILITY_COLORS[f.type] || '#3b82f6' }}>
                    <Activity size={18} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="facility-name">
                      {f.name}
                      <span className="facility-dist">{f.distanceLabel}</span>
                    </div>
                    <div className="facility-addr"><MapPin size={13} /> {f.address}, {f.city}</div>
                    <div className="facility-facts">
                      <span className="fact"><Activity size={12} /> {FACILITY_LABELS[f.type] || f.type}</span>
                      {f.isEmergency && <span className="fact"><TriangleAlert size={12} /> 24×7 ER</span>}
                      {f.rating && <span className="fact">★ {f.rating}</span>}
                    </div>
                    <div className="facility-actions">
                      {f.phone && (
                        <a className="btn btn-sm btn-primary" href={`tel:${f.phone}`}><Phone size={13} /> Call</a>
                      )}
                      <a className="btn btn-sm btn-secondary" href={f.directionsUrl} target="_blank" rel="noreferrer"><Navigation size={13} /> Directions</a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex gap-8 mt-24">
          <Button variant="primary" size="lg" style={{ flex: 1 }} icon={CheckCircle2} onClick={onClose}>Done</Button>
        </div>

        <p className="text-xs text-3 mt-12 text-center" style={{ lineHeight: 1.6, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          <TriangleAlert size={12} style={{ color: 'var(--warning)' }} />
          This is an AI-assisted interpretation. Always confirm with a qualified healthcare professional.
        </p>
      </div>
    </Modal>
  );
}
