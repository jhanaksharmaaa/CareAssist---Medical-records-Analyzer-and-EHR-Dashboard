/**
 * Medical reference ranges and metadata for supported reading types.
 * Used by the analysis engine to classify readings and compute urgency.
 */

export const READING_TYPES = {
  blood_pressure: {
    label: 'Blood Pressure',
    icon: 'heartbeat',
    unit: 'mmHg',
    fields: [
      { key: 'systolic', label: 'Systolic', unit: 'mmHg' },
      { key: 'diastolic', label: 'Diastolic', unit: 'mmHg' },
    ],
    ageRanges: {
      child: { systolic: [80, 110], diastolic: [50, 70] },
      teen: { systolic: [105, 135], diastolic: [65, 85] },
      adult: { systolic: [110, 135], diastolic: [70, 85] },
      senior: { systolic: [120, 150], diastolic: [75, 90] },
    },
  },
  blood_sugar: {
    label: 'Blood Sugar / Glucose',
    icon: 'tint',
    unit: 'mg/dL',
    fields: [{ key: 'glucose', label: 'Glucose', unit: 'mg/dL' }],
  },
  heart_rate: {
    label: 'Heart Rate',
    icon: 'heart',
    unit: 'BPM',
    fields: [{ key: 'heartRate', label: 'Heart Rate', unit: 'BPM' }],
    ageRanges: {
      infant: [100, 160],
      child: [70, 120],
      teen: [60, 100],
      adult: [60, 100],
      senior: [60, 100],
    },
  },
  oxygen_saturation: {
    label: 'Oxygen Saturation (SpO2)',
    icon: 'lungs',
    unit: '%',
    fields: [{ key: 'spo2', label: 'SpO2', unit: '%' }],
  },
  temperature: {
    label: 'Temperature',
    icon: 'thermometer',
    unit: '°F',
    fields: [{ key: 'temperature', label: 'Temperature', unit: '°F' }],
  },
};

export function getAgeBand(age) {
  if (age === null || age === undefined) return 'adult';
  if (age <= 5) return 'child';
  if (age <= 12) return 'child';
  if (age <= 19) return 'teen';
  if (age <= 60) return 'adult';
  return 'senior';
}

export function getHeartRateBand(age) {
  if (age === null || age === undefined) return 'adult';
  if (age <= 1) return 'infant';
  if (age <= 10) return 'child';
  if (age <= 19) return 'teen';
  if (age <= 60) return 'adult';
  return 'senior';
}
