import { useState, useEffect } from 'react';
import {
  Camera, User, Pencil, Pill, Trash2, Phone, Mail, MapPin,
  Droplet, Stethoscope, Clock, Activity, AlertTriangle, UserRound,
} from 'lucide-react';
import Modal from './ui/Modal.jsx';
import Button from './ui/Button.jsx';
import Avatar from './ui/Avatar.jsx';
import ConfirmDialog from './ui/ConfirmDialog.jsx';
import { useToast } from '../context/ToastContext.jsx';
import api from '../api/client.js';
import {
  readingMeta, urgencyMeta, formatDateTime, timeAgo, errorMessage,
} from '../utils/format.js';

const READING_ICONS = { blood_pressure: Activity, blood_sugar: Activity, heart_rate: Activity, oxygen_saturation: Activity, temperature: Activity };

export default function PatientDetailModal({ patient, onClose, onEdit, onAddMedication, onAnalyze }) {
  const { showToast } = useToast();
  const [detail, setDetail] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    api
      .get(`/patients/${patient._id}`)
      .then((res) => setDetail(res.data))
      .catch((err) => showToast(errorMessage(err, 'Failed to load patient'), 'error'));
  }, [patient._id, showToast]);

  const handleDelete = async () => {
    try {
      await api.delete(`/patients/${patient._id}`);
      showToast('Patient deleted', 'success');
      setConfirmDelete(false);
      onClose();
      window.dispatchEvent(new CustomEvent('careassist-refresh'));
    } catch (err) {
      showToast(errorMessage(err, 'Failed to delete patient'), 'error');
    }
  };

  const Info = ({ k, v }) => (
    <div className="info-row">
      <span className="k">{k}</span>
      <span className="v">{v || '—'}</span>
    </div>
  );

  return (
    <Modal
      title={`${patient.firstName} ${patient.lastName}`}
      subtitle={`${patient.age} yrs · ${patient.gender}${patient.bloodType ? ` · ${patient.bloodType}` : ''}`}
      icon={User}
      onClose={onClose}
      size="lg"
    >
      <div className="flex items-center gap-16 mb-16 flex-wrap">
        <Avatar name={`${patient.firstName} ${patient.lastName}`} size={58} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <h3 className="fw-800" style={{ fontSize: 19 }}>{patient.firstName} {patient.lastName}</h3>
          <p className="text-sm text-2">{patient.chronicConditions || 'No chronic conditions recorded'}</p>
        </div>
        <div className="flex gap-8 flex-wrap">
          <Button variant="primary" size="sm" icon={Camera} onClick={() => onAnalyze(patient)}>Analyze</Button>
          <Button variant="secondary" size="sm" icon={Pencil} onClick={() => onEdit(patient)}>Edit</Button>
          <Button variant="secondary" size="sm" icon={Pill} onClick={() => onAddMedication(patient)}>Meds</Button>
          <Button variant="ghost" size="icon" onClick={() => setConfirmDelete(true)} aria-label="Delete patient"><Trash2 size={16} style={{ color: 'var(--danger)' }} /></Button>
        </div>
      </div>

      {!detail ? (
        <div className="space-y-8" style={{ display: 'grid', gap: 12 }}>
          {[0, 1].map((i) => (
            <div className="card card-pad" key={i}>
              <div className="skeleton skel-line w40" /><div className="skeleton skel-line w70" /><div className="skeleton skel-line w60" />
            </div>
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-2 gap-16 mb-16" style={{ gap: 14 }}>
            <div className="info-block">
              <h5><User size={15} /> Contact</h5>
              <Info k="Phone" v={patient.phoneNumber} />
              <Info k="Email" v={patient.email} />
              <Info k="Address" v={patient.address} />
              <Info k="Blood type" v={patient.bloodType} />
            </div>
            <div className="info-block">
              <h5><Activity size={15} /> Medical</h5>
              <Info k="Allergies" v={patient.allergies} />
              <Info k="Chronic conditions" v={patient.chronicConditions} />
              <Info k="Height / Weight" v={patient.heightCm && patient.weightKg ? `${patient.heightCm} cm / ${patient.weightKg} kg` : null} />
              <Info k="Emergency contact" v={patient.emergencyContact?.name ? `${patient.emergencyContact.name}${patient.emergencyContact.phone ? ` · ${patient.emergencyContact.phone}` : ''}` : null} />
            </div>
          </div>

          <div className="info-block mb-16">
            <h5><Stethoscope size={15} /> Primary doctor</h5>
            <Info k="Doctor" v={patient.primaryDoctor?.name} />
            <Info k="Specialty" v={patient.primaryDoctor?.specialty} />
            <Info k="Phone" v={patient.primaryDoctor?.phone} />
          </div>

          <div className="section-title"><span className="lead"><Activity size={18} /> Reading history</span></div>
          {detail.readings?.length === 0 ? (
            <div className="empty small">
              <div className="empty-art"><Activity /></div>
              <h4>No readings yet</h4>
              <p>Analyze a device photo to add this patient's first reading.</p>
              <Button variant="primary" size="sm" icon={Camera} onClick={() => onAnalyze(patient)}>Analyze reading</Button>
            </div>
          ) : (
            <div className="space-y-8" style={{ display: 'grid', gap: 10 }}>
              {detail.readings.map((r) => {
                const meta = readingMeta(r.type);
                const u = urgencyMeta(r.urgency);
                return (
                  <div className="alert-row" key={r._id}>
                    <div className="alert-indicator" style={{ background: u.color }} />
                    <div className="alert-body">
                      <div className="alert-top">
                        <span className="alert-title"><Activity size={15} style={{ color: 'var(--primary)' }} /> {meta.label}</span>
                        <span className={`badge badge-${u.cls}`}>{r.status}</span>
                      </div>
                      <div className="alert-values">
                        {Object.entries(r.values || {}).map(([k, v]) => (
                          <span key={k}><b>{k.replace(/([A-Z])/g, ' $1')}:</b> {v} {r.unit}</span>
                        ))}
                      </div>
                      {r.notes && <div className="text-xs text-3 mt-8" style={{ display: 'flex', gap: 5, alignItems: 'center' }}><Clock size={11} /> {r.notes}</div>}
                      <div className="alert-time" style={{ marginTop: 6, display: 'inline-flex', gap: 8 }}>
                        <span><Clock size={11} /> {formatDateTime(r.createdAt)}</span>
                        <span>· {Math.round((r.confidence || 0) * 100)}% conf</span>
                        <span>· {r.engine}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="section-title mt-16"><span className="lead"><Pill size={18} /> Medications</span></div>
          {detail.medications?.length === 0 ? (
            <div className="empty small">
              <div className="empty-art"><Pill /></div>
              <h4>No medications</h4>
              <p>Add medications to set up reminders and a daily schedule.</p>
            </div>
          ) : (
            detail.medications.map((m) => (
              <div className="med-row" key={m._id}>
                <div className="med-icon"><Pill size={18} /></div>
                <div className="med-body">
                  <div className="med-name">{m.name} <span className="text-3" style={{ fontWeight: 500 }}>· {m.dosage}</span></div>
                  <div className="med-meta"><Clock size={13} /> {m.frequency}{m.times.length > 0 && ` · ${m.times.join(', ')}`}</div>
                  {m.instructions && <div className="text-xs text-3 mt-8">{m.instructions}</div>}
                </div>
                <span className={`badge ${m.isActive ? 'badge-normal' : 'badge-neutral'}`}>{m.isActive ? 'Active' : 'Inactive'}</span>
              </div>
            ))
          )}

          <div className="flex gap-8 mt-24">
            <Button variant="primary" style={{ flex: 1 }} icon={Camera} onClick={() => onAnalyze(patient)}>Analyze reading</Button>
            <Button variant="secondary" icon={Pill} onClick={() => onAddMedication(patient)}>Manage medications</Button>
          </div>
        </>
      )}

      {confirmDelete && (
        <ConfirmDialog
          title="Delete patient?"
          message={`This will permanently remove ${patient.firstName} ${patient.lastName} and all their data. This action cannot be undone.`}
          onConfirm={handleDelete}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </Modal>
  );
}
