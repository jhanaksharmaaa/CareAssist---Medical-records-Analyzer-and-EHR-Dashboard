import { useEffect, useState, useCallback } from 'react';
import { Pill, Plus, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageLayout from '../components/PageLayout.jsx';
import Button from '../components/ui/Button.jsx';
import Modal from '../components/ui/Modal.jsx';
import Field from '../components/ui/Field.jsx';
import { DashboardSkeleton } from '../components/ui/Skeleton.jsx';
import { MedicationList } from '../components/MedicationModal.jsx';
import useModals from '../hooks/useModals.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import api from '../api/client.js';
import { errorMessage } from '../utils/format.js';

export default function MedicationsPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [showAdd, setShowAdd] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/dashboard');
      setData(res.data);
    } catch (err) {
      showToast(errorMessage(err, 'Failed to load medications'), 'error');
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
  const medSchedule = data?.medSchedule || [];

  const modals = useModals({ patients, onChanged: load, allowCreate: false, allowDelete: false });

  const onNavigate = (item) => {
    if (item.id === 'home') navigate('/');
    else if (item.id === 'history') navigate('/history');
    else if (item.id === 'patients') navigate('/patients');
    else if (item.id === 'alerts') navigate('/alerts');
    else if (item.id === 'profile') navigate('/profile');
    else if (item.id === 'medications') window.scrollTo({ top: 0, behavior: 'smooth' });
    else if (item.id === 'nearby') modals.openNearby();
  };

  return (
    <PageLayout
      active="medications"
      onNavigate={onNavigate}
      stats={stats}
      title="Medications"
      subtitle={`${medSchedule.filter((m) => m.isActive).length} active medication schedules`}
      onAnalyze={() => modals.openAnalyze(null)}
      showAnalyze
    >
      {!data ? (
        <DashboardSkeleton />
      ) : (
        <>
          <div className="flex gap-8 mb-24">
            <Button variant="primary" icon={Plus} onClick={() => setShowAdd(true)}>Add medication</Button>
          </div>

          <div className="card card-pad">
            <div className="section-title">
              <span className="lead"><Pill size={18} /> Daily schedule</span>
              <span className="badge badge-neutral">{medSchedule.length} total</span>
            </div>
            <MedicationList onClose={() => {}} />
          </div>
        </>
      )}

      {showAdd && (
        <MedicationAddModal
          patients={patients}
          onClose={() => setShowAdd(false)}
          onSaved={() => { setShowAdd(false); load(); }}
        />
      )}

      {modals.modals}
    </PageLayout>
  );
}

const FREQUENCIES = ['Once daily', 'Twice daily', 'Three times daily', 'Four times daily', 'As needed (PRN)', 'Weekly'];
const PRESET_TIMES = ['08:00', '12:00', '14:00', '20:00', '22:00'];

function MedicationAddModal({ patients, onClose, onSaved }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isPatient = user?.role === 'patient';
  const [form, setForm] = useState({
    patientId: isPatient ? patients[0]?._id || '' : patients[0]?._id || '',
    name: '', dosage: '', frequency: 'Once daily', times: '',
    instructions: '', startDate: new Date().toISOString().slice(0, 10), endDate: '',
  });
  const [saving, setSaving] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const toggleTime = (t) => {
    const list = form.times ? form.times.split(',').map((x) => x.trim()).filter(Boolean) : [];
    const next = list.includes(t) ? list.filter((x) => x !== t) : [...list, t];
    setForm((f) => ({ ...f, times: next.join(',') }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.patientId || !form.name) return showToast('Patient and medicine name are required', 'warning');
    setSaving(true);
    try {
      await api.post('/medications', {
        ...form,
        times: form.times ? form.times.split(',').map((t) => t.trim()).filter(Boolean) : [],
        endDate: form.endDate || null,
      });
      showToast('Medication added', 'success');
      onSaved();
    } catch (err) {
      showToast(errorMessage(err, 'Failed to add medication'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Add medication" subtitle="Set up the medicine and its daily schedule" icon={Pill} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        {!isPatient && (
          <Field label="Patient" required>
            {(id) => (
              <select id={id} className="select" value={form.patientId} onChange={set('patientId')} required>
                <option value="">Choose patient…</option>
                {patients.map((p) => <option key={p._id} value={p._id}>{p.firstName} {p.lastName}</option>)}
              </select>
            )}
          </Field>
        )}
        <div className="grid grid-2 gap-10">
          <Field label="Medicine name" required>
            {(id) => <input id={id} className="input" placeholder="e.g. Amlodipine" value={form.name} onChange={set('name')} required />}
          </Field>
          <Field label="Dosage">
            {(id) => <input id={id} className="input" placeholder="e.g. 5 mg" value={form.dosage} onChange={set('dosage')} />}
          </Field>
        </div>
        <Field label="Frequency" icon={Clock}>
          {(id) => (
            <select id={id} className="select" value={form.frequency} onChange={set('frequency')}>
              {FREQUENCIES.map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
          )}
        </Field>
        <div className="field">
          <label>Times</label>
          <div className="filter-chips">
            {PRESET_TIMES.map((t) => {
              const on = form.times.split(',').map((x) => x.trim()).includes(t);
              return (
                <button key={t} type="button" className={`filter-chip ${on ? 'active' : ''}`} onClick={() => toggleTime(t)}>{t}</button>
              );
            })}
          </div>
          <input className="input mt-8" placeholder="Custom times (comma separated, e.g. 07:30, 19:30)" value={form.times} onChange={set('times')} aria-label="Custom medication times" />
        </div>
        <Field label="Instructions" hint="e.g. Take with food">
          {(id) => <textarea id={id} className="textarea" placeholder="Take with food…" value={form.instructions} onChange={set('instructions')} />}
        </Field>
        <Button type="submit" variant="primary" loading={saving} style={{ width: '100%' }} icon={Pill}>
          {saving ? 'Adding…' : 'Add medication'}
        </Button>
      </form>
    </Modal>
  );
}
