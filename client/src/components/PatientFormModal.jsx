import { useState } from 'react';
import {
  UserRound, Stethoscope, Siren, CheckCircle2, ChevronLeft, ChevronRight,
  Save, UserPlus, Phone, Mail, MapPin, Droplet, Activity, AlertCircle, UserRoundPlus,
} from 'lucide-react';
import Modal from './ui/Modal.jsx';
import Button from './ui/Button.jsx';
import Field from './ui/Field.jsx';
import { useToast } from '../context/ToastContext.jsx';
import api from '../api/client.js';
import { errorMessage, patientAge } from '../utils/format.js';

const empty = {
  firstName: '', lastName: '', dateOfBirth: '', gender: '', phoneNumber: '', email: '',
  address: '', bloodType: '', heightCm: '', weightKg: '', chronicConditions: '', allergies: '',
  emergencyContactName: '', emergencyContactPhone: '', emergencyContactRelation: '',
  primaryDoctorName: '', primaryDoctorPhone: '', primaryDoctorSpecialty: '',
};

const STEPS = [
  { id: 'personal', label: 'Personal', icon: UserRound },
  { id: 'medical', label: 'Medical', icon: Stethoscope },
  { id: 'emergency', label: 'Emergency', icon: Siren },
  { id: 'review', label: 'Review', icon: CheckCircle2 },
];

