/**
 * Medication guidance service.
 * Suggests commonly used medicines for the detected condition.
 *
 * ⚠️ Informational only. Never start, stop, or change a medication without
 * consulting a licensed healthcare provider.
 */

export const MEDICINE_KNOWLEDGE_BASE = {
  blood_pressure: {
    high: [
      {
        name: 'Amlodipine',
        dosage: '5 mg once daily',
        purpose: 'Calcium channel blocker — lowers blood pressure',
        type: 'Prescription',
        note: 'Most common first-line BP medicine',
      },
      {
        name: 'Telmisartan',
        dosage: '40 mg once daily',
        purpose: 'Angiotensin receptor blocker (ARB) — lowers blood pressure',
        type: 'Prescription',
        note: 'Common ARB option',
      },
      {
        name: 'Hydrochlorothiazide',
        dosage: '12.5 mg once daily',
        purpose: 'Thiazide diuretic — reduces fluid volume',
        type: 'Prescription',
        note: 'First-line in many guidelines',
      },
    ],
    low: [
      {
        name: 'Oral Rehydration Salts (ORS)',
        dosage: 'As per package instructions',
        purpose: 'Restores fluids and electrolytes to raise blood pressure',
        type: 'OTC',
        note: 'Hydration is the first step for low BP',
      },
      {
        name: 'Midodrine',
        dosage: '5 mg thrice daily (doctor-directed)',
        purpose: 'Raises blood pressure in chronic low BP',
        type: 'Prescription',
        note: 'Only under specialist supervision',
      },
    ],
  },
  blood_sugar: {
    high: [
      {
        name: 'Metformin',
        dosage: '500 mg twice daily with meals',
        purpose: 'Reduces liver glucose output and improves insulin sensitivity',
        type: 'Prescription',
        note: 'First-line for type 2 diabetes',
      },
      {
        name: 'Glimepiride',
        dosage: '1 mg once daily before breakfast',
        purpose: 'Sulfonylurea — stimulates insulin release',
        type: 'Prescription',
        note: 'Common add-on therapy',
      },
      {
        name: 'Oral glucose test strips',
        dosage: 'For frequent monitoring',
        purpose: 'Track glucose levels at home',
        type: 'OTC',
        note: 'Monitor before meals and bedtime',
      },
    ],
    low: [
      {
        name: 'Glucose Tablets / Dextrose',
        dosage: '15 g fast-acting sugar',
        purpose: 'Raises blood sugar quickly during a hypo',
        type: 'OTC',
        note: 'Keep these on hand at all times',
      },
      {
        name: 'Glucagon Emergency Kit',
        dosage: 'As directed by doctor',
        purpose: 'Emergency rescue for severe hypoglycemia',
        type: 'Prescription',
        note: 'For patients who lose consciousness',
      },
    ],
  },
  heart_rate: {
    high: [
      {
        name: 'Metoprolol',
        dosage: '25 mg twice daily (doctor-directed)',
        purpose: 'Beta-blocker — slows heart rate',
        type: 'Prescription',
        note: 'Always under cardiology supervision',
      },
      {
        name: 'Propranolol',
        dosage: '10 mg thrice daily (doctor-directed)',
        purpose: 'Beta-blocker for tachycardia',
        type: 'Prescription',
        note: 'Also used for anxiety-related palpitations',
      },
    ],
    low: [
      {
        name: 'Atropine',
        dosage: 'Hospital-administered',
        purpose: 'Raises heart rate in severe bradycardia',
        type: 'Prescription',
        note: 'Emergency hospital treatment only',
      },
    ],
  },
  oxygen_saturation: {
    low: [
      {
        name: 'Salbutamol (Albuterol) Inhaler',
        dosage: '2 puffs as directed',
        purpose: 'Bronchodilator — opens airways to improve oxygen',
        type: 'Prescription',
        note: 'For patients with asthma/COPD',
      },
      {
        name: 'Oxygen Therapy',
        dosage: 'At medical facility',
        purpose: 'Supplemental oxygen to raise SpO2',
        type: 'Prescription',
        note: 'Requires medical supervision',
      },
      {
        name: 'Pulse Oximeter',
        dosage: 'Continuous home monitoring',
        purpose: 'Track oxygen levels at home',
        type: 'OTC',
        note: 'Useful for chronic lung conditions',
      },
    ],
  },
  temperature: {
    high: [
      {
        name: 'Paracetamol (Acetaminophen)',
        dosage: '500–1000 mg every 6 hours (max 4 g/day)',
        purpose: 'Reduces fever and relieves pain',
        type: 'OTC',
        note: 'First-line antipyretic; safe for most adults',
      },
      {
        name: 'Ibuprofen',
        dosage: '200–400 mg every 6–8 hours with food',
        purpose: 'NSAID — reduces fever and inflammation',
        type: 'OTC',
        note: 'Avoid if kidney issues, ulcers, or on blood thinners',
      },
      {
        name: 'Oral Rehydration Salts (ORS)',
        dosage: 'As per package instructions',
        purpose: 'Prevents dehydration from fever',
        type: 'OTC',
        note: 'Essential with any fever',
      },
    ],
    low: [
      {
        name: 'Warm Fluids & Blankets',
        dosage: 'N/A',
        purpose: 'Gradual rewarming for mild hypothermia',
        type: 'OTC',
        note: 'Severe hypothermia needs emergency care',
      },
    ],
  },
};

export function getMedicineSuggestions(readingType, values, urgency) {
  const suggestions = [];

  if (readingType === 'blood_pressure') {
    const systolic = Number(values?.systolic) || 0;
    if (systolic >= 130) suggestions.push(...MEDICINE_KNOWLEDGE_BASE.blood_pressure.high);
    else if (systolic < 90) suggestions.push(...MEDICINE_KNOWLEDGE_BASE.blood_pressure.low);
  } else if (readingType === 'blood_sugar') {
    const glucose = Number(values?.glucose) || 0;
    if (glucose > 125) suggestions.push(...MEDICINE_KNOWLEDGE_BASE.blood_sugar.high);
    else if (glucose < 70) suggestions.push(...MEDICINE_KNOWLEDGE_BASE.blood_sugar.low);
  } else if (readingType === 'heart_rate') {
    const hr = Number(values?.heartRate) || 0;
    if (hr > 110) suggestions.push(...MEDICINE_KNOWLEDGE_BASE.heart_rate.high);
    else if (hr < 50) suggestions.push(...MEDICINE_KNOWLEDGE_BASE.heart_rate.low);
  } else if (readingType === 'oxygen_saturation') {
    const spo2 = Number(values?.spo2) || 0;
    if (spo2 < 95) suggestions.push(...MEDICINE_KNOWLEDGE_BASE.oxygen_saturation.low);
  } else if (readingType === 'temperature') {
    const temp = Number(values?.temperature) || 0;
    if (temp >= 100.4) suggestions.push(...MEDICINE_KNOWLEDGE_BASE.temperature.high);
    else if (temp < 95) suggestions.push(...MEDICINE_KNOWLEDGE_BASE.temperature.low);
  }

  return suggestions.slice(0, 4);
}
