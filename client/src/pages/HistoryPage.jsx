import { useEffect, useState, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Clock, Activity, Pill, Camera, HeartPulse, Droplet, Heart, Wind,
  Thermometer, ChevronRight, CalendarDays,
} from 'lucide-react';
import PageLayout from '../components/PageLayout.jsx';
import Button from '../components/ui/Button.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { DashboardSkeleton } from '../components/ui/Skeleton.jsx';
import TrendChart from '../components/TrendChart.jsx';
import useModals from '../hooks/useModals.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import api from '../api/client.js';
import {
  readingMeta, urgencyMeta, formatDateTime, formatDate, patientAge, errorMessage,
} from '../utils/format.js';

const TYPE_ICONS = {
  blood_pressure: HeartPulse,
  blood_sugar: Droplet,
  heart_rate: Heart,
  oxygen_saturation: Wind,
  temperature: Thermometer,
};

function groupByDay(readings) {
  const groups = {};
  readings.forEach((r) => {
    const key = new Date(r.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
    if (!groups[key]) groups[key] = [];
    groups[key].push(r);
  });
  return groups;
}

export default function HistoryPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();

  const [patientList, setPatientList] = useState([]);
  const [patientId, setPatientId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState('history');

  const isPatient = user?.role === 'patient';
  const modals = useModals({ patients: patientList, onChanged: () => {}, allowCreate: false, allowDelete: false });

  const loadPatients = useCallback(async () => {
    try {
      const res = await api.get('/patients');
      setPatientList(res.data.patients || []);
      const param = searchParams.get('patient');
      const preferred = param && res.data.patients.some((p) => p._id === param) ? param : null;
      setPatientId((prev) => prev || preferred || res.data.patients[0]?._id || null);
    } catch (err) {
      showToast(errorMessage(err, 'Failed to load patients'), 'error');
    }
  }, [searchParams, showToast]);

  useEffect(() => {
    loadPatients();
  }, [loadPatients]);

  useEffect(() => {
    if (!patientId) {
      setDetail(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    api
      .get(`/patients/${patientId}`)
      .then((res) => setDetail(res.data))
      .catch((err) => showToast(errorMessage(err, 'Failed to load history'), 'error'))
      .finally(() => setLoading(false));
  }, [patientId, showToast]);

  const patient = detail?.patient || patientList.find((p) => p._id === patientId) || null;
  const readings = detail?.readings || [];
  const medications = detail?.medications || [];

  const grouped = useMemo(() => groupByDay(readings), [readings]);
  const latest = readings[0] || null;

  const onNavigate = (item) => {
    if (item.id === 'home') window.scrollTo({ top: 0, behavior: 'smooth' });
    else if (item.id === 'nearby') modals.openNearby();
    else if (item.id === 'profile') window.location.href = '/profile';
    else modals.setDetailPatient?.(null);
  };

  const selectPatient = (id) => setPatientId(id);

  return (
    <PageLayout
      active={active}
      onNavigate={onNavigate}
      stats={{ totalPatients: patientList.length }}
      title={isPatient ? 'My health history' : 'Patient history'}
      subtitle={
        isPatient
          ? 'A complete timeline of your readings, trends and medications.'
          : 'Select a patient to review their complete medical timeline.'
      }
      onAnalyze={() => modals.openAnalyze(patient?._id)}
      showAnalyze={!!patient}
    >
      {!isPatient && patientList.length > 0 && (
        <div className="filter-chips mb-16">
          {patientList.map((p) => (
            <button key={p._id} className={`filter-chip ${patientId === p._id ? 'active' : ''}`} onClick={() => selectPatient(p._id)}>
              {p.firstName} {p.lastName}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <DashboardSkeleton />
      ) : !patient ? (
        <EmptyState icon={Clock} title="No patient selected" message={isPatient ? 'Your health profile is not set up yet.' : 'Add a patient or pick one above to view their history.'} />
      ) : (
        <>
          {/* Patient header */}
          <div className="card card-pad mb-24">
            <div className="flex items-center gap-16 flex-wrap">
              <Avatar name={`${patient.firstName} ${patient.lastName}`} size={52} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <h3 className="fw-800" style={{ fontSize: 19 }}>{patient.firstName} {patient.lastName}</h3>
                <p className="text-sm text-2">
                  {patientAge(patient.dateOfBirth)} yrs · {patient.gender}
                  {patient.bloodType ? ` · ${patient.bloodType}` : ''}
                  {patient.chronicConditions ? ` · ${patient.chronicConditions}` : ''}
                </p>
              </div>
              <div className="flex gap-8">
                <Button variant="secondary" size="sm" icon={Camera} onClick={() => modals.openAnalyze(patient._id)}>New reading</Button>
                <Button variant="secondary" size="sm" icon={Pill} onClick={() => modals.openMeds(patient)}>Medications</Button>
              </div>
            </div>
          </div>

          {/* Latest status strip */}
          {latest && (
            <div className={`urgency-banner ${latest.urgency === 'urgent' ? 'urgent' : 'normal'} mb-24`}>
              <div className="urgency-icon"><Activity size={20} /></div>
              <div style={{ flex: 1 }}>
                <h4>{readingMeta(latest.type).label} · {urgencyMeta(latest.urgency).label}</h4>
                <p>
                  {Object.entries(latest.values || {}).map(([k, v]) => `${k}: ${v} ${latest.unit}`).join(' · ')} — {latest.interpretation}
                </p>
              </div>
              <span className={`badge badge-${urgencyMeta(latest.urgency).cls}`}>{urgencyMeta(latest.urgency).badge}</span>
            </div>
          )}

          {/* Trends */}
          <div className="card card-pad mb-24">
            <div className="section-title">
              <span className="lead"><Activity size={18} /> Trends</span>
            </div>
            <TrendChart patientId={patient._id} />
          </div>

          <div className="grid grid-2 gap-16 mb-24" style={{ gridTemplateColumns: '1.3fr 1fr' }}>
            {/* Reading timeline */}
            <div className="card card-pad">
              <div className="section-title">
                <span className="lead"><Clock size={18} /> Reading timeline</span>
                <span className="badge badge-neutral">{readings.length} readings</span>
              </div>
              {readings.length === 0 ? (
                <EmptyState small icon={Camera} title="No readings recorded" message="Scan a device photo to add the first reading to this timeline." action={() => modals.openAnalyze(patient._id)} actionLabel="Add reading" />
              ) : (
                <div className="history-timeline">
                  {Object.entries(grouped).map(([day, items]) => (
                    <div className="ht-group" key={day}>
                      <div className="ht-day"><CalendarDays size={13} /> {day}</div>
                      {items.map((r) => {
                        const meta = readingMeta(r.type);
                        const u = urgencyMeta(r.urgency);
                        const Icon = TYPE_ICONS[r.type] || Activity;
                        return (
                          <div className="ht-item" key={r._id}>
                            <div className={`ht-dot ${r.urgency}`} />
                            <div className="ht-content">
                              <div className="alert-top">
                                <span className="alert-title"><Icon size={15} style={{ color: 'var(--primary)' }} /> {meta.label}</span>
                                <span className={`badge badge-${u.cls}`}>{r.status}</span>
                              </div>
                              <div className="alert-values">
                                {Object.entries(r.values || {}).map(([k, v]) => (
                                  <span key={k}><b>{k.replace(/([A-Z])/g, ' $1')}:</b> {v} {r.unit}</span>
                                ))}
                              </div>
                              {r.interpretation && <p className="text-sm text-2 mt-8" style={{ lineHeight: 1.5 }}>{r.interpretation}</p>}
                              {r.notes && <div className="text-xs text-3 mt-8">{r.notes}</div>}
                              <div className="alert-time mt-8">
                                <Clock size={11} /> {formatDateTime(r.createdAt)} · {Math.round((r.confidence || 0) * 100)}% confidence · {r.engine}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Medications */}
            <div className="card card-pad">
              <div className="section-title">
                <span className="lead"><Pill size={18} /> Medications</span>
                <Button variant="ghost" size="sm" icon={Pill} onClick={() => modals.openMeds(patient)}>Manage</Button>
              </div>
              {medications.length === 0 ? (
                <EmptyState small icon={Pill} title="No medications" message="Medications added for this patient appear here." />
              ) : (
                <div>
                  {medications.map((m) => (
                    <div className="med-row" key={m._id}>
                      <div className="med-icon"><Pill size={18} /></div>
                      <div className="med-body">
                        <div className="med-name">{m.name} <span className="text-3" style={{ fontWeight: 500 }}>· {m.dosage}</span></div>
                        <div className="med-meta">
                          <Clock size={13} /> {m.frequency}
                          {m.times.length > 0 && ` · ${m.times.join(', ')}`}
                        </div>
                        {m.instructions && <div className="text-xs text-3 mt-8">{m.instructions}</div>}
                        <div className="text-xs text-3 mt-8">
                          {m.startDate ? `Started ${formatDate(m.startDate)}` : ''}
                          {m.endDate ? ` · until ${formatDate(m.endDate)}` : ''}
                        </div>
                      </div>
                      <span className={`badge ${m.isActive ? 'badge-normal' : 'badge-neutral'}`}>{m.isActive ? 'Active' : 'Inactive'}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {modals.modals}
    </PageLayout>
  );
}
