import { useRef, useState, useEffect, useCallback } from 'react';
import {
  Camera, Upload, ImagePlus, Stethoscope, User, HeartPulse,
  Droplet, Heart, Wind, Thermometer, ShieldCheck, Trash2, Wand2, AlertCircle, Activity,
} from 'lucide-react';
import Modal from './ui/Modal.jsx';
import Button from './ui/Button.jsx';
import Field from './ui/Field.jsx';
import Avatar from './ui/Avatar.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { READING_META, errorMessage } from '../utils/format.js';

const READING_ORDER = ['blood_pressure', 'blood_sugar', 'heart_rate', 'oxygen_saturation', 'temperature'];
const READING_ICONS = {
  blood_pressure: HeartPulse,
  blood_sugar: Droplet,
  heart_rate: Heart,
  oxygen_saturation: Wind,
  temperature: Thermometer,
};

export default function AnalyzeModal({ patients, initialPatientId, onClose, onResult }) {
  const { showToast } = useToast();
  const [patientId, setPatientId] = useState(initialPatientId || patients[0]?._id || '');
  const [readingType, setReadingType] = useState('blood_pressure');
  const [notes, setNotes] = useState('');
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState('');
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const [camMode, setCamMode] = useState(false);
  const [camActive, setCamActive] = useState(false);
  const [camReady, setCamReady] = useState(false);

  const fileInput = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    return () => stopCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (camActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [camActive]);

  const onVideoFrame = () => {
    const video = videoRef.current;
    if (video?.videoWidth) setCamReady(true);
  };

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCamActive(false);
    setCamMode(false);
    setCamReady(false);
  }, []);

  const startCamera = async () => {
    if (!window.isSecureContext) {
      showToast('Camera requires localhost or HTTPS — open via http://localhost:5173', 'warning');
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      showToast('This browser does not support camera access. Upload a photo instead.', 'warning');
      return;
    }
    const constraints = [
      { video: { facingMode: 'environment' } },
      { video: { facingMode: 'user' } },
      { video: true },
    ];
    let stream = null;
    for (const c of constraints) {
      try {
        stream = await navigator.mediaDevices.getUserMedia(c);
        break;
      } catch {
        stream = null;
      }
    }
    if (!stream) {
      showToast('Camera not available. Allow camera permission or upload a photo instead.', 'warning');
      return;
    }
    streamRef.current = stream;
    setCamActive(true);
    setCamMode(true);
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) {
      showToast('Camera is still warming up — wait for the live view, then capture', 'warning');
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (video.videoWidth > 0 && video.videoHeight > 0) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    } else {
      showToast('No camera frame yet — try again in a moment', 'warning');
      return;
    }
    canvas.toBlob((blob) => {
      if (!blob) return;
      const file = new File([blob], `capture-${Date.now()}.jpg`, { type: 'image/jpeg' });
      setImage(file);
      setPreview(URL.createObjectURL(blob));
      stopCamera();
      showToast('Photo captured! Analyze to get your reading.', 'success');
    }, 'image/jpeg', 0.92);
  };

  const onFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) setFile(file);
  };

  const setFile = (file) => {
    if (!file.type.startsWith('image/')) {
      showToast('Please select an image file', 'warning');
      return;
    }
    setImage(file);
    setPreview(URL.createObjectURL(file));
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) setFile(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!patientId) return showToast('Please select a patient', 'warning');
    if (!image) return showToast('Take a photo or upload an equipment image', 'warning');

    setLoading(true);
    setProgress(4);

    const fd = new FormData();
    fd.append('patientId', patientId);
    fd.append('readingType', readingType);
    fd.append('notes', notes);
    fd.append('image', image);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/readings/analyze');
    xhr.setRequestHeader('Authorization', `Bearer ${localStorage.getItem('careassist_token')}`);

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) {
        const pct = Math.min(90, 8 + Math.round((ev.loaded / ev.total) * 70));
        setProgress(pct);
      }
    };
    xhr.onload = () => {
      setProgress(100);
      setTimeout(() => {
        try {
          const data = JSON.parse(xhr.responseText);
          if (xhr.status >= 400) throw new Error(data.error || 'Analysis failed');
          showToast(`Reading analyzed — ${data.reading.status}`, 'success');
          onClose();
          onResult(data);
        } catch (err) {
          showToast(errorMessage(err, 'Failed to analyze reading'), 'error');
        } finally {
          setLoading(false);
        }
      }, 350);
    };
    xhr.onerror = () => {
      showToast('Network error while analyzing. Please try again.', 'error');
      setLoading(false);
    };
    xhr.send(fd);
  };

  const selectedPatient = patients.find((p) => p._id === patientId);

  return (
    <Modal
      title="Analyze Medical Reading"
      subtitle="Photograph any device display — we extract the numbers for you"
      icon={Stethoscope}
      onClose={onClose}
      size="lg"
    >
      <form onSubmit={handleSubmit} noValidate>
        {/* Patient */}
        <Field label="1 · Select patient" required icon={User}>
          {(id) => (
            <select id={id} className="select" value={patientId} onChange={(e) => setPatientId(e.target.value)} required>
              <option value="">Choose a patient…</option>
              {patients.map((p) => (
                <option key={p._id} value={p._id}>{p.firstName} {p.lastName} ({p.age} yrs)</option>
              ))}
            </select>
          )}
        </Field>
        {selectedPatient?.chronicConditions && (
          <div className="text-sm text-2" style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: -8, marginBottom: 18 }}>
            <Activity size={14} style={{ color: 'var(--text-3)' }} /> {selectedPatient.chronicConditions}
          </div>
        )}

        {/* Reading type */}
        <div className="field">
          <label>2 · What device did you photograph? <span className="req">*</span></label>
          <div className="grid grid-2 gap-8" style={{ gap: 10 }}>
            {READING_ORDER.map((rt) => {
              const meta = READING_META[rt];
              const Icon = READING_ICONS[rt];
              const active = readingType === rt;
              return (
                <button
                  key={rt}
                  type="button"
                  onClick={() => setReadingType(rt)}
                  className="btn"
                  aria-pressed={active}
                  style={{
                    justifyContent: 'flex-start',
                    borderColor: active ? 'var(--primary)' : 'var(--border)',
                    background: active ? 'var(--primary-soft)' : 'var(--surface-2)',
                    color: active ? 'var(--primary-700)' : 'var(--text-2)',
                    boxShadow: active ? 'var(--ring)' : 'none',
                  }}
                >
                  <Icon size={17} />
                  <span>{meta.label}</span>
                  {active && <Wand2 size={14} style={{ marginLeft: 'auto', color: 'var(--primary)' }} />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Photo */}
        <div className="field">
          <label>3 · Take or upload a photo of the device display <span className="req">*</span></label>

          {camActive ? (
            <div>
              <video
                ref={videoRef}
                className="camera-preview"
                autoPlay
                playsInline
                muted
                onLoadedMetadata={onVideoFrame}
                onPlaying={onVideoFrame}
                onCanPlay={onVideoFrame}
              />
              <div className="flex gap-8 mt-12">
                <Button type="button" variant="primary" icon={Camera} onClick={capturePhoto} disabled={!camReady}>
                  {camReady ? 'Capture' : 'Starting camera…'}
                </Button>
                <Button type="button" variant="ghost" onClick={stopCamera}>Cancel camera</Button>
              </div>
            </div>
          ) : preview ? (
            <div>
              <div className="upload-preview">
                <img src={preview} alt="Device display preview" />
              </div>
              <div className="flex gap-8 mt-10">
                <Button type="button" variant="secondary" size="sm" icon={ImagePlus} onClick={() => fileInput.current?.click()}>Choose another</Button>
                <Button type="button" variant="ghost" size="sm" icon={Trash2} onClick={() => { setPreview(''); setImage(null); }}>Remove</Button>
                {!camMode && (
                  <Button type="button" variant="ghost" size="sm" icon={Camera} onClick={startCamera}>Use camera</Button>
                )}
              </div>
            </div>
          ) : (
            <>
              <div
                className={`dropzone ${dragOver ? 'drag' : ''}`}
                onClick={startCamera}
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={onDrop}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && startCamera()}
                aria-label="Take a photo or drop an image"
              >
                <div className="dz-icon"><Camera size={26} /></div>
                <h4>Take a photo with your camera</h4>
                <p>or drag &amp; drop an image here</p>
              </div>
              <Button type="button" variant="secondary" style={{ width: '100%', marginTop: 12 }} icon={Upload} onClick={() => fileInput.current?.click()}>
                Upload photo from device
              </Button>
            </>
          )}
          <input ref={fileInput} type="file" accept="image/*" hidden onChange={onFileSelect} />
        </div>

        {/* Notes */}
        <Field label="4 · Notes (optional)" hint="Symptoms, time of day, meals, medications taken…">
          {(id) => (
            <textarea id={id} className="textarea" placeholder="e.g. Taken after morning walk, fasting" value={notes} onChange={(e) => setNotes(e.target.value)} />
          )}
        </Field>

        {/* Progress */}
        {loading && (
          <div className="mb-16">
            <div className="flex justify-between mb-8 text-sm" style={{ fontSize: 12.5 }}>
              <span className="text-2 fw-600"><AlertCircle size={13} style={{ verticalAlign: -2, marginRight: 5 }} />Analyzing device photo with AI…</span>
              <span className="fw-700" style={{ color: 'var(--primary)' }}>{progress}%</span>
            </div>
            <div className="upload-progress"><div style={{ width: `${progress}%` }} /></div>
          </div>
        )}

        <div className="flex gap-8 mt-16">
          <Button type="submit" variant="primary" size="lg" loading={loading} style={{ flex: 1 }} icon={Stethoscope}>
            {loading ? 'Analyzing photo…' : 'Analyze Reading'}
          </Button>
          <Button type="button" variant="secondary" size="lg" onClick={onClose}>Cancel</Button>
        </div>

        <p className="text-xs text-3 mt-16 text-center" style={{ lineHeight: 1.6, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          <ShieldCheck size={13} />
          Photo is used only to extract the reading. Always confirm urgent results with a healthcare professional.
        </p>
      </form>
    </Modal>
  );
}
