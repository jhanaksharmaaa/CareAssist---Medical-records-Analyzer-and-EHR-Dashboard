import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  HeartPulse, Camera, TriangleAlert, Pill, MapPin, User, Lock,
  LogIn, Wand2, Mail, ArrowRight, HandHeart, UserRound, Stethoscope,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Button from '../components/ui/Button.jsx';
import Field from '../components/ui/Field.jsx';
import { errorMessage } from '../utils/format.js';

const FEATURES = [
  { icon: Camera, title: 'Photo → Readings in seconds', desc: 'Photograph any medical device (BP monitor, glucometer, oximeter…) and get the numbers extracted automatically.' },
  { icon: TriangleAlert, title: 'Know how urgent it is', desc: 'Instant urgency classification — normal, monitor, caution, or URGENT — with a clear care plan.' },
  { icon: Pill, title: 'Medicines & reminders', desc: 'Suggested medicines for the condition and smart reminders so no dose is ever missed.' },
  { icon: MapPin, title: 'Doctors nearby with maps', desc: 'Hospitals, clinics and pharmacies around you with call buttons, distances and live maps.' },
];

const DEMO_ACCOUNTS = [
  { role: 'Patient', email: 'demo.patient@careassist.com', icon: UserRound, cls: 'demo-patient' },
  { role: 'Caregiver', email: 'demo@careassist.com', icon: HandHeart, cls: 'demo-caregiver' },
  { role: 'Doctor', email: 'demo.doctor@careassist.com', icon: Stethoscope, cls: 'demo-doctor' },
];

export default function Login() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(identifier, password);
      showToast(`Welcome back, ${user.firstName}!`, 'success');
      navigate('/');
    } catch (err) {
      showToast(errorMessage(err, 'Login failed'), 'error');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = () => {
    setIdentifier('demo@careassist.com');
    setPassword('demo123');
  };

  const loginAsDemo = async (email) => {
    setLoading(true);
    try {
      const user = await login(email, 'demo123');
      showToast(`Signed in as demo ${user.role}`, 'success');
      navigate('/');
    } catch (err) {
      showToast(errorMessage(err, 'Demo login failed'), 'error');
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
            CareAssist turns a simple photo of any medical device into clear readings, an
            urgency level, a care plan, suggested medicines and nearby doctors — all in seconds.
          </p>
          <div className="auth-features">
            {FEATURES.map((f) => (
              <div className="auth-feature" key={f.title}>
                <f.icon aria-hidden="true" />
                <div>
                  <b>{f.title}</b>
                  <span>{f.desc}</span>
                </div>
              </div>
            ))}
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
            <h2>Welcome back</h2>
            <p>Sign in to your CareAssist account</p>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <Field label="Email or username" icon={Mail}>
              {(id) => (
                <input
                  id={id}
                  className="input"
                  placeholder="you@example.com"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  autoComplete="username"
                  required
                />
              )}
            </Field>
            <Field label="Password" icon={Lock}>
              {(id) => (
                <input
                  id={id}
                  className="input"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
              )}
            </Field>
            <Button type="submit" variant="primary" size="lg" loading={loading} style={{ width: '100%' }} icon={LogIn}>
              Sign in
            </Button>
          </form>

          <div className="demo-cred">
            <div className="fw-700" style={{ color: 'var(--primary-700)' }}>
              Try a demo account — one click each
            </div>
            <div className="demo-roles mt-8">
              {DEMO_ACCOUNTS.map((d) => (
                <button
                  key={d.email}
                  type="button"
                  className={`demo-role ${d.cls}`}
                  onClick={() => loginAsDemo(d.email)}
                  disabled={loading}
                >
                  <d.icon size={16} />
                  <span>{d.role}</span>
                </button>
              ))}
            </div>
            <div className="mt-8" style={{ color: 'var(--text-2)' }}>
              demo@careassist.com · demo123
              <button className="btn btn-sm btn-outline-primary" style={{ marginLeft: 10 }} onClick={fillDemo}>
                <Wand2 size={13} /> Auto-fill
              </button>
            </div>
          </div>

          <p className="text-sm text-2 text-center mt-16">
            Don't have an account?{' '}
            <Link to="/register" className="fw-700" style={{ color: 'var(--primary-700)' }}>
              Create one free <ArrowRight size={12} style={{ verticalAlign: -1 }} />
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
