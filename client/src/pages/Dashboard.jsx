import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users, Camera, Pill, TriangleAlert, Bell, Menu, Search,
  Clock, Activity, ChevronRight, HeartPulse, ShieldCheck,
  UserPlus, X, Mail, Eye, Pencil, Trash2,
} from 'lucide-react';
import Sidebar from '../components/Sidebar.jsx';
import TrendChart from '../components/TrendChart.jsx';
import AnalyzeModal from '../components/AnalyzeModal.jsx';
import ResultsModal from '../components/ResultsModal.jsx';
import PatientFormModal from '../components/PatientFormModal.jsx';
import PatientDetailModal from '../components/PatientDetailModal.jsx';
import MedicationModal from '../components/MedicationModal.jsx';
import NearbyCareModal from '../components/NearbyCareModal.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import { DashboardSkeleton } from '../components/ui/Skeleton.jsx';
import Button from '../components/ui/Button.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import api from '../api/client.js';
import {
  readingMeta, urgencyMeta, formatDateTime, timeAgo, errorMessage,
} from '../utils/format.js';

const READING_ICONS = { blood_pressure: HeartPulse, blood_sugar: Activity, heart_rate: Activity, oxygen_saturation: Activity, temperature: Activity };

function patientStatus(p) {
  if (!p.latestReading) return { cls: 'neutral', label: 'No reading yet', tone: 'neutral' };
  const u = p.latestReading.urgency;
  if (u === 'urgent') return { cls: 'critical', label: 'Critical', tone: 'urgent' };
  if (u === 'caution') return { cls: 'warning', label: 'Warning', tone: 'caution' };
  if (u === 'monitor') return { cls: 'info', label: 'Monitor', tone: 'monitor' };
  return { cls: 'healthy', label: 'Healthy', tone: 'normal' };
}

function buildReminderTimeline(reminders, medSchedule) {
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const entries = [];
  const keySet = new Set();

  reminders.forEach((r) => {
    const key = `${r.medicationId}-${r.time}`;
    keySet.add(key);
    const [h, m] = (r.time || '').split(':').map(Number);
    entries.push({
      key,
      time: r.time || 'now',
      minutes: isNaN(h) ? -1 : h * 60 + m,
      name: r.medicationName,
      sub: `${r.patientName} · ${r.dosage}`,
      meta: r.instructions,
      status: r.overdue ? 'overdue' : 'due',
      statusLabel: r.overdue ? `Overdue · ${r.minutesLate} min` : 'Due now',
    });
  });

  medSchedule.forEach((m) => {
    if (!m.isActive) return;
    (m.times || []).forEach((t) => {
      if (!t || t.toUpperCase() === 'PRN') return;
      const key = `${m.id}-${t}`;
      if (keySet.has(key)) return;
      const [h, mm] = t.split(':').map(Number);
      if (isNaN(h)) return;
      const mins = h * 60 + mm;
      if (mins > nowMin && mins - nowMin <= 600) {
        keySet.add(key);
        entries.push({
          key, time: t, minutes: mins, name: m.name,
          sub: `${m.patientName} · ${m.dosage}`,
          meta: m.instructions,
          status: 'upcoming',
          statusLabel: 'Upcoming',
        });
      }
    });
  });

  entries.sort((a, b) => a.minutes - b.minutes);
  return entries.slice(0, 8);
}

