import {
  HeartPulse,
  LayoutDashboard,
  Users,
  Activity,
  Pill,
  TriangleAlert,
  MapPin,
  LogOut,
  ShieldCheck,
  UserRound,
  Clock,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Button from './ui/Button.jsx';
import Avatar from './ui/Avatar.jsx';

const ROLE_NAV = {
  patient: [
    { id: 'home', label: 'My health', icon: HeartPulse, to: '/' },
    { id: 'history', label: 'My history', icon: Clock, to: '/history' },
    { id: 'medications', label: 'My medications', icon: Pill, to: '/medications' },
    { id: 'nearby', label: 'Find care near me', icon: MapPin, to: '/nearby' },
    { id: 'profile', label: 'My profile', icon: UserRound, to: '/profile' },
  ],
  caregiver: [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, to: '/' },
    { id: 'patients', label: 'My wards', icon: Users, to: '/patients', countKey: 'totalPatients' },
    { id: 'history', label: 'History', icon: Clock, to: '/history' },
    { id: 'medications', label: 'Medications', icon: Pill, to: '/medications', countKey: 'totalMedications' },
    { id: 'alerts', label: 'Active alerts', icon: TriangleAlert, to: '/alerts', countKey: 'activeAlerts', danger: true },
    { id: 'nearby', label: 'Find care nearby', icon: MapPin, to: '/nearby' },
  ],
  doctor: [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, to: '/' },
    { id: 'patients', label: 'All patients', icon: Users, to: '/patients', countKey: 'totalPatients' },
    { id: 'history', label: 'Patient history', icon: Clock, to: '/history' },
    { id: 'medications', label: 'Medications', icon: Pill, to: '/medications', countKey: 'totalMedications' },
    { id: 'alerts', label: 'Active alerts', icon: TriangleAlert, to: '/alerts', countKey: 'activeAlerts', danger: true },
    { id: 'nearby', label: 'Find care nearby', icon: MapPin, to: '/nearby' },
  ],
};

export default function Sidebar({ active, onNavigate, stats, open, onCloseMobile }) {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const role = user?.role || 'caregiver';
  const nav = ROLE_NAV[role] || ROLE_NAV.caregiver;

  const handleNav = (item) => {
    onCloseMobile();
    if (onNavigate) {
      onNavigate(item);
      return;
    }
    navigate(item.to);
  };

  const handleLogout = () => {
    logout();
    showToast('Logged out successfully', 'info');
    navigate('/login');
  };

  const roleLabel = { patient: 'Patient', caregiver: 'Caregiver', doctor: 'Doctor', healthcare_provider: 'Healthcare provider' }[role] || role;

  return (
    <>
      {open && <div className="sidebar-backdrop" onClick={onCloseMobile} />}
      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="Main navigation">
        <div className="sidebar-brand">
          <div className="brand-logo">
            <HeartPulse size={21} aria-hidden="true" />
          </div>
          <div>
            <div className="brand-name">
              Care<span>Assist</span>
            </div>
            <div className="brand-tag">Medical Analyzer</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-label">Menu</div>
          {nav.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${active === item.id ? 'active' : ''}`}
              onClick={() => handleNav(item)}
              aria-current={active === item.id ? 'page' : undefined}
            >
              <item.icon aria-hidden="true" />
              <span>{item.label}</span>
              {item.countKey && (stats?.[item.countKey] || 0) > 0 && (
                <span className={`nav-count ${item.danger ? 'danger' : ''}`}>
                  {stats[item.countKey]}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-foot">
          <div className="profile-card">
            <Avatar name={user?.fullName || 'User'} size={42} />
            <div className="user-meta">
              <b>{user?.fullName || 'User'}</b>
              <span>{roleLabel}</span>
            </div>
          </div>
          <div style={{ marginTop: 12 }}>
            <Button variant="secondary" onClick={handleLogout} icon={LogOut}>
              Sign out
            </Button>
          </div>
          <p className="disclaimer">
            <ShieldCheck size={12} style={{ verticalAlign: -1, marginRight: 4 }} />
            Educational tool — not a substitute for professional medical advice.
          </p>
        </div>
      </aside>
    </>
  );
}
