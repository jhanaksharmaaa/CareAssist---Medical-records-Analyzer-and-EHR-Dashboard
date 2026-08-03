import { useState, useEffect } from 'react';
import { Pill, Plus, ListChecks, User, Clock, CalendarDays, CheckCircle2, Activity } from 'lucide-react';
import Modal from './ui/Modal.jsx';
import Button from './ui/Button.jsx';
import Field from './ui/Field.jsx';
import EmptyState from './ui/EmptyState.jsx';
import { useToast } from '../context/ToastContext.jsx';
import api from '../api/client.js';
import { errorMessage, formatDate } from '../utils/format.js';

const FREQUENCIES = ['Once daily', 'Twice daily', 'Three times daily', 'Four times daily', 'As needed (PRN)', 'Weekly'];
const PRESET_TIMES = ['08:00', '12:00', '14:00', '20:00', '22:00'];

export default function MedicationModal({ patients, initialPatientId, onClose, onSaved }) {
  const { showToast } = useToast();
  const [mode, setMode] = useState('add');
  const [form, setForm] = useState({
    patientId: initialPatientId || patients[0]?._id || '',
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
      setForm((f) => ({ ...f, name: '', dosage: '', instructions: '', times: '' }));
    } catch (err) {
      showToast(errorMessage(err, 'Failed to add medication'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Medications" subtitle="Add medicines and track the daily schedule" icon={Pill} onClose={onClose}>
      <div className="filter-chips mb-16">
        <button className={`filter-chip ${mode === 'add' ? 'active' : ''}`} onClick={() => setMode('add')}><Plus size={14} /> Add medication</button>
        <button className={`filter-chip ${mode === 'list' ? 'active' : ''}`} onClick={() => setMode('list')}><ListChecks size={14} /> View schedule</button>
      </div>

      {mode === 'add' ? (
        <form onSubmit={handleSubmit} noValidate>
          <Field label="Patient" required icon={User}>
            {(id) => (
              <select id={id} className="select" value={form.patientId} onChange={set('patientId')} required>
                <option value="">Choose patient…</option>
                {patients.map((p) => (
                  <option key={p._id} value={p._id}>{p.firstName} {p.lastName}</option>
                ))}
              </select>
            )}
          </Field>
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
                  <button key={t} type="button" className={`filter-chip ${on ? 'active' : ''}`} onClick={() => toggleTime(t)}>
                    {t}
                  </button>
                );
              })}
            </div>
            <input className="input mt-8" placeholder="Custom times (comma separated, e.g. 07:30, 19:30)" value={form.times} onChange={set('times')} aria-label="Custom medication times" />
          </div>
          <Field label="Instructions" hint="e.g. Take with food">
            {(id) => <textarea id={id} className="textarea" placeholder="Take with food…" value={form.instructions} onChange={set('instructions')} />}
          </Field>
          <div className="grid grid-2 gap-10">
            <Field label="Start date" icon={CalendarDays}>
              {(id) => <input id={id} className="input" type="date" value={form.startDate} onChange={set('startDate')} />}
            </Field>
            <Field label="End date (optional)" icon={CalendarDays}>
              {(id) => <input id={id} className="input" type="date" value={form.endDate} onChange={set('endDate')} />}
            </Field>
          </div>
          <Button type="submit" variant="primary" loading={saving} style={{ width: '100%' }} icon={Pill}>
            {saving ? 'Adding…' : 'Add medication'}
          </Button>
        </form>
      ) : (
        <MedicationList onClose={onClose} />
      )}
    </Modal>
  );
}

export function MedicationList({ onClose }) {
  const { showToast } = useToast();
  const [data, setData] = useState(null);

  const load = async () => {
    try {
      const res = await api.get('/dashboard');
      setData(res.data);
    } catch (err) {
      showToast(errorMessage(err, 'Failed to load medications'), 'error');
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (!data) {
    return (
      <div className="space-y-8" style={{ display: 'grid', gap: 12 }}>
        {[0, 1, 2].map((i) => (
          <div className="card card-pad" key={i}>
            <div className="skeleton skel-line w40" />
            <div className="skeleton skel-line w70" />
          </div>
        ))}
      </div>
    );
  }

  if (data.medSchedule.length === 0) {
    return (
      <EmptyState icon={Pill} title="No medications yet" message="Add your first medication and it will appear here with its daily schedule." />
    );
  }

  return (
    <div>
      {data.medSchedule.map((m) => (
        <div className="med-row" key={m.id}>
          <div className="med-icon"><Pill size={18} /></div>
          <div className="med-body">
            <div className="med-name">{m.name} <span className="text-3" style={{ fontWeight: 500 }}>· {m.dosage}</span></div>
            <div className="med-meta">
              <User size={13} /> {m.patientName}
              <Clock size={13} /> {m.frequency}
              {m.times.length > 0 && <span className="filter-chips" style={{ display: 'inline-flex' }}>{m.times.map((t) => <span key={t} className="badge badge-neutral">{t}</span>)}</span>}
            </div>
            {m.instructions && <div className="text-xs text-3 mt-8" style={{ display: 'flex', gap: 5, alignItems: 'center' }}><Activity size={11} /> {m.instructions}</div>}
            {m.startDate && <div className="text-xs text-3 mt-8" style={{ display: 'flex', gap: 5, alignItems: 'center' }}><CalendarDays size={11} /> From {formatDate(m.startDate)}{m.endDate ? ` to ${formatDate(m.endDate)}` : ''}</div>}
          </div>
          <span className={`badge ${m.isActive ? 'badge-normal' : 'badge-neutral'}`}>
            {m.isActive ? <><CheckCircle2 /> Active</> : 'Inactive'}
          </span>
        </div>
      ))}
    </div>
  );
}
