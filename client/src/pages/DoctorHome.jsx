import { useEffect, useState, useCallback, useMemo } from 'react';
import {
  Users, Camera, Pill, TriangleAlert, Clock, Activity, HeartPulse,
  ChevronRight, Eye, UserPlus, Stethoscope, Mail,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageLayout from '../components/PageLayout.jsx';
import Button from '../components/ui/Button.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { DashboardSkeleton } from '../components/ui/Skeleton.jsx';
import useModals from '../hooks/useModals.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import api from '../api/client.js';
import { readingMeta, urgencyMeta, timeAgo, errorMessage } from '../utils/format.js';

export function patientStatus(p) {
  if (!p.latestReading) return { cls: 'neutral', label: 'No reading', tone: 'neutral' };
  const u = p.latestReading.urgency;
  if (u === 'urgent') return { cls: 'critical', label: 'Critical', tone: 'urgent' };
  if (u === 'caution') return { cls: 'warning', label: 'Warning', tone: 'caution' };
  if (u === 'monitor') return { cls: 'info', label: 'Monitor', tone: 'monitor' };
  return { cls: 'healthy', label: 'Healthy', tone: 'normal' };
}

export default function DoctorHome() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [active, setActive] = useState('dashboard');

  const load = useCallback(async () => {
    try {
      const res = await api.get('/dashboard');
      setData(res.data);
    } catch (err) {
      showToast(errorMessage(err, 'Failed to load practice dashboard'), 'error');
    }
  }, [showToast]);

  useEffect(() => {
    load();
    const refresh = () => load();
    window.addEventListener('careassist-refresh', refresh);
    return () => window.removeEventListener('careassist-refresh', refresh);
  }, [load]);

  const stats = data?.stats || {};
  const patients = data?.patients || [];
  const alerts = data?.alerts || [];
  const reminders = data?.reminders || [];

  const modals = useModals({ patients, onChanged: load });

  const onNavigate = (item) => {
    if (item.id === 'history') navigate('/history');
    else if (item.id === 'patients') navigate('/patients');
    else if (item.id === 'medications') navigate('/medications');
    else if (item.id === 'alerts') navigate('/alerts');
    else if (item.id === 'profile') navigate('/profile');
    else if (item.id === 'nearby') modals.openNearby();
    else if (item.id === 'dashboard') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const searchResults = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    return patients.filter((p) => `${p.firstName} ${p.lastName}`.toLowerCase().includes(q)).slice(0, 5);
  }, [patients, query]);

  const needsAttention = alerts.filter((a) => a.urgency === 'urgent');

  const criticalCount = patients.filter((p) => patientStatus(p).cls === 'critical').length;
  const warningCount = patients.filter((p) => patientStatus(p).cls === 'warning').length;

  const statCards = [
    { label: 'Patients under care', icon: Users, tone: 'blue', value: stats.totalPatients ?? 0, note: `${patients.filter((p) => patientStatus(p).cls === 'healthy').length} stable` },
    { label: 'Readings captured', icon: Camera, tone: 'teal', value: stats.totalReadings ?? 0, note: 'across all patients' },
    { label: 'Active medications', icon: Pill, tone: 'violet', value: stats.totalMedications ?? 0, note: 'prescriptions tracked' },
    { label: 'Urgent alerts', icon: TriangleAlert, tone: stats.urgentAlerts > 0 ? 'red' : 'green', value: stats.urgentAlerts ?? 0, note: criticalCount > 0 ? `${criticalCount} critical` : 'no critical cases' },
  ];

  const messagePatient = (p) => {
    const email = p.email;
    if (email) window.location.href = `mailto:${email}`;
    else showToast('No contact email available', 'warning');
  };

  return (
    <PageLayout
      active={active}
      onNavigate={onNavigate}
      stats={stats}
      title={`Dr. ${user?.lastName || 'Doctor'}'s practice`}
      subtitle={
        <span>
          <span>{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</span>
          <span style={{ color: 'var(--text-3)' }}> · </span>
          <span>{warningCount > 0 ? <b style={{ color: 'var(--danger)' }}>{criticalCount} critical, {warningCount} caution</b> : 'All patients stable'}</span>
        </span>
      }
      search={{ value: query, onChange: setQuery, results: searchResults, open: searchOpen, setOpen: setSearchOpen, onSelect: (p) => modals.setDetailPatient(p) }}
      onAnalyze={() => modals.openAnalyze(null)}
      showAnalyze
    >
      {!data ? (
        <DashboardSkeleton />
      ) : (
        <>
          {stats.criticalAlert && (
            <div className="urgency-banner urgent mb-24 animate-up">
              <div className="urgency-icon"><TriangleAlert size={22} /></div>
              <div style={{ flex: 1 }}>
                <h4>Urgent readings need review</h4>
                <p>{criticalCount} patient(s) have readings marked URGENT. Review them now and arrange immediate care.</p>
              </div>
              <Button variant="secondary" size="sm" onClick={() => navigate('/alerts')}>
                Review alerts <ChevronRight size={14} />
              </Button>
            </div>
          )}

          <div className="stat-grid mb-24">
            {statCards.map((c) => (
              <div className="stat-card" key={c.label}>
                <div className={`stat-icon ${c.tone}`}><c.icon size={22} aria-hidden="true" /></div>
                <div className="stat-info">
                  <div className="stat-label">{c.label}</div>
                  <div className="stat-value">{c.value}</div>
                  <span className="stat-trend flat">· {c.note}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-2 gap-16 mb-24" style={{ gridTemplateColumns: '1.3fr 1fr' }}>
            <div className="card card-pad">
              <div className="section-title">
                <span className="lead"><Stethoscope size={18} /> Needs attention</span>
                {needsAttention.length > 0 && <span className="badge badge-urgent">{needsAttention.length}</span>}
              </div>
              {needsAttention.length === 0 ? (
                <EmptyState small icon={HeartPulse} title="No urgent cases" message="No readings currently require immediate attention. Nice work." />
              ) : (
                <div className="alert-list">
                  {needsAttention.map((a) => {
                    const meta = readingMeta(a.type);
                    const u = urgencyMeta(a.urgency);
                    return (
                      <div className="alert-row" key={a.id}>
                        <div className="alert-indicator" style={{ background: u.color }} />
                        <div className="alert-body">
                          <div className="alert-top">
                            <span className="alert-title"><Activity size={15} style={{ color: 'var(--primary)' }} /> {a.patientName}</span>
                            <span className={`badge badge-${u.cls}`}>{a.status}</span>
                          </div>
                          <div className="alert-values">
                            {Object.entries(a.values || {}).map(([k, v]) => (
                              <span key={k}><b>{k.replace(/([A-Z])/g, ' $1')}:</b> {v}</span>
                            ))}
                          </div>
                          {a.careRequired && <div className="alert-care" style={{ color: u.color }}><TriangleAlert size={12} /> {a.careRequired}</div>}
                          <div className="alert-actions">
                            <span className="alert-time">{timeAgo(a.takenAt)}</span>
                            <Button variant="ghost" size="sm" style={{ marginLeft: 'auto' }} onClick={() => modals.setDetailPatient(patients.find((p) => p._id === a.patientId))}>
                              View <ChevronRight size={13} />
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="card card-pad">
              <div className="section-title">
                <span className="lead"><Clock size={18} /> Medicine reminders</span>
                <span className="badge badge-caution">{reminders.length} due</span>
              </div>
              {reminders.length === 0 ? (
                <EmptyState small icon={Pill} title="No reminders due" message="Doses patients need to take right now will show here." />
              ) : (
                <div className="reminder-timeline">
                  {reminders.slice(0, 6).map((r) => (
                    <div className="rt-item" key={`${r.medicationId}-${r.time}`}>
                      <div className="rt-time">{r.time}</div>
                      <div className={`rt-dot ${r.overdue ? 'overdue' : 'due'}`}>{r.overdue ? <TriangleAlert /> : <Clock />}</div>
                      <div className="rt-content">
                        <div className="rt-name">
                          {r.patientName} · {r.medicationName}
                          <span className={`badge ${r.overdue ? 'badge-urgent' : 'badge-caution'}`}>{r.overdue ? `Overdue ${r.minutesLate}m` : 'Due'}</span>
                        </div>
                        <div className="rt-meta"><Pill size={12} /> {r.dosage || r.instructions}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* All patients table */}
          <div className="card card-pad">
            <div className="section-title">
              <span className="lead"><Users size={18} /> All patients</span>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <span className="hint hide-sm">{patients.length} total</span>
                <Button variant="primary" size="sm" icon={UserPlus} onClick={() => modals.openPatientForm(null)}>Add patient</Button>
              </div>
            </div>

            {patients.length === 0 ? (
              <EmptyState icon={Users} title="No patients in the system" message="Add a patient or ask caregivers to register — you'll see everyone here." action={() => modals.openPatientForm(null)} actionLabel="Add patient" />
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Patient</th>
                      <th>Status</th>
                      <th>Latest reading</th>
                      <th>Readings</th>
                      <th>Meds</th>
                      <th className="ta-r">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {patients.map((p) => {
                      const st = patientStatus(p);
                      const latest = p.latestReading;
                      const lm = latest ? readingMeta(latest.type) : null;
                      const lu = latest ? urgencyMeta(latest.urgency) : null;
                      return (
                        <tr key={p._id} onClick={() => modals.setDetailPatient(p)} style={{ cursor: 'pointer' }}>
                          <td>
                            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                              <Avatar name={`${p.firstName} ${p.lastName}`} size={34} />
                              <div>
                                <div className="fw-700">{p.firstName} {p.lastName}</div>
                                <div className="text-xs text-3">{p.age} yrs · {p.gender}{p.bloodType ? ` · ${p.bloodType}` : ''}</div>
                              </div>
                            </div>
                          </td>
                          <td><span className={`status-pill ${st.cls}`}><span className="dot" /> {st.label}</span></td>
                          <td>
                            {latest && lm && lu ? (
                              <>
                                <div className="fw-600">{lm.label}</div>
                                <div className="text-xs text-3">{Object.values(latest.values || {}).join(' / ')} {lm.unit} · {timeAgo(latest.createdAt)}</div>
                              </>
                            ) : (
                              <span className="text-xs text-3">No readings yet</span>
                            )}
                          </td>
                          <td>{p.readingCount}</td>
                          <td>{p.medCount}</td>
                          <td className="ta-r" onClick={(e) => e.stopPropagation()}>
                            <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                              <Button variant="ghost" size="sm" onClick={() => modals.setDetailPatient(p)}><Eye size={14} /></Button>
                              <Button variant="ghost" size="sm" onClick={() => navigate(`/history?patient=${p._id}`)}><Activity size={14} /></Button>
                              <Button variant="ghost" size="sm" onClick={() => modals.openAnalyze(p._id)}><Camera size={14} /></Button>
                              <Button variant="ghost" size="sm" onClick={() => messagePatient(p)}><Mail size={14} /></Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {modals.modals}
    </PageLayout>
  );
}
