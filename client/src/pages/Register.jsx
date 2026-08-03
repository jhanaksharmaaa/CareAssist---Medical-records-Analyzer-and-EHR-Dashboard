import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  HeartPulse, UserPlus, ShieldCheck, Clock, User, Mail, Lock,
  HandHeart, UserRound, Stethoscope, ArrowRight, CalendarDays,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Button from '../components/ui/Button.jsx';
import Field from '../components/ui/Field.jsx';
import { errorMessage } from '../utils/format.js';

const ROLES = [
  ['caregiver', 'Caregiver', HandHeart],
  ['patient', 'Patient', UserRound],
  ['doctor', 'Doctor', Stethoscope],
];

export default function Register() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '', role: 'caregiver', dateOfBirth: '', gender: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const set = (k) => (e) => {
    setError((prev) => (prev && prev[k] ? { ...prev, [k]: null } : prev));
    setForm({ ...form, [k]: e.target.value });
  };

  const validate = () => {
    const errs = {};
    if (!form.firstName.trim()) errs.firstName = 'First name is required';
    if (!form.lastName.trim()) errs.lastName = 'Last name is required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = 'Enter a valid email address';
    if (form.password.length < 6) errs.password = 'Password must be at least 6 characters';
    if (form.role === 'patient') {
      if (!form.dateOfBirth) errs.dateOfBirth = 'Date of birth is required';
      if (!form.gender) errs.gender = 'Please select your gender';
    }
    setError(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const user = await register(form);
      showToast(`Account created — welcome, ${user.firstName}!`, 'success');
      navigate('/');
    } catch (err) {
      showToast(errorMessage(err, 'Registration failed'), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="auth-brand">
        <div className="content">
          <div className="brand-logo">
            <HeartPulse size={21} aria-hidden="true" />
          </div>
          <h1>
            Your medical equipment,<br />
            <span>understood instantly.</span>
          </h1>
          <p>
            Create a free account to track readings, receive care plans, set medicine
            reminders and find nearby doctors with built-in maps.
          </p>
          <div className="auth-features">
            <div className="auth-feature">
              <ShieldCheck aria-hidden="true" />
              <div>
                <b>Private &amp; secure</b>
                <span>Your health data stays yours. JWT-protected API, nothing shared.</span>
              </div>
            </div>
            <div className="auth-feature">
              <Clock aria-hidden="true" />
              <div>
                <b>No setup, no devices</b>
                <span>Works with any equipment — just take a photo of the display.</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="auth-form-side">
        <div className="auth-card">
          <div className="auth-logo">
            <div className="brand-logo">
              <HeartPulse size={21} aria-hidden="true" />
            </div>
          </div>
          <div className="auth-head">
            <h2>Create your account</h2>
            <p>Free forever for personal use</p>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <div className="grid grid-2 gap-10">
              <Field label="First name" icon={User} error={error?.firstName}>
                {(id) => (
                  <input id={id} className={`input ${error?.firstName ? 'has-error' : ''}`} placeholder="Ananya" value={form.firstName} onChange={set('firstName')} autoComplete="given-name" />
                )}
              </Field>
              <Field label="Last name" icon={User} error={error?.lastName}>
                {(id) => (
                  <input id={id} className={`input ${error?.lastName ? 'has-error' : ''}`} placeholder="Iyer" value={form.lastName} onChange={set('lastName')} autoComplete="family-name" />
                )}
              </Field>
            </div>
            <Field label="Email address" icon={Mail} error={error?.email}>
              {(id) => (
                <input id={id} type="email" className={`input ${error?.email ? 'has-error' : ''}`} placeholder="you@example.com" value={form.email} onChange={set('email')} autoComplete="email" />
              )}
            </Field>
            <Field label="Password" icon={Lock} error={error?.password} hint="At least 6 characters">
              {(id) => (
                <input id={id} type="password" className={`input ${error?.password ? 'has-error' : ''}`} placeholder="At least 6 characters" value={form.password} onChange={set('password')} autoComplete="new-password" />
              )}
            </Field>
            <div className="field">
              <label>I am a…</label>
              <div className="grid grid-3 gap-10">
                {ROLES.map(([v, label, Icon]) => (
                  <button
                    key={v}
                    type="button"
                    className={`btn ${form.role === v ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setForm({ ...form, role: v })}
                    aria-pressed={form.role === v}
                  >
                    <Icon size={16} /> {label}
                  </button>
                ))}
              </div>
            </div>

            {form.role === 'patient' && (
              <>
                <div className="grid grid-2 gap-10">
                  <Field label="Date of birth" icon={CalendarDays} error={error?.dateOfBirth}>
                    {(id) => (
                      <input id={id} type="date" className={`input ${error?.dateOfBirth ? 'has-error' : ''}`} value={form.dateOfBirth} onChange={set('dateOfBirth')} />
                    )}
                  </Field>
                  <div className="field">
                    <label>Gender <span className="req">*</span></label>
                    <div className="grid grid-3 gap-8">
                      {[['female', 'Female'], ['male', 'Male'], ['other', 'Other']].map(([v, label]) => (
                        <button
                          key={v}
                          type="button"
                          className={`btn ${form.gender === v ? 'btn-primary' : 'btn-secondary'}`}
                          onClick={() => setForm({ ...form, gender: v })}
                          aria-pressed={form.gender === v}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    {error?.gender && <div className="field-error"><ShieldCheck size={13} /> {error.gender}</div>}
                  </div>
                </div>
                <p className="text-xs text-3" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <ShieldCheck size={13} /> Your patient profile is created automatically — you'll see only your own health data.
                </p>
              </>
            )}

            <Button type="submit" variant="primary" size="lg" loading={loading} style={{ width: '100%' }} icon={UserPlus}>
              Create account
            </Button>
          </form>

          <p className="text-sm text-2 text-center mt-16">
            Already have an account?{' '}
            <Link to="/login" className="fw-700" style={{ color: 'var(--primary-700)' }}>
              Sign in <ArrowRight size={12} style={{ verticalAlign: -1 }} />
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
