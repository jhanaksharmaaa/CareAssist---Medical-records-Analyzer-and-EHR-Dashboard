import { useEffect, useState, useCallback, useMemo } from 'react';
import {
  HeartPulse, Activity, Droplet, Heart, Wind, Thermometer, Camera,
  Pill, Clock, MapPin, ChevronRight, TriangleAlert, History as HistoryIcon,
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

const TYPE_ICONS = {
  blood_pressure: HeartPulse,
  blood_sugar: Droplet,
  heart_rate: Heart,
  oxygen_saturation: Wind,
  temperature: Thermometer,
};

export default function PatientHome() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [active, setActive] = useState('home');

  const load = useCallback(async () => {
    try {
      const res = await api.get('/dashboard');
      setData(res.data);
    } catch (err) {
      showToast(errorMessage(err, 'Failed to load your health data'), 'error');
    }
  }, [showToast]);

  useEffect(() => {
    load();
    const refresh = () => load();
    window.addEventListener('careassist-refresh', refresh);
    return () => window.removeEventListener('careassist-refresh', refresh);
  }, [load]);

  const patients = data?.patients || [];
  const me = patients[0] || null;
  const stats = data?.stats || {};
  const alerts = data?.alerts || [];
  const reminders = data?.reminders || [];
  const medSchedule = (data?.medSchedule || []).filter((m) => m.isActive);
  const latest = me?.latestReading || null;

  const modals = useModals({ patients, onChanged: load, allowCreate: false, allowDelete: false });

  const onNavigate = (item) => {
    if (item.id === 'history') navigate('/history');
    else if (item.id === 'medications') navigate('/medications');
    else if (item.id === 'profile') navigate('/profile');
    else if (item.id === 'home') window.scrollTo({ top: 0, behavior: 'smooth' });
    else if (item.id === 'nearby') modals.openNearby();
  };

  const today = useMemo(
    () => new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }),
    []
  );

  const latestByType = useMemo(() => {
    const map = {};
    patients.forEach((p) => {
      if (p.latestReading) map[p.latestReading.type] = p.latestReading;
    });
    return map;
  }, [patients]);

  const upcoming = reminders.filter((r) => !r.overdue).slice(0, 4);

  return (
    <PageLayout
      active={active}
      onNavigate={onNavigate}
      stats={stats}
      title={`Hello, ${user?.firstName || 'there'} 👋`}
      subtitle={
        <span>
          <span>{today}</span>
          <span style={{ color: 'var(--text-3)' }}> · </span>
          <span>
            {alerts.length > 0
              ? <b style={{ color: 'var(--danger)' }}>{alerts.length} readings need attention</b>
              : 'Your health looks stable today'}
          </span>
        </span>
      }
      onAnalyze={() => modals.openAnalyze(me?._id)}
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
                <h4>Your recent reading needs urgent attention</h4>
                <p>One of your readings was marked URGENT. Please seek medical care immediately and review your history.</p>
              </div>
              <Button variant="secondary" size="sm" onClick={() => navigate('/history')}>
                View history <ChevronRight size={14} />
              </Button>
            </div>
          )}

          {/* Quick actions */}
          <div className="stat-grid mb-24">
            <div className="stat-card action-card" onClick={() => modals.openAnalyze(me?._id)} role="button" tabIndex={0}>
              <div className="stat-icon blue"><Camera size={22} /></div>
              <div className="stat-info">
                <div className="stat-label">Scan a reading</div>
                <div className="stat-value" style={{ fontSize: 15 }}>Photo → numbers</div>
                <span className="stat-trend up">Tap to analyze your device</span>
              </div>
            </div>
            <div className="stat-card action-card" onClick={() => navigate('/history')} role="button" tabIndex={0}>
              <div className="stat-icon teal"><HistoryIcon size={22} /></div>
              <div className="stat-info">
                <div className="stat-label">My history</div>
                <div className="stat-value" style={{ fontSize: 15 }}>{stats.totalReadings} readings</div>
                <span className="stat-trend up">Timeline &amp; trends</span>
              </div>
            </div>
            <div className="stat-card action-card" onClick={() => navigate('/medications')} role="button" tabIndex={0}>
              <div className="stat-icon violet"><Pill size={22} /></div>
              <div className="stat-info">
                <div className="stat-label">Medications</div>
                <div className="stat-value" style={{ fontSize: 15 }}>{stats.totalMedications} active</div>
                <span className="stat-trend up">Reminders &amp; schedule</span>
              </div>
            </div>
            <div className="stat-card action-card" onClick={() => modals.openNearby()} role="button" tabIndex={0}>
              <div className="stat-icon green"><MapPin size={22} /></div>
              <div className="stat-info">
                <div className="stat-label">Find care near me</div>
                <div className="stat-value" style={{ fontSize: 15 }}>Hospitals · clinics</div>
                <span className="stat-trend up">Maps &amp; distances</span>
              </div>
            </div>
          </div>

          <div className="grid grid-2 gap-16 mb-24" style={{ gridTemplateColumns: '1.3fr 1fr' }}>
            {/* Latest vitals */}
            <div className="card card-pad">
              <div className="section-title">
                <span className="lead"><Activity size={18} /> Latest readings</span>
                <Button variant="ghost" size="sm" onClick={() => navigate('/history')}>Full history <ChevronRight size={14} /></Button>
              </div>
              {Object.keys(latestByType).length === 0 ? (
                <EmptyState
                  small
                  icon={Camera}
                  title="No readings yet"
                  message="Scan any medical device display to see your numbers here."
                  action={() => modals.openAnalyze(me?._id)}
                  actionLabel="Scan your first reading"
                />
              ) : (
                <div className="vital-grid">
                  {Object.entries(latestByType).map(([type, r]) => {
                    const meta = readingMeta(type);
                    const u = urgencyMeta(r.urgency);
                    const Icon = TYPE_ICONS[type] || Activity;
                    return (
                      <div className="vital-card" key={type} style={{ borderTopColor: u.color }}>
                        <div className="vital-head"><Icon size={16} style={{ color: 'var(--primary)' }} /> {meta.label}</div>
                        <div className="vital-val">
                          {Object.values(r.values || {}).join(' / ')}
                          <span className="vital-unit">{r.unit}</span>
                        </div>
                        <div className="vital-foot">
                          <span className={`badge badge-${u.cls}`}>{u.label}</span>
                          <span className="text-xs text-3">{timeAgo(r.createdAt)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Reminders */}
            <div className="card card-pad">
              <div className="section-title">
                <span className="lead"><Pill size={18} /> Medicine reminders</span>
                {upcoming.length > 0 && <span className="badge badge-caution">{upcoming.length} upcoming</span>}
              </div>
              {reminders.length === 0 && medSchedule.length === 0 ? (
                <EmptyState small icon={Pill} title="No medications yet" message="Medicines you add will show dose reminders here." />
              ) : upcoming.length === 0 ? (
                <EmptyState small icon={Clock} title="All caught up" message="No medicines are due right now. Good job staying on schedule!" />
              ) : (
                <div className="reminder-timeline">
                  {upcoming.map((r) => (
                    <div className="rt-item" key={`${r.medicationId}-${r.time}`}>
                      <div className="rt-time">{r.time}</div>
                      <div className="rt-dot due"><Clock /></div>
                      <div className="rt-content">
                        <div className="rt-name">
                          {r.medicationName}
                          <span className="rt-sub">{r.dosage}</span>
                        </div>
                        {r.instructions && <div className="rt-meta"><Pill size={12} /> {r.instructions}</div>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Medications list */}
          <div className="card card-pad mb-24">
            <div className="section-title">
              <span className="lead"><Pill size={18} /> My medications</span>
              <Button variant="secondary" size="sm" icon={Pill} onClick={() => navigate('/medications')}>Manage</Button>
            </div>
            {medSchedule.length === 0 ? (
              <EmptyState small icon={Pill} title="No active medications" message="Add medications to build your schedule and reminders." />
            ) : (
              <div>
                {medSchedule.map((m) => (
                  <div className="med-row" key={m.id}>
                    <div className="med-icon"><Pill size={18} /></div>
                    <div className="med-body">
                      <div className="med-name">{m.name} <span className="text-3" style={{ fontWeight: 500 }}>· {m.dosage}</span></div>
                      <div className="med-meta"><Clock size={13} /> {m.frequency}{m.times.length > 0 && ` · ${m.times.join(', ')}`}</div>
                      {m.instructions && <div className="text-xs text-3 mt-8">{m.instructions}</div>}
                    </div>
                    <span className="badge badge-normal">Active</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Profile strip */}
          {me && (
            <div className="card card-pad">
              <div className="section-title">
                <span className="lead"><HeartPulse size={18} /> About you</span>
                <Button variant="ghost" size="sm" onClick={() => navigate('/profile')}>Edit profile <ChevronRight size={14} /></Button>
              </div>
              <div className="flex items-center gap-16">
                <Avatar name={`${me.firstName} ${me.lastName}`} size={54} />
                <div style={{ flex: 1 }}>
                  <h3 className="fw-800" style={{ fontSize: 18 }}>{me.firstName} {me.lastName}</h3>
                  <p className="text-sm text-2">
                    {me.age} yrs · {me.gender}{me.bloodType ? ` · ${me.bloodType}` : ''}
                    {me.chronicConditions ? ` · ${me.chronicConditions}` : ''}
                  </p>
                </div>
                <span className="status-pill healthy"><span className="dot" /> Active profile</span>
              </div>
            </div>
          )}
        </>
      )}

      {modals.modals}
    </PageLayout>
  );
}