export default function Dashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [activeView, setActiveView] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [patientFilter, setPatientFilter] = useState('all');
  const [trendDays, setTrendDays] = useState(30);

  const [showAnalyze, setShowAnalyze] = useState(false);
  const [analyzePatientId, setAnalyzePatientId] = useState(null);
  const [result, setResult] = useState(null);
  const [showPatientForm, setShowPatientForm] = useState(false);
  const [editingPatient, setEditingPatient] = useState(null);
  const [detailPatient, setDetailPatient] = useState(null);
  const [medPatientId, setMedPatientId] = useState(null);
  const [showNearby, setShowNearby] = useState(false);
  const [trendPatient, setTrendPatient] = useState(null);
  const [deletingPatient, setDeletingPatient] = useState(null);

  const searchRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/dashboard');
      setData(res.data);
    } catch (err) {
      showToast(errorMessage(err, 'Failed to load dashboard'), 'error');
    }
  }, [showToast]);

  useEffect(() => {
    load();
    const refresh = () => load();
    window.addEventListener('careassist-refresh', refresh);
    return () => window.removeEventListener('careassist-refresh', refresh);
  }, [load]);

  useEffect(() => {
    const onClick = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const stats = data?.stats || {};
  const patients = data?.patients || [];
  const alerts = data?.alerts || [];
  const reminders = data?.reminders || [];
  const medSchedule = data?.medSchedule || [];

  const today = useMemo(() => {
    return new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  }, []);

  const stableCount = patients.filter((p) => patientStatus(p).cls === 'healthy').length;
  const riskCount = patients.filter((p) => ['warning', 'critical'].includes(patientStatus(p).cls)).length;
  const activeMeds = medSchedule.filter((m) => m.isActive).length;
  const newestReading = useMemo(() => {
    let best = null;
    patients.forEach((p) => {
      if (p.latestReading && (!best || new Date(p.latestReading.createdAt) > new Date(best.createdAt))) {
        best = p.latestReading;
      }
    });
    return best;
  }, [patients]);

  const statCards = [
    { key: 'totalPatients', label: 'Patients', icon: Users, tone: 'blue', value: stats.totalPatients ?? 0, trend: riskCount > 0 ? { cls: 'down', text: `${riskCount} need attention` } : { cls: 'up', text: `${stableCount} stable` } },
    { key: 'totalReadings', label: 'Readings captured', icon: Camera, tone: 'teal', value: stats.totalReadings ?? 0, trend: newestReading ? { cls: 'up', text: `Newest ${timeAgo(newestReading.createdAt)}` } : { cls: 'flat', text: 'No readings yet' } },
    { key: 'totalMedications', label: 'Medications', icon: Pill, tone: 'violet', value: stats.totalMedications ?? 0, trend: { cls: 'flat', text: `${activeMeds} active schedules` } },
    { key: 'activeAlerts', label: 'Active alerts', icon: TriangleAlert, tone: stats.activeAlerts > 0 ? 'red' : 'green', value: stats.activeAlerts ?? 0, trend: stats.urgentAlerts > 0 ? { cls: 'down', text: `${stats.urgentAlerts} urgent` } : { cls: 'up', text: 'All clear' } },
  ];

  const filteredPatients = useMemo(() => {
    let list = patients;
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter((p) => `${p.firstName} ${p.lastName}`.toLowerCase().includes(q));
    }
    switch (patientFilter) {
      case 'high-risk':
        return list.filter((p) => ['warning', 'critical'].includes(patientStatus(p).cls));
      case 'active':
        return list.filter((p) => p.latestReading && timeAgo(p.latestReading.createdAt) !== '');
      case 'recent':
        return [...list].sort((a, b) => (b.latestReading ? new Date(b.latestReading.createdAt) : 0) - (a.latestReading ? new Date(a.latestReading.createdAt) : 0));
      default:
        return list;
    }
  }, [patients, query, patientFilter]);

  const searchResults = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    return patients.filter((p) => `${p.firstName} ${p.lastName}`.toLowerCase().includes(q)).slice(0, 5);
  }, [patients, query]);

  const timeline = buildReminderTimeline(reminders, medSchedule);

  const handleNavigate = (item) => {
    const id = typeof item === 'string' ? item : item?.id;
    setActiveView(id);
    if (id === 'nearby') {
      setShowNearby(true);
      return;
    }
    if (id === 'history') return navigate('/history');
    if (id === 'profile') return navigate('/profile');
    if (id === 'patients') return navigate('/patients');
    if (id === 'medications') return navigate('/medications');
    if (id === 'alerts') return navigate('/alerts');
    if (id === 'dashboard') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(`section-${id}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const openAnalyze = (patientId) => {
    setAnalyzePatientId(patientId || null);
    setShowAnalyze(true);
  };

  const onAnalyzed = (res) => {
    setShowAnalyze(false);
    setResult(res);
    load();
  };

  const openPatientForm = (patient) => {
    setEditingPatient(patient || null);
    setShowPatientForm(true);
  };

  const confirmDelete = async () => {
    if (!deletingPatient) return;
    try {
      await api.delete(`/patients/${deletingPatient._id}`);
      showToast('Patient deleted', 'success');
      setDeletingPatient(null);
      load();
    } catch (err) {
      showToast(errorMessage(err, 'Failed to delete patient'), 'error');
    }
  };

  const messagePatient = (p) => {
    const email = p.email || p.primaryDoctor?.email;
    if (email) window.location.href = `mailto:${email}`;
    else showToast('No contact email available for this patient', 'warning');
  };

  return (
    <div className="app-shell">
      <Sidebar
        active={activeView}
        onNavigate={handleNavigate}
        stats={stats}
        open={sidebarOpen}
        onCloseMobile={() => setSidebarOpen(false)}
      />

      <main className="main">
        <div className="main-inner">
          {/* Topbar */}
          <header className="topbar">
            <Button variant="ghost" size="icon" className="hamburger" onClick={() => setSidebarOpen(true)} aria-label="Open navigation">
              <Menu />
            </Button>
            <div>
              <h1>{user?.firstName ? `Good day, ${user.firstName}` : 'Dashboard'}</h1>
              <div className="greet-sub">
                <span>{today}</span>
                <span style={{ color: 'var(--text-3)' }}>·</span>
                <span>
                  {stats.activeAlerts > 0
                    ? <><b style={{ color: 'var(--danger)' }}>{stats.activeAlerts} alerts</b> need attention</>
                    : 'Everything looks healthy today'}
                </span>
              </div>
            </div>

            <div className="topbar-search" ref={searchRef}>
              <Search size={16} aria-hidden="true" />
              <input
                type="text"
                placeholder="Search patients…"
                aria-label="Search patients"
                value={query}
                onChange={(e) => { setQuery(e.target.value); setSearchOpen(true); }}
                onFocus={() => setSearchOpen(true)}
              />
              {searchOpen && searchResults.length > 0 && (
                <div className="card" style={{ position: 'absolute', top: 52, right: 0, left: 0, zIndex: 50, padding: 8, borderRadius: 14, boxShadow: 'var(--shadow-xl)' }}>
                  {searchResults.map((p) => (
                    <button
                      key={p._id}
                      className="nav-item"
                      style={{ width: '100%', background: 'none', border: 'none', textAlign: 'left' }}
                      onClick={() => { setDetailPatient(p); setSearchOpen(false); }}
                    >
                      <Avatar name={`${p.firstName} ${p.lastName}`} size={28} />
                      <span style={{ fontSize: 13.5 }}>{p.firstName} {p.lastName}</span>
                      <ChevronRight size={14} style={{ marginLeft: 'auto', color: 'var(--text-3)' }} />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="topbar-actions">
              <Button
                variant="secondary"
                size="icon"
                aria-label="View active alerts"
                onClick={() => document.getElementById('section-alerts')?.scrollIntoView({ behavior: 'smooth' })}
                style={{ position: 'relative' }}
              >
                <Bell size={18} />
                {stats.activeAlerts > 0 && (
                  <span style={{ position: 'absolute', top: -4, right: -4, minWidth: 18, height: 18, borderRadius: 9, background: 'var(--danger)', color: '#fff', fontSize: 10, fontWeight: 700, display: 'grid', placeItems: 'center', padding: '0 4px' }}>
                    {stats.activeAlerts}
                  </span>
                )}
              </Button>
              <button
                className="btn btn-ghost"
                style={{ padding: 4, borderRadius: 999 }}
                onClick={() => document.getElementById('section-dashboard')?.scrollIntoView({ behavior: 'smooth' })}
                aria-label="Your profile"
              >
                <Avatar name={user?.fullName || 'User'} size={38} />
              </button>
              <Button variant="primary" onClick={() => openAnalyze(null)} icon={Camera} className="hide-sm">
                Analyze reading
              </Button>
            </div>
          </header>

          {/* Urgent banner */}
          {stats.criticalAlert && (
            <div className="urgency-banner urgent mb-24 animate-up">
              <div className="urgency-icon"><TriangleAlert size={22} /></div>
              <div style={{ flex: 1 }}>
                <h4>Urgent reading requires attention</h4>
                <p>One or more readings are marked URGENT. Review the alerts below and seek care immediately if symptoms persist.</p>
              </div>
              <Button variant="secondary" size="sm" onClick={() => document.getElementById('section-alerts')?.scrollIntoView({ behavior: 'smooth' })}>
                Review alerts <ChevronRight size={14} />
              </Button>
            </div>
          )}

          {!data ? (
            <DashboardSkeleton />
          ) : (
            <>
              {/* Stat grid */}
              <div className="stat-grid">
                {statCards.map((c) => (
                  <div className="stat-card" key={c.key}>
                    <div className={`stat-icon ${c.tone}`}><c.icon size={22} aria-hidden="true" /></div>
                    <div className="stat-info">
                      <div className="stat-label">{c.label}</div>
                      <div className="stat-value">{c.value}</div>
                      <span className={`stat-trend ${c.trend.cls}`}>
                        {c.trend.cls === 'up' ? '✓' : c.trend.cls === 'down' ? '!' : '·'} {c.trend.text}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Alerts + Reminders */}
              <div className="grid grid-2 gap-16 mb-24" style={{ gridTemplateColumns: '1.3fr 1fr' }}>
                <div className="card card-pad" id="section-alerts">
                  <div className="section-title">
                    <span className="lead"><TriangleAlert size={18} /> Active alerts</span>
                    {alerts.length > 0 && <span className="badge badge-urgent">{alerts.length}</span>}
                  </div>
                  {alerts.length === 0 ? (
                    <EmptyState
                      small
                      icon={HeartPulse}
                      title="Everything looks healthy today."
                      message="No caution or urgent readings right now. Keep monitoring as usual."
                    />
                  ) : (
                    <div className="alert-list">
                      {alerts.map((a) => {
                        const meta = readingMeta(a.type);
                        const u = urgencyMeta(a.urgency);
                        const Icon = READING_ICONS[a.type] || Activity;
                        return (
                          <div className="alert-row" key={a.id}>
                            <div className="alert-indicator" style={{ background: u.color }} />
                            <div className="alert-body">
                              <div className="alert-top">
                                <span className="alert-title">
                                  <Icon size={15} style={{ color: 'var(--primary)' }} />
                                  {a.patientName}
                                </span>
                                <span className={`badge badge-${u.cls}`}>{a.status}</span>
                              </div>
                              <div className="alert-values">
                                {Object.entries(a.values || {}).map(([k, v]) => (
                                  <span key={k}><b>{k.replace(/([A-Z])/g, ' $1')}:</b> {v}</span>
                                ))}
                              </div>
                              {a.careRequired && (
                                <div className="alert-care" style={{ color: u.color }}>
                                  <TriangleAlert size={12} /> {a.careRequired}
                                </div>
                              )}
                              <div className="alert-actions">
                                <span className="alert-time">{timeAgo(a.takenAt)}</span>
                                <Button variant="ghost" size="sm" style={{ marginLeft: 'auto' }} onClick={() => setDetailPatient(patients.find((p) => p._id === a.patientId))}>
                                  View
                                </Button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="card card-pad" id="section-medications">
                  <div className="section-title">
                    <span className="lead"><Pill size={18} /> Medicine reminders</span>
                    {timeline.length > 0 && <span className="badge badge-caution">{timeline.length} scheduled</span>}
                  </div>
                  {timeline.length === 0 ? (
                    <EmptyState
                      small
                      icon={Pill}
                      title="No medications due"
                      message="Reminders for scheduled medicines will appear here as a timeline."
                    />
                  ) : (
                    <div className="reminder-timeline">
                      {timeline.map((r) => (
                        <div className="rt-item" key={r.key}>
                          <div className="rt-time">{r.time}</div>
                          <div className={`rt-dot ${r.status}`}>
                            {r.status === 'upcoming' ? <Clock /> : r.status === 'due' ? <Bell /> : <TriangleAlert />}
                          </div>
                          <div className="rt-content">
                            <div className="rt-name">
                              {r.name} <span className="rt-sub">{r.sub}</span>
                              <span className={`badge ${r.status === 'overdue' ? 'badge-urgent' : r.status === 'due' ? 'badge-caution' : 'badge-monitor'}`}>
                                {r.statusLabel}
                              </span>
                            </div>
                            {r.meta && <div className="rt-meta"><Pill size={12} /> {r.meta}</div>}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Patients */}
              <div className="card card-pad mb-24" id="section-patients">
                <div className="section-title">
                  <span className="lead"><Users size={18} /> Patients</span>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <span className="hint hide-sm">{filteredPatients.length} of {patients.length}</span>
                    <Button variant="primary" size="sm" icon={UserPlus} onClick={() => openPatientForm(null)}>
                      Add patient
                    </Button>
                  </div>
                </div>

                <div className="patient-toolbar">
                  <div className="filter-chips">
                    {[['all', 'All'], ['recent', 'Recent'], ['high-risk', 'High risk'], ['active', 'Active']].map(([v, label]) => (
                      <button key={v} className={`filter-chip ${patientFilter === v ? 'active' : ''}`} onClick={() => setPatientFilter(v)}>
                        {label}
                      </button>
                    ))}
                  </div>
                  {query && (
                    <Button variant="ghost" size="sm" icon={X} onClick={() => setQuery('')}>
                      Clear search
                    </Button>
                  )}
                </div>

                {patients.length === 0 ? (
                  <EmptyState
                    icon={UserPlus}
                    title="No patients yet"
                    message="Add a patient to start tracking their readings, medications and alerts."
                    action={() => openPatientForm(null)}
                    actionLabel="Add your first patient"
                  />
                ) : filteredPatients.length === 0 ? (
                  <EmptyState icon={Search} title="No matches" message="No patients match your search or filter." />
                ) : (
                  <div className="patient-grid">
                    {filteredPatients.map((p) => {
                      const st = patientStatus(p);
                      const latest = p.latestReading;
                      const lm = latest ? readingMeta(latest.type) : null;
                      const lu = latest ? urgencyMeta(latest.urgency) : null;
                      return (
                        <div className={`patient-card status-${st.cls}`} key={p._id} onClick={() => setDetailPatient(p)}>
                          <div className="patient-card-head">
                            <Avatar name={`${p.firstName} ${p.lastName}`} size={46} />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div className="pc-name">{p.firstName} {p.lastName}</div>
                              <div className="pc-sub">
                                <span>{p.age} yrs · {p.gender}</span>
                                {p.bloodType && <span>· {p.bloodType}</span>}
                              </div>
                            </div>
                            <span className={`status-pill ${st.cls}`}>
                              <span className="dot" /> {st.label}
                            </span>
                          </div>

                          <div className="pc-meta">
                            <span><Camera size={14} /> {p.readingCount} readings</span>
                            <span><Pill size={14} /> {p.medCount} meds</span>
                            {p.chronicConditions && <span><Activity size={14} /> {p.chronicConditions}</span>}
                          </div>

                          {latest && lm && lu ? (
                            <div className="pc-latest" style={{ borderLeftColor: lu.color }}>
                              <div className="lbl"><lm.icon size={12} /> {lm.label} · {lu.label}</div>
                              <div className="val">
                                {Object.values(latest.values || {}).join(' / ')} <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-3)' }}>{lm.unit}</span>
                              </div>
                            </div>
                          ) : (
                            <div className="pc-latest" style={{ borderLeftColor: 'var(--text-3)' }}>
                              <div className="lbl">No readings yet</div>
                              <div className="val" style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-2)' }}>Take a photo to begin</div>
                            </div>
                          )}

                          <div className="pc-actions" onClick={(e) => e.stopPropagation()}>
                            <Button variant="ghost" size="sm" onClick={() => setDetailPatient(p)}><Eye size={14} /> View</Button>
                            <Button variant="ghost" size="sm" onClick={() => openPatientForm(p)}><Pencil size={14} /> Edit</Button>
                            <Button variant="ghost" size="sm" onClick={() => openAnalyze(p._id)}><Camera size={14} /> Analyze</Button>
                            <Button variant="ghost" size="sm" onClick={() => messagePatient(p)}><Mail size={14} /></Button>
                            <Button variant="ghost" size="sm" onClick={() => setDeletingPatient(p)}><Trash2 size={14} style={{ color: 'var(--danger)' }} /></Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Trends */}
              <div className="card card-pad" id="section-readings">
                <div className="section-title">
                  <span className="lead"><Activity size={18} /> Readings &amp; trends</span>
                  <Button variant="secondary" size="sm" icon={Camera} onClick={() => openAnalyze(null)}>
                    New reading
                  </Button>
                </div>

                {patients.length === 0 ? (
                  <EmptyState icon={Activity} title="No trends to show" message="Add a patient and capture readings to see health trends here." />
                ) : (
                  <>
                    <div className="patient-toolbar" style={{ marginBottom: 0 }}>
                      <div className="filter-chips">
                        {patients.map((p) => (
                          <button key={p._id} className={`filter-chip ${trendPatient?._id === p._id ? 'active' : ''}`} onClick={() => setTrendPatient(trendPatient?._id === p._id ? null : p)}>
                            {p.firstName} {p.lastName}
                          </button>
                        ))}
                      </div>
                      <div className="spacer" />
                      <div className="filter-chips">
                        {[7, 30, 90, 0].map((d) => (
                          <button key={d} className={`filter-chip ${trendDays === d ? 'active' : ''}`} onClick={() => setTrendDays(d)}>
                            {d === 0 ? 'All' : `${d}d`}
                          </button>
                        ))}
                      </div>
                    </div>
                    {trendPatient ? (
                      <div style={{ marginTop: 18 }}>
                        <TrendChart patientId={trendPatient._id} days={trendDays} />
                      </div>
                    ) : (
                      <div className="empty small" style={{ padding: '30px 14px' }}>
                        <div className="empty-art"><Activity /></div>
                        <h4>Select a patient</h4>
                        <p>Pick a patient above to view their blood pressure, glucose and heart rate trends.</p>
                      </div>
                    )}
                  </>
                )}
              </div>
            </>
          )}

          <footer className="footnote">
            <ShieldCheck />
            CareAssist provides information and is not a substitute for professional medical advice, diagnosis, or treatment. Always consult a qualified healthcare provider.
          </footer>
        </div>
      </main>

      {showAnalyze && (
        <AnalyzeModal
          patients={patients}
          initialPatientId={analyzePatientId}
          onClose={() => { setShowAnalyze(false); setAnalyzePatientId(null); }}
          onResult={onAnalyzed}
        />
      )}
      {result && <ResultsModal result={result} onClose={() => setResult(null)} />}
      {showPatientForm && (
        <PatientFormModal
          patient={editingPatient}
          onClose={() => { setShowPatientForm(false); setEditingPatient(null); }}
        />
      )}
      {detailPatient && (
        <PatientDetailModal
          patient={detailPatient}
          onClose={() => setDetailPatient(null)}
          onEdit={(p) => { setDetailPatient(null); openPatientForm(p); }}
          onAddMedication={(p) => { setMedPatientId(p._id); setDetailPatient(null); }}
          onAnalyze={(p) => { setDetailPatient(null); openAnalyze(p._id); }}
        />
      )}
      {medPatientId && (
        <MedicationModal
          patients={patients}
          initialPatientId={medPatientId}
          onClose={() => setMedPatientId(null)}
          onSaved={load}
        />
      )}
      {showNearby && <NearbyCareModal onClose={() => setShowNearby(false)} />}
      {deletingPatient && (
        <ConfirmDialog
          title="Delete patient?"
          message={`This will permanently remove ${deletingPatient.firstName} ${deletingPatient.lastName} along with all their readings and medications. This action cannot be undone.`}
          confirmLabel="Delete patient"
          onConfirm={confirmDelete}
          onCancel={() => setDeletingPatient(null)}
        />
      )}
    </div>
  );
}
