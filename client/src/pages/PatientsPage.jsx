import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { Users, Search, X, Camera, Pill, Activity, Eye, Pencil, Trash2, UserPlus, Mail } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageLayout from '../components/PageLayout.jsx';
import Button from '../components/ui/Button.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { DashboardSkeleton } from '../components/ui/Skeleton.jsx';
import useModals from '../hooks/useModals.jsx';
import { patientStatus } from './DoctorHome.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import api from '../api/client.js';
import { readingMeta, urgencyMeta, timeAgo, errorMessage } from '../utils/format.js';

export default function PatientsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [patientFilter, setPatientFilter] = useState('all');
  const searchRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/dashboard');
      setData(res.data);
    } catch (err) {
      showToast(errorMessage(err, 'Failed to load patients'), 'error');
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
  const modals = useModals({ patients, onChanged: load });

  const isDoctor = user?.role === 'doctor' || user?.role === 'healthcare_provider';

  const filteredPatients = useMemo(() => {
    let list = patients;
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter((p) => `${p.firstName} ${p.lastName}`.toLowerCase().includes(q));
    }
    switch (patientFilter) {
      case 'high-risk':
        return list.filter((p) => ['warning', 'critical'].includes(patientStatus(p).cls));
      case 'recent':
        return [...list].sort((a, b) => (b.latestReading ? new Date(b.latestReading.createdAt) : 0) - (a.latestReading ? new Date(a.latestReading.createdAt) : 0));
      default:
        return list;
    }
  }, [patients, query, patientFilter]);

  const onNavigate = (item) => {
    if (item.id === 'dashboard') navigate('/');
    else if (item.id === 'history') navigate('/history');
    else if (item.id === 'medications') navigate('/medications');
    else if (item.id === 'alerts') navigate('/alerts');
    else if (item.id === 'profile') navigate('/profile');
    else if (item.id === 'nearby') modals.openNearby();
    else if (item.id === 'patients') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const messagePatient = (p) => {
    if (p.email) window.location.href = `mailto:${p.email}`;
    else showToast('No contact email available', 'warning');
  };

  return (
    <PageLayout
      active="patients"
      onNavigate={onNavigate}
      stats={stats}
      title={isDoctor ? 'All patients' : 'My wards'}
      subtitle={
        <span>
          <span>{patients.length} patient{patients.length === 1 ? '' : 's'} under your care</span>
          <span style={{ color: 'var(--text-3)' }}> · </span>
          <span><b style={{ color: 'var(--danger)' }}>{patients.filter((p) => patientStatus(p).cls === 'critical').length} critical</b></span>
        </span>
      }
      search={{ value: query, onChange: setQuery, results: filteredPatients.slice(0, 5), open: searchOpen, setOpen: setSearchOpen, onSelect: (p) => modals.setDetailPatient(p) }}
      onAnalyze={() => modals.openAnalyze(null)}
      showAnalyze
    >
      {!data ? (
        <DashboardSkeleton />
      ) : (
        <div className="card card-pad">
          <div className="section-title">
            <span className="lead"><Users size={18} /> {isDoctor ? 'All patients' : 'People you care for'}</span>
            <Button variant="primary" size="sm" icon={UserPlus} onClick={() => modals.openPatientForm(null)}>Add patient</Button>
          </div>

          <div className="patient-toolbar">
            <div className="filter-chips">
              {[['all', 'All'], ['recent', 'Recent'], ['high-risk', 'High risk']].map(([v, label]) => (
                <button key={v} className={`filter-chip ${patientFilter === v ? 'active' : ''}`} onClick={() => setPatientFilter(v)}>{label}</button>
              ))}
            </div>
            {query && <Button variant="ghost" size="sm" icon={X} onClick={() => setQuery('')}>Clear search</Button>}
          </div>

          {patients.length === 0 ? (
            <EmptyState
              icon={UserPlus}
              title={isDoctor ? 'No patients in the system yet' : 'No wards yet'}
              message={isDoctor ? 'Add a patient or wait for registrations — everyone appears here.' : 'Add the people you care for to start tracking their health.'}
              action={() => modals.openPatientForm(null)}
              actionLabel="Add patient"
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
                  <div className={`patient-card status-${st.cls}`} key={p._id} onClick={() => modals.setDetailPatient(p)}>
                    <div className="patient-card-head">
                      <Avatar name={`${p.firstName} ${p.lastName}`} size={46} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="pc-name">{p.firstName} {p.lastName}</div>
                        <div className="pc-sub"><span>{p.age} yrs · {p.gender}</span>{p.bloodType && <span> · {p.bloodType}</span>}</div>
                      </div>
                      <span className={`status-pill ${st.cls}`}><span className="dot" /> {st.label}</span>
                    </div>

                    <div className="pc-meta">
                      <span><Camera size={14} /> {p.readingCount} readings</span>
                      <span><Pill size={14} /> {p.medCount} meds</span>
                      {p.chronicConditions && <span><Activity size={14} /> {p.chronicConditions}</span>}
                    </div>

                    {latest && lm && lu ? (
                      <div className="pc-latest" style={{ borderLeftColor: lu.color }}>
                        <div className="lbl">{lm.label} · {lu.label}</div>
                        <div className="val">{Object.values(latest.values || {}).join(' / ')} <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-3)' }}>{lm.unit}</span></div>
                      </div>
                    ) : (
                      <div className="pc-latest" style={{ borderLeftColor: 'var(--text-3)' }}>
                        <div className="lbl">No readings yet</div>
                        <div className="val" style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-2)' }}>Take a photo to begin</div>
                      </div>
                    )}

                    <div className="pc-actions" onClick={(e) => e.stopPropagation()}>
                      <Button variant="ghost" size="sm" onClick={() => modals.setDetailPatient(p)}><Eye size={14} /> View</Button>
                      <Button variant="ghost" size="sm" onClick={() => modals.openPatientForm(p)}><Pencil size={14} /> Edit</Button>
                      <Button variant="ghost" size="sm" onClick={() => modals.openAnalyze(p._id)}><Camera size={14} /> Analyze</Button>
                      <Button variant="ghost" size="sm" onClick={() => messagePatient(p)}><Mail size={14} /></Button>
                      <Button variant="ghost" size="sm" onClick={() => modals.setDeletingPatient(p)}><Trash2 size={14} style={{ color: 'var(--danger)' }} /></Button>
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