export default function PatientFormModal({ patient, onClose, onSaved }) {
  const { showToast } = useToast();
  const editing = Boolean(patient);

  const [form, setForm] = useState(
    patient
      ? {
          firstName: patient.firstName || '', lastName: patient.lastName || '',
          dateOfBirth: patient.dateOfBirth?.slice(0, 10) || '', gender: patient.gender || '',
          phoneNumber: patient.phoneNumber || '', email: patient.email || '', address: patient.address || '',
          bloodType: patient.bloodType || '', heightCm: patient.heightCm || '', weightKg: patient.weightKg || '',
          chronicConditions: patient.chronicConditions || '', allergies: patient.allergies || '',
          emergencyContactName: patient.emergencyContact?.name || '', emergencyContactPhone: patient.emergencyContact?.phone || '',
          emergencyContactRelation: patient.emergencyContact?.relation || '',
          primaryDoctorName: patient.primaryDoctor?.name || '', primaryDoctorPhone: patient.primaryDoctor?.phone || '',
          primaryDoctorSpecialty: patient.primaryDoctor?.specialty || '',
        }
      : empty
  );
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const set = (k) => (e) => {
    setErrors((prev) => ({ ...prev, [k]: null }));
    setForm((f) => ({ ...f, [k]: e.target.value }));
  };

  const validateStep = (s) => {
    const errs = {};
    if (s === 0) {
      if (!form.firstName.trim()) errs.firstName = 'First name is required';
      if (!form.lastName.trim()) errs.lastName = 'Last name is required';
      if (!form.dateOfBirth) errs.dateOfBirth = 'Date of birth is required';
      else if (patientAge(form.dateOfBirth) < 0) errs.dateOfBirth = 'Invalid date';
      if (!form.gender) errs.gender = 'Select a gender';
      if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = 'Enter a valid email';
    }
    if (s === 2) {
      if (form.emergencyContactPhone && !form.emergencyContactName) errs.emergencyContactName = 'Name is required if a phone is set';
      if (form.emergencyContactName && !form.emergencyContactPhone) errs.emergencyContactPhone = 'Phone is required';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const next = () => {
    if (validateStep(step)) setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };
  const back = () => setStep((s) => Math.max(s - 1, 0));

  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/patients/${patient._id}`, form);
        showToast('Patient updated', 'success');
      } else {
        await api.post('/patients', form);
        showToast('Patient added', 'success');
      }
      window.dispatchEvent(new CustomEvent('careassist-refresh'));
      onSaved?.();
      onClose();
    } catch (err) {
      showToast(errorMessage(err, 'Failed to save patient'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const infoRows = [
    ['Full name', `${form.firstName} ${form.lastName}`],
    ['Date of birth', form.dateOfBirth ? `${form.dateOfBirth} (${patientAge(form.dateOfBirth)} yrs)` : '—'],
    ['Gender', form.gender || '—'],
    ['Phone', form.phoneNumber || '—'],
    ['Email', form.email || '—'],
    ['Address', form.address || '—'],
    ['Blood type', form.bloodType || '—'],
    ['Chronic conditions', form.chronicConditions || '—'],
    ['Allergies', form.allergies || '—'],
    ['Height / Weight', form.heightCm || form.weightKg ? `${form.heightCm || '—'} cm / ${form.weightKg || '—'} kg` : '—'],
    ['Emergency contact', form.emergencyContactName ? `${form.emergencyContactName}${form.emergencyContactPhone ? ` · ${form.emergencyContactPhone}` : ''}` : '—'],
    ['Primary doctor', form.primaryDoctorName ? `${form.primaryDoctorName}${form.primaryDoctorSpecialty ? ` (${form.primaryDoctorSpecialty})` : ''}` : '—'],
  ];

  const input = (k, props) => {
    const hasErr = errors[k];
    const cls = `input ${hasErr ? 'has-error' : ''}`;
    return { ...props, className: cls, value: form[k], onChange: set(k), 'aria-invalid': !!hasErr };
  };

  return (
    <Modal
      title={editing ? `Edit ${patient.firstName} ${patient.lastName}` : 'Add New Patient'}
      subtitle={STEPS[step].label}
      icon={editing ? UserRound : UserRoundPlus}
      onClose={onClose}
      size="lg"
    >
      {/* Stepper */}
      <div className="stepper" role="tablist" aria-label="Patient form steps">
        {STEPS.map((s, i) => (
          <div key={s.id} className="step" role="tab" aria-selected={i === step} aria-label={`${s.label} step`}>
            <div className={`step-num ${i < step ? 'done' : ''} ${i === step ? 'active' : ''}`}>
              {i < step ? <CheckCircle2 size={15} /> : i + 1}
            </div>
            <span className="step-label hide-sm">{s.label}</span>
            {i < STEPS.length - 1 && <div className={`step-bar ${i < step ? 'filled' : ''}`} />}
          </div>
        ))}
      </div>

      {/* Step 1 — Personal */}
      {step === 0 && (
        <div className="animate-in">
          <div className="grid grid-2 gap-10">
            <Field label="First name" required icon={UserRound} error={errors.firstName}>
              {(id) => <input id={id} {...input('firstName', { placeholder: 'Ananya' })} />}
            </Field>
            <Field label="Last name" required icon={UserRound} error={errors.lastName}>
              {(id) => <input id={id} {...input('lastName', { placeholder: 'Iyer' })} />}
            </Field>
            <Field label="Date of birth" required error={errors.dateOfBirth}>
              {(id) => <input id={id} type="date" {...input('dateOfBirth', {})} />}
            </Field>
            <Field label="Gender" required error={errors.gender}>
              {(id) => (
                <select id={id} className={`select ${errors.gender ? 'has-error' : ''}`} value={form.gender} onChange={set('gender')}>
                  <option value="">Select…</option>
                  {['male', 'female', 'other'].map((g) => <option key={g} value={g}>{g[0].toUpperCase() + g.slice(1)}</option>)}
                </select>
              )}
            </Field>
            <Field label="Phone" icon={Phone}>
              {(id) => <input id={id} {...input('phoneNumber', { placeholder: '+91…', type: 'tel' })} />}
            </Field>
            <Field label="Email" icon={Mail} error={errors.email}>
              {(id) => <input id={id} {...input('email', { placeholder: 'you@example.com', type: 'email' })} />}
            </Field>
          </div>
          <Field label="Address" icon={MapPin}>
            {(id) => <input id={id} {...input('address', { placeholder: 'Street, City, PIN' })} />}
          </Field>
        </div>
      )}

      {/* Step 2 — Medical */}
      {step === 1 && (
        <div className="animate-in">
          <div className="grid grid-2 gap-10">
            <Field label="Blood type" icon={Droplet}>
              {(id) => (
                <select id={id} className="select" value={form.bloodType} onChange={set('bloodType')}>
                  <option value="">Select…</option>
                  {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              )}
            </Field>
            <Field label="Chronic conditions" icon={Activity} hint="e.g. Hypertension, Diabetes">
              {(id) => <input id={id} {...input('chronicConditions', { placeholder: 'Comma separated' })} />}
            </Field>
            <Field label="Allergies" icon={AlertCircle} hint="e.g. Penicillin">
              {(id) => <input id={id} {...input('allergies', { placeholder: 'Comma separated' })} />}
            </Field>
            <div className="field">
              <label>Height / Weight (cm / kg)</label>
              <div className="grid grid-2 gap-10">
                <input className="input" type="number" placeholder="cm" value={form.heightCm} onChange={set('heightCm')} />
                <input className="input" type="number" placeholder="kg" value={form.weightKg} onChange={set('weightKg')} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Step 3 — Emergency */}
      {step === 2 && (
        <div className="animate-in">
          <div className="info-block mb-16" style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <Siren size={20} style={{ color: 'var(--danger)', flexShrink: 0 }} />
            <p style={{ margin: 0 }}>This contact will be shown if a reading ever becomes urgent. The primary doctor is pre-filled into care plans.</p>
          </div>
          <div className="grid grid-2 gap-10">
            <Field label="Emergency contact name" icon={UserRound} error={errors.emergencyContactName}>
              {(id) => <input id={id} {...input('emergencyContactName', { placeholder: 'Spouse, Son…' })} />}
            </Field>
            <Field label="Emergency contact phone" icon={Phone} error={errors.emergencyContactPhone}>
              {(id) => <input id={id} {...input('emergencyContactPhone', { placeholder: '+91…', type: 'tel' })} />}
            </Field>
            <Field label="Relation">
              {(id) => <input id={id} {...input('emergencyContactRelation', { placeholder: 'e.g. Spouse' })} />}
            </Field>
          </div>
          <div className="divider" />
          <div className="grid grid-2 gap-10">
            <Field label="Primary doctor name" icon={Stethoscope}>
              {(id) => <input id={id} {...input('primaryDoctorName', { placeholder: 'Dr. …' })} />}
            </Field>
            <Field label="Primary doctor phone" icon={Phone}>
              {(id) => <input id={id} {...input('primaryDoctorPhone', { placeholder: '+91…', type: 'tel' })} />}
            </Field>
            <Field label="Primary doctor specialty">
              {(id) => <input id={id} {...input('primaryDoctorSpecialty', { placeholder: 'e.g. Cardiologist' })} />}
            </Field>
          </div>
        </div>
      )}

      {/* Step 4 — Review */}
      {step === 3 && (
        <div className="animate-in">
          <div className="info-block" style={{ padding: 18 }}>
            {infoRows.map(([k, v]) => (
              <div className="info-row" key={k}>
                <span className="k">{k}</span>
                <span className="v">{v}</span>
              </div>
            ))}
          </div>
          {!editing && (
            <p className="text-xs text-3 mt-12" style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
              <CheckCircle2 size={12} style={{ color: 'var(--success)' }} /> You can edit any of these details later from the patient card.
            </p>
          )}
        </div>
      )}

      {/* Footer */}
      <div className="flex gap-8 mt-24">
        {step > 0 ? (
          <Button variant="secondary" size="lg" icon={ChevronLeft} onClick={back}>Back</Button>
        ) : (
          <Button variant="secondary" size="lg" onClick={onClose}>Cancel</Button>
        )}
        <div className="spacer" />
        {step < STEPS.length - 1 ? (
          <Button variant="primary" size="lg" onClick={next}>Continue <ChevronRight size={16} /></Button>
        ) : (
          <Button variant="primary" size="lg" loading={saving} icon={editing ? Save : UserPlus} onClick={handleSubmit}>
            {editing ? 'Save changes' : 'Add patient'}
          </Button>
        )}
      </div>
    </Modal>
  );
}
