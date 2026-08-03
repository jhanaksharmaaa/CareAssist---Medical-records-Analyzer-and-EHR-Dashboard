import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';
import PatientHome from './pages/PatientHome.jsx';
import DoctorHome from './pages/DoctorHome.jsx';
import HistoryPage from './pages/HistoryPage.jsx';
import PatientsPage from './pages/PatientsPage.jsx';
import MedicationsPage from './pages/MedicationsPage.jsx';
import AlertsPage from './pages/AlertsPage.jsx';
import NearbyCarePage from './pages/NearbyCarePage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';

function Home() {
  const { user } = useAuth();
  if (user?.role === 'patient') return <PatientHome />;
  if (user?.role === 'doctor' || user?.role === 'healthcare_provider' || user?.role === 'admin') return <DoctorHome />;
  return <Dashboard />;
}

function Loader() {
  return (
    <div className="screen-loader">
      <div className="loader-heart"><span>+</span></div>
      <p>Loading CareAssist…</p>
    </div>
  );
}

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Loader />;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function RoleGate({ roles, children }) {
  const { user } = useAuth();
  if (roles && !roles.includes(user?.role)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route
        path="/"
        element={
          <Protected>
            <Home />
          </Protected>
        }
      />
      <Route
        path="/history"
        element={
          <Protected>
            <HistoryPage />
          </Protected>
        }
      />
      <Route
        path="/patients"
        element={
          <Protected>
            <RoleGate roles={['caregiver', 'doctor', 'healthcare_provider', 'admin']}>
              <PatientsPage />
            </RoleGate>
          </Protected>
        }
      />
      <Route
        path="/medications"
        element={
          <Protected>
            <MedicationsPage />
          </Protected>
        }
      />
      <Route
        path="/alerts"
        element={
          <Protected>
            <RoleGate roles={['caregiver', 'doctor', 'healthcare_provider', 'admin']}>
              <AlertsPage />
            </RoleGate>
          </Protected>
        }
      />
      <Route
        path="/nearby"
        element={
          <Protected>
            <NearbyCarePage />
          </Protected>
        }
      />
      <Route
        path="/profile"
        element={
          <Protected>
            <ProfilePage />
          </Protected>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
