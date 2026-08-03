import { MapPin } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageLayout from '../components/PageLayout.jsx';
import FacilityExplorer from '../components/FacilityExplorer.jsx';
import useModals from '../hooks/useModals.jsx';

export default function NearbyCarePage() {
  const navigate = useNavigate();
  const modals = useModals({ patients: [], onChanged: () => {}, allowCreate: false, allowDelete: false });

  const onNavigate = (item) => {
    if (item.id === 'home') navigate('/');
    else if (item.id === 'history') navigate('/history');
    else if (item.id === 'patients') navigate('/patients');
    else if (item.id === 'medications') navigate('/medications');
    else if (item.id === 'alerts') navigate('/alerts');
    else if (item.id === 'profile') navigate('/profile');
    else if (item.id === 'nearby') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <PageLayout
      active="nearby"
      onNavigate={onNavigate}
      stats={{}}
      title="Find care nearby"
      subtitle="Hospitals, clinics and pharmacies around you with maps, call buttons and directions"
    >
      <div className="card card-pad">
        <div className="section-title">
          <span className="lead"><MapPin size={18} /> Healthcare explorer</span>
        </div>
        <FacilityExplorer />
      </div>
      {modals.modals}
    </PageLayout>
  );
}
