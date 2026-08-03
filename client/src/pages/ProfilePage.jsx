import { useEffect, useState, useCallback } from 'react';
import {
  UserRound, Mail, Phone, ShieldCheck, Pencil, HeartPulse, CalendarDays, MapPin,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageLayout from '../components/PageLayout.jsx';
import Button from '../components/ui/Button.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import { DashboardSkeleton } from '../components/ui/Skeleton.jsx';
import useModals from '../hooks/useModals.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import api from '../api/client.js';
import { patientAge, errorMessage } from '../utils/format.js';

const ROLE_LABEL = { patient: 'Patient', caregiver: 'Caregiver', doctor: 'Doctor', healthcare_provider: 'Healthcare provider' };

export default function ProfilePage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/patients');
      setProfile(res.data.patients?.[0] || null);
    } catch (err) {
      showToast(errorMessage(err, 'Failed to load profile'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
    const refresh = () => load();
    window.addEventListener('careassist-refresh', refresh);
    return () => window.removeEventListener('careassist-refresh', refresh);
  }, [load]);

  const modals = useModals({ patients: profile ? [profile] : [], onChanged: load, allowCreate: false, allowDelete: false });

  const onNavigate = (item) => {
    if (item.id === 'home') navigate('/');
    else if (item.id === 'history') navigate('/history');
    else if (item.id === 'patients') navigate('/patients');
    else if (item.id === 'medications') navigate('/medications');
    else if (item.id === 'alerts') navigate('/alerts');
    else if (item.id === 'nearby') modals.openNearby();
    else if (item.id === 'profile') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isPatient = user?.role === 'patient';

  const Row = ({ label, value }) => (
    <div className="info-row"><span className="k">{label}</span><span className="v">{value || '—'}</span></div>
  );

  return (
    <PageLayout
      active="profile"
      onNavigate={onNavigate}
      stats={{}}
      title="My profile"
      subtitle="Your account and health profile"
    >
      {loading ? (
        <DashboardSkeleton />
      ) : (
        <div className="grid grid-2 gap-16" style={{ gridTemplateColumns: '1.1fr 1fr' }}>
          <div className="card card-pad">
            <div className="section-title">
              <span className="lead"><UserRound size={18} /> Account</span>
            </div>
            <div className="flex items-center gap-16 mb-16">
              <Avatar name={user?.fullName || 'User'} size={58} />
              <div>
                <h3 className="fw-800" style={{ fontSize: 19 }}>{user?.fullName}</h3>
                <span className="status-pill healthy"><span className="dot" /> {ROLE_LABEL[user?.role] || user?.role}</span>
              </div>
            </div>
            <Row label="Email" value={user?.email} />
            <Row label="Phone" value={user?.phoneNumber} />
            <Row label="Username" value={user?.username} />
            <Row label="Member since" value={user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'} />
          </div>

          <div className="card card-pad">
            <div className="section-title">
              <span className="lead"><HeartPulse size={18} /> {isPatient ? 'Health profile' : 'Medical profile'}</span>
              {profile && !isPatient && (
                <Button variant="ghost" size="sm" icon={Pencil} onClick={() => modals.openPatientForm(profile)}>Edit</Button>
              )}
            </div>

            {!profile ? (
              <div className="empty small">
                <div className="empty-art"><UserRound /></div>
                <h4>{isPatient ? 'No health profile yet' : 'No linked patient profile'}</h4>
                <p>
                  {isPatient
                    ? 'Contact your caregiver or clinic to set up your medical profile.'
                    : 'This account is not linked to a patient record. Add a patient from the Patients page.'}
                </p>
                {!isPatient && <Button variant="primary" size="sm" icon={Pencil} onClick={() => modals.openPatientForm(null)}>Add patient</Button>}
              </div>
            ) : (
              <>
                <div className="flex items-center gap-12 mb-16">
                  <Avatar name={`${profile.firstName} ${profile.lastName}`} size={46} />
                  <div>
                    <h4 className="fw-700">{profile.firstName} {profile.lastName}</h4>
                    <div className="text-xs text-3">{patientAge(profile.dateOfBirth)} yrs · {profile.gender}{profile.bloodType ? ` · ${profile.bloodType}` : ''}</div>
                  </div>
                </div>
                <Row label="Phone" value={profile.phoneNumber} />
                <Row label="Email" value={profile.email} />
                <Row label="Address" value={profile.address} />
                <Row label="Chronic conditions" value={profile.chronicConditions} />
                <Row label="Allergies" value={profile.allergies} />
                <Row label="Primary doctor" value={profile.primaryDoctor?.name} />
                {isPatient && (
                  <div className="mt-16">
                    <Button variant="secondary" icon={Pencil} onClick={() => modals.openPatientForm(profile)}>Edit my health profile</Button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {modals.modals}
    </PageLayout>
  );
}
