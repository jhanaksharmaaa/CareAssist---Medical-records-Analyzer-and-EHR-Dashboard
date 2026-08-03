import { MapPin } from 'lucide-react';
import Modal from './ui/Modal.jsx';
import FacilityExplorer from './FacilityExplorer.jsx';

export default function NearbyCareModal({ onClose, defaultType = 'all' }) {
  return (
    <Modal title="Find Care Nearby" subtitle="Hospitals, clinics and pharmacies around you" icon={MapPin} onClose={onClose} size="lg">
      <FacilityExplorer defaultType={defaultType} />
    </Modal>
  );
}
