import { useEffect, useState, useCallback } from 'react';
import { TriangleAlert, Activity, Clock, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageLayout from '../components/PageLayout.jsx';
import Button from '../components/ui/Button.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { DashboardSkeleton } from '../components/ui/Skeleton.jsx';
import useModals from '../hooks/useModals.jsx';
import { useToast } from '../context/ToastContext.jsx';
import api from '../api/client.js';
import { readingMeta, urgencyMeta, timeAgo, errorMessage } from '../utils/format.js';

export default function AlertsPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [data, setData] = useState(null);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/dashboard');
      setData(res.data);
    } catch (err) {
      showToast(errorMessage(err, 'Failed to load alerts'), 'error');
    }
  }, [showToast]);

  useEffect(() => {
    load();
    const refresh = () => load();
    window.addEventListener('careassist-refresh', refresh);
    return () => window.removeEventListener('careassist-refresh', refresh);
  }, [load]);

  const stats = data?.stats || {};
  const alerts = data?.alerts || [];
  const patients = data?.patients || [];
  const modals = useModals({ patients, onChanged: load });

  const onNavigate = (item) => {
    if (item.id === 'dashboard') navigate('/');
    else if (item.id === 'patients') navigate('/patients');
    else if (item.id === 'history') navigate('/history');
    else if (item.id === 'medications') navigate('/medications');
    else if (item.id === 'profile') navigate('/profile');
    else if (item.id === 'alerts') window.scrollTo({ top: 0, behavior: 'smooth' });
    else if (item.id === 'nearby') modals.openNearby();
  };

  const urgent = alerts.filter((a) => a.urgency === 'urgent');

  return (
    <PageLayout
      active="alerts"
      onNavigate={onNavigate}
      stats={stats}
      title="Active alerts"
      subtitle={
        <span>
          <span>{alerts.length} caution or urgent reading{alerts.length === 1 ? '' : 's'}</span>
          <span style={{ color: 'var(--text-3)' }}> · </span>
          <span>{urgent.length > 0 ? <b style={{ color: 'var(--danger)' }}>{urgent.length} require immediate attention</b> : 'No urgent cases'}</span>
        </span>
      }
      onAnalyze={() => modals.openAnalyze(null)}
      showAnalyze
    >
      {!data ? (
        <DashboardSkeleton />
      ) : (
        <div className="card card-pad">
          <div className="section-title">
            <span className="lead"><TriangleAlert size={18} /> Alerts feed</span>
            {alerts.length > 0 && <span className="badge badge-urgent">{alerts.length}</span>}
          </div>

          {alerts.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="No active alerts"
              message="Readings marked caution or urgent will appear here so nothing is missed."
            />
          ) : (
            <div className="alert-list">
              {alerts.map((a) => {
                const meta = readingMeta(a.type);
                const u = urgencyMeta(a.urgency);
                return (
                  <div className="alert-row" key={a.id}>
                    <div className="alert-indicator" style={{ background: u.color }} />
                    <div className="alert-body">
                      <div className="alert-top">
                        <span className="alert-title">
                          <Activity size={15} style={{ color: 'var(--primary)' }} /> {a.patientName} · {meta.label}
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
                        <span className="alert-time"><Clock size={11} /> {timeAgo(a.takenAt)}</span>
                        <Button variant="ghost" size="sm" style={{ marginLeft: 'auto' }} onClick={() => modals.setDetailPatient(patients.find((p) => p._id === a.patientId))}>
                          View patient <ChevronRight size={13} />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {modals.modals}
    </PageLayout>
  );
}
