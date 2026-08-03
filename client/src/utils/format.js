export const READING_META = {
  blood_pressure: { label: 'Blood Pressure', icon: 'fa-heartbeat', unit: 'mmHg' },
  blood_sugar: { label: 'Blood Sugar', icon: 'fa-droplet', unit: 'mg/dL' },
  heart_rate: { label: 'Heart Rate', icon: 'fa-heart', unit: 'BPM' },
  oxygen_saturation: { label: 'Oxygen (SpO2)', icon: 'fa-lungs', unit: '%' },
  temperature: { label: 'Temperature', icon: 'fa-temperature-half', unit: '°F' },
};

export const URGENCY_META = {
  normal: { label: 'Normal', badge: 'No care needed', icon: 'fa-circle-check', cls: 'normal' },
  monitor: { label: 'Monitor', badge: 'Keep monitoring', icon: 'fa-eye', cls: 'monitor' },
  caution: { label: 'Caution', badge: 'Seek care soon', icon: 'fa-triangle-exclamation', cls: 'caution' },
  urgent: { label: 'URGENT', badge: 'Seek care now', icon: 'fa-phone-volume', cls: 'urgent' },
};

export function readingMeta(type) {
  return READING_META[type] || { label: type?.replace('_', ' ') || 'Reading', icon: 'fa-chart-line', unit: '' };
}

export function urgencyMeta(level) {
  return URGENCY_META[level] || { ...URGENCY_META.monitor, label: level || 'Unknown' };
}

export function formatDate(input) {
  if (!input) return '—';
  const d = new Date(input);
  if (isNaN(d)) return '—';
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatDateTime(input) {
  if (!input) return '—';
  const d = new Date(input);
  if (isNaN(d)) return '—';
  return d.toLocaleString(undefined, {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export function timeAgo(input) {
  if (!input) return '';
  const d = new Date(input);
  const s = Math.floor((Date.now() - d.getTime()) / 1000);
  if (s < 60) return 'just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.floor(h / 24);
  return `${days}d ago`;
}

export function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join('');
}

export function patientAge(dateOfBirth) {
  if (!dateOfBirth) return '—';
  const dob = new Date(dateOfBirth);
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
  return age;
}

export function valuesToString(values = {}) {
  return Object.entries(values)
    .map(([k, v]) => `${k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase())}: ${v}`)
    .join(' • ');
}

export function errorMessage(err, fallback = 'Something went wrong. Please try again.') {
  return err?.response?.data?.error || err?.message || fallback;
}
