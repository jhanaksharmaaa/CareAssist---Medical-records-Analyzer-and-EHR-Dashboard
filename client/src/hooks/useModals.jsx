import { useState } from 'react';
import AnalyzeModal from '../components/AnalyzeModal.jsx';
import ResultsModal from '../components/ResultsModal.jsx';
import PatientFormModal from '../components/PatientFormModal.jsx';
import PatientDetailModal from '../components/PatientDetailModal.jsx';
import MedicationModal from '../components/MedicationModal.jsx';
import NearbyCareModal from '../components/NearbyCareModal.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import { useToast } from '../context/ToastContext.jsx';
import api from '../api/client.js';
import { errorMessage } from '../utils/format.js';

export default function useModals({ patients, onChanged, allowCreate = true, allowDelete = true }) {
  const { showToast } = useToast();
  const [showAnalyze, setShowAnalyze] = useState(false);
  const [analyzePatientId, setAnalyzePatientId] = useState(null);
  const [result, setResult] = useState(null);
  const [showPatientForm, setShowPatientForm] = useState(false);
  const [editingPatient, setEditingPatient] = useState(null);
  const [detailPatient, setDetailPatient] = useState(null);
  const [medPatientId, setMedPatientId] = useState(null);
  const [showNearby, setShowNearby] = useState(false);
  const [deletingPatient, setDeletingPatient] = useState(null);

  const openAnalyze = (patientId) => {
    setAnalyzePatientId(patientId || null);
    setShowAnalyze(true);
  };
  const openPatientForm = (patient) => {
    if (!allowCreate && !patient) return;
    setEditingPatient(patient || null);
    setShowPatientForm(true);
  };
  const openDetail = (patient) => setDetailPatient(patient);
  const openMeds = (patient) => setMedPatientId(patient?._id);
  const openNearby = () => setShowNearby(true);

  const handleDelete = async () => {
    if (!deletingPatient) return;
    try {
      await api.delete(`/patients/${deletingPatient._id}`);
      showToast('Patient deleted', 'success');
      setDeletingPatient(null);
      onChanged?.();
    } catch (err) {
      showToast(errorMessage(err, 'Failed to delete patient'), 'error');
    }
  };

  const onAnalyzed = (res) => {
    setShowAnalyze(false);
    setResult(res);
    onChanged?.();
  };

  const refresh = () => {
    onChanged?.();
    window.dispatchEvent(new CustomEvent('careassist-refresh'));
  };

  const modals = (
    <>
      {showAnalyze && (
        <AnalyzeModal
          patients={patients}
          initialPatientId={analyzePatientId}
          onClose={() => { setShowAnalyze(false); setAnalyzePatientId(null); }}
          onResult={onAnalyzed}
        />
      )}
      {result && <ResultsModal result={result} onClose={() => setResult(null)} />}
      {showPatientForm && (
        <PatientFormModal
          patient={editingPatient}
          onClose={() => { setShowPatientForm(false); setEditingPatient(null); }}
          onSaved={refresh}
        />
      )}
      {detailPatient && (
        <PatientDetailModal
          patient={detailPatient}
          onClose={() => setDetailPatient(null)}
          onEdit={(p) => { setDetailPatient(null); openPatientForm(p); }}
          onAddMedication={(p) => { setDetailPatient(null); openMeds(p); }}
          onAnalyze={(p) => { setDetailPatient(null); openAnalyze(p._id); }}
        />
      )}
      {medPatientId && (
        <MedicationModal
          patients={patients}
          initialPatientId={medPatientId}
          onClose={() => setMedPatientId(null)}
          onSaved={refresh}
        />
      )}
      {showNearby && <NearbyCareModal onClose={() => setShowNearby(false)} />}
      {deletingPatient && allowDelete && (
        <ConfirmDialog
          title="Delete patient?"
          message={`This will permanently remove ${deletingPatient.firstName} ${deletingPatient.lastName} along with all their readings and medications. This action cannot be undone.`}
          confirmLabel="Delete patient"
          onConfirm={handleDelete}
          onCancel={() => setDeletingPatient(null)}
        />
      )}
    </>
  );

  return {
    modals,
    openAnalyze,
    openPatientForm,
    openDetail,
    openMeds,
    openNearby,
    setDetailPatient,
    setDeletingPatient,
  };
}
