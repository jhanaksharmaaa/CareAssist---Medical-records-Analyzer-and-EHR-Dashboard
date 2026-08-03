/**
 * Medical reading analysis engine.
 * Classifies readings into urgency levels (normal / monitor / caution / urgent)
 * with plain-language interpretation, care plan, recommendations and next steps.
 *
 * ⚠️ Educational tool — not a substitute for professional medical advice.
 */

import { getAgeBand, getHeartRateBand } from './referenceData.js';

export const URGENCY_META = {
  normal: {
    label: 'Normal',
    badge: 'No care needed',
    color: '#10b981',
    level: 0,
  },
  monitor: {
    label: 'Monitor',
    badge: 'Keep monitoring',
    color: '#3b82f6',
    level: 1,
  },
  caution: {
    label: 'Caution',
    badge: 'Seek care soon',
    color: '#f59e0b',
    level: 2,
  },
  urgent: {
    label: 'URGENT',
    badge: 'Seek care now',
    color: '#ef4444',
    level: 3,
  },
};

const DISCLAIMER =
  'This is an AI-assisted educational interpretation. Always confirm with a qualified healthcare professional before acting on any reading.';

function makeResult(urgency, data) {
  return {
    urgency,
    ...URGENCY_META[urgency],
    status: data.status || URGENCY_META[urgency].label,
    interpretation: data.interpretation || '',
    recommendations: data.recommendations || [],
    careRequired: data.careRequired || URGENCY_META[urgency].badge,
    nextSteps: data.nextSteps || '',
    disclaimer: DISCLAIMER,
  };
}

export function analyzeBloodPressure(values, age) {
  const systolic = Number(values.systolic) || 0;
  const diastolic = Number(values.diastolic) || 0;

  // Hypertensive crisis
  if (systolic > 180 || diastolic > 120) {
    return makeResult('urgent', {
      status: 'Hypertensive Crisis',
      interpretation:
        'This is a dangerously high blood pressure reading that can cause organ damage, stroke, or heart attack.',
      recommendations: [
        'Call emergency services or go to the nearest emergency room immediately',
        'Do not wait to see if it goes down on its own',
        'Seek medical transport if you feel dizzy, have chest pain, shortness of breath, or blurred vision',
      ],
      nextSteps: 'Contact emergency care immediately. Do not drive yourself.',
    });
  }

  // Low blood pressure
  if (systolic < 90 || diastolic < 60) {
    return makeResult('caution', {
      status: 'Low Blood Pressure',
      interpretation:
        'Your blood pressure is lower than normal. This can cause dizziness, light-headedness, or fainting.',
      recommendations: [
        'Drink plenty of fluids and stay hydrated',
        'Rise slowly from sitting or lying positions',
        'Avoid standing for long periods',
        'Review blood pressure medications with your doctor',
      ],
      nextSteps:
        'If you feel faint, dizzy, or have chest pain, seek medical attention today.',
    });
  }

  if (systolic < 120 && diastolic < 80) {
    return makeResult('normal', {
      status: 'Normal Blood Pressure',
      interpretation:
        'Excellent! Your blood pressure is in the healthy range. Keep up whatever you are doing.',
      recommendations: [
        'Continue a balanced, low-salt diet',
        'Stay physically active most days of the week',
        'Keep your regular monitoring schedule',
      ],
      nextSteps: 'Keep monitoring as advised and maintain current healthy habits.',
    });
  }

  if (systolic < 130 && diastolic < 80) {
    return makeResult('monitor', {
      status: 'Elevated Blood Pressure',
      interpretation:
        'Your blood pressure is slightly higher than ideal but not in the high range yet. This is a good time to make changes.',
      recommendations: [
        'Reduce salt and processed food intake',
        'Increase physical activity to 30 min/day',
        'Manage stress with breathing or meditation',
        'Re-check within 1–2 weeks',
      ],
      nextSteps: 'Make lifestyle changes and monitor your readings regularly.',
    });
  }

  if ((systolic >= 130 && systolic <= 139) || (diastolic >= 80 && diastolic <= 89)) {
    return makeResult('caution', {
      status: 'Stage 1 Hypertension',
      interpretation:
        'Your blood pressure is in the high range and needs attention. Left unchecked it increases heart and kidney risk.',
      recommendations: [
        'Book an appointment with your doctor',
        'Begin a low-salt DASH-style diet',
        'Monitor blood pressure daily at the same time',
        'Ask about home blood pressure monitoring',
      ],
      nextSteps:
        'Schedule a check-up with your primary doctor within a few days.',
    });
  }

  return makeResult('caution', {
    status: 'Stage 2 Hypertension',
    interpretation:
      'Your blood pressure is high and should be evaluated by a doctor soon, especially if you have diabetes, kidney disease, or heart disease.',
    recommendations: [
      'Contact your doctor today to discuss treatment',
      'Take any prescribed blood pressure medications as directed',
      'Reduce salt, caffeine, and alcohol',
    ],
    nextSteps:
      'If you have chest pain, severe headache, blurred vision, or shortness of breath, seek emergency care now.',
  });
}

export function analyzeBloodSugar(values, age) {
  const glucose = Number(values.glucose) || 0;

  if (glucose < 54) {
    return makeResult('urgent', {
      status: 'Severe Low Blood Sugar (Hypoglycemia)',
      interpretation:
        'Blood sugar this low is an emergency. Severe hypoglycemia can cause confusion, seizures, or loss of consciousness.',
      recommendations: [
        'Consume fast-acting sugar now (glucose tabs, juice, soda, or candy)',
        'Recheck in 15 minutes; if still low, repeat',
        'Have someone nearby who can help if you become confused',
      ],
      nextSteps: 'If you cannot safely eat or drink, call emergency services now.',
    });
  }

  if (glucose < 70) {
    return makeResult('caution', {
      status: 'Low Blood Sugar (Hypoglycemia)',
      interpretation:
        'Your blood sugar is too low. This can cause shakiness, sweating, confusion, or weakness.',
      recommendations: [
        'Eat or drink 15g of fast-acting carbohydrates (half a cup of juice, a few glucose tablets)',
        'Recheck your sugar after 15 minutes',
        'If you take insulin or sulfonylureas, review your dosing with your doctor',
      ],
      nextSteps: 'Seek help if symptoms worsen or you feel unable to eat.',
    });
  }

  if (glucose < 100) {
    return makeResult('normal', {
      status: 'Normal Blood Sugar',
      interpretation:
        'Your fasting blood sugar is within the normal range.',
      recommendations: [
        'Maintain a balanced diet and regular activity',
        'Keep monitoring as advised',
      ],
      nextSteps: 'Continue your current management plan.',
    });
  }

  if (glucose < 126) {
    return makeResult('monitor', {
      status: 'Pre-diabetes Range',
      interpretation:
        'Your blood sugar is higher than normal but not yet in the diabetic range. This is a warning sign worth acting on.',
      recommendations: [
        'Limit sugary drinks and refined carbohydrates',
        'Aim for 150 minutes of moderate activity per week',
        'Lose 5–7% body weight if overweight',
        'Recheck in 1–3 months',
      ],
      nextSteps: 'Discuss a prevention plan with your doctor at your next visit.',
    });
  }

  if (glucose < 200) {
    return makeResult('caution', {
      status: 'High Blood Sugar (Hyperglycemia)',
      interpretation:
        'Your blood sugar is above the diabetic target and needs attention to avoid complications.',
      recommendations: [
        'Take your diabetes medications as prescribed',
        'Drink water and check for ketones if you have diabetes',
        'Review your meal plan and portion sizes',
      ],
      nextSteps:
        'Contact your healthcare provider to adjust your management plan.',
    });
  }

  return makeResult('urgent', {
    status: 'Very High Blood Sugar',
    interpretation:
      'A blood sugar this high can lead to a serious condition called diabetic ketoacidosis (DKA), which requires urgent treatment.',
    recommendations: [
      'Seek medical evaluation today',
      'Check urine for ketones if you have a meter',
      'Drink water and stay hydrated',
      'Do not stop your insulin unless directed by a doctor',
    ],
    nextSteps:
      'If you are vomiting, have stomach pain, rapid breathing, or confusion, call emergency services now.',
  });
}

export function analyzeHeartRate(values, age) {
  const hr = Number(values.heartRate) || 0;
  const band = getHeartRateBand(age);
  const ranges = {
    infant: [100, 160],
    child: [70, 120],
    teen: [60, 100],
    adult: [60, 100],
    senior: [60, 100],
  };
  const [low, high] = ranges[band];

  if (hr === 0) {
    return makeResult('urgent', {
      status: 'No Pulse Detected',
      interpretation:
        'The device could not detect a heart rate. If you are unsure of the reading, check the device and retry.',
      recommendations: ['Recheck the reading', 'Check device contact/placement'],
      nextSteps: 'If the patient is unresponsive, call emergency services immediately.',
    });
  }

  if (hr < low) {
    return makeResult('monitor', {
      status: 'Slow Heart Rate (Bradycardia)',
      interpretation: `Your heart rate of ${hr} BPM is below the typical range for your age (${low}–${high} BPM). Some people, especially athletes, are fine with this.`,
      recommendations: [
        'Note any dizziness, fatigue, or fainting',
        'Stay hydrated and avoid heavy exertion',
        'Review with a doctor if accompanied by symptoms',
      ],
      nextSteps: 'If you faint, feel dizzy, or have chest pain, seek medical care soon.',
    });
  }

  if (hr <= high) {
    return makeResult('normal', {
      status: 'Normal Heart Rate',
      interpretation: `Your heart rate of ${hr} BPM is within the normal range for your age (${low}–${high} BPM).`,
      recommendations: ['Maintain regular activity', 'Continue monitoring as advised'],
      nextSteps: 'No action needed.',
    });
  }

  if (hr <= 120) {
    return makeResult('monitor', {
      status: 'Elevated Heart Rate (Tachycardia)',
      interpretation: `Your heart rate of ${hr} BPM is above the typical resting range. Stress, caffeine, fever, dehydration, or exertion can cause this.`,
      recommendations: [
        'Rest in a quiet place and take slow, deep breaths',
        'Hydrate and avoid caffeine',
        'Recheck after 30 minutes of rest',
      ],
      nextSteps: 'If it stays high or you feel chest pain, breathlessness, or palpitations, seek care.',
    });
  }

  if (hr <= 140) {
    return makeResult('caution', {
      status: 'High Heart Rate (Tachycardia)',
      interpretation:
        'Your heart rate is significantly elevated. This can be caused by dehydration, infection, or an underlying heart rhythm problem.',
      recommendations: [
        'Rest and recheck after 30 minutes',
        'Check temperature for fever',
        'Contact a doctor today if it persists',
      ],
      nextSteps: 'Seek medical attention if you also have chest pain or breathlessness.',
    });
  }

  return makeResult('urgent', {
    status: 'Very High Heart Rate',
    interpretation:
      'A sustained heart rate this high may indicate a serious rhythm disturbance and needs urgent evaluation.',
    recommendations: ['Seek emergency evaluation', 'Avoid exertion', 'Note any chest pain or breathlessness'],
    nextSteps: 'Go to the nearest emergency department or call emergency services.',
  });
}

export function analyzeOxygen(values, age) {
  const spo2 = Number(values.spo2) || 0;

  if (spo2 >= 95) {
    return makeResult('normal', {
      status: 'Normal Oxygen Saturation',
      interpretation:
        'Your oxygen saturation is healthy and within the normal range (95–100%).',
      recommendations: ['Continue normal activity', 'Keep monitoring as advised'],
      nextSteps: 'No action needed.',
    });
  }

  if (spo2 >= 90) {
    return makeResult('monitor', {
      status: 'Slightly Low Oxygen (Mild Hypoxemia)',
      interpretation:
        'Your oxygen level is slightly below normal (90–94%). This can happen with respiratory infections, asthma, or lung conditions.',
      recommendations: [
        'Rest and breathe slowly',
        'If you have an inhaler, use it as directed',
        'Recheck in 1–2 hours',
        'Contact your doctor if it does not improve',
      ],
      nextSteps:
        'If you also feel breathless, confused, or have bluish lips, seek care today.',
    });
  }

  if (spo2 >= 85) {
    return makeResult('caution', {
      status: 'Low Oxygen (Moderate Hypoxemia)',
      interpretation:
        'Your oxygen level is low (85–89%). This needs medical evaluation, likely with supplemental oxygen.',
      recommendations: [
        'Seek medical attention today',
        'Avoid exertion',
        'If you use home oxygen, turn it on as prescribed',
      ],
      nextSteps: 'Visit urgent care or your doctor today.',
    });
  }

  return makeResult('urgent', {
    status: 'Critically Low Oxygen',
    interpretation:
      'Your oxygen saturation is dangerously low (below 85%). This is a medical emergency requiring oxygen therapy.',
    recommendations: ['Call emergency services now', 'Keep the patient sitting upright', 'Loosen tight clothing'],
    nextSteps: 'Emergency care immediately. Do not delay.',
  });
}

export function analyzeTemperature(values, age) {
  const temp = Number(values.temperature) || 0;

  if (temp <= 0) {
    return makeResult('monitor', {
      status: 'Invalid Reading',
      interpretation: 'The device did not return a valid temperature. Recheck and try again.',
      recommendations: ['Retake the measurement', 'Ensure the thermometer is correctly placed'],
      nextSteps: 'Retry the reading.',
    });
  }

  if (temp < 95) {
    return makeResult('urgent', {
      status: 'Hypothermia',
      interpretation:
        'A temperature below 95°F is dangerously low and requires immediate medical attention.',
      recommendations: ['Move to a warm environment', 'Remove wet clothing', 'Wrap in warm blankets'],
      nextSteps: 'Call emergency services immediately.',
    });
  }

  if (temp <= 97.8) {
    return makeResult('normal', {
      status: 'Normal Temperature',
      interpretation: 'Your temperature is within the normal range.',
      recommendations: ['No action needed'],
      nextSteps: 'Continue normal routine.',
    });
  }

  if (temp < 99.2) {
    return makeResult('normal', {
      status: 'Normal Temperature',
      interpretation: 'Your temperature is within the normal range.',
      recommendations: ['No action needed'],
      nextSteps: 'Continue normal routine.',
    });
  }

  if (temp < 100.4) {
    return makeResult('monitor', {
      status: 'Slightly Elevated Temperature',
      interpretation:
        'Your temperature is a little above normal. This can happen with minor illness, warm environment, or after exercise.',
      recommendations: [
        'Rest and drink fluids',
        'Recheck in 2–4 hours',
        'Watch for other symptoms',
      ],
      nextSteps: 'Monitor and recheck. If it rises or symptoms develop, seek advice.',
    });
  }

  if (temp < 103) {
    return makeResult('monitor', {
      status: 'Fever',
      interpretation:
        'You have a fever. Most fevers from infection are not dangerous and can be managed at home with rest, fluids, and antipyretics.',
      recommendations: [
        'Rest and stay hydrated',
        'Consider paracetamol or ibuprofen per package instructions',
        'Monitor for dehydration, breathing trouble, or rash',
      ],
      nextSteps:
        'Seek care if the fever lasts more than 3 days, or if there is difficulty breathing, stiff neck, or severe headache.',
    });
  }

  if (temp < 105) {
    return makeResult('caution', {
      status: 'High Fever',
      interpretation:
        'A high fever can be a sign of a more serious infection and deserves prompt evaluation, especially in children or the elderly.',
      recommendations: [
        'Seek medical advice today',
        'Use antipyretics as directed',
        'Keep hydrated',
      ],
      nextSteps: 'See a doctor today. For a child under 3 months with fever, seek emergency care now.',
    });
  }

  return makeResult('urgent', {
    status: 'Very High Fever',
    interpretation:
      'A temperature above 105°F can be dangerous and requires urgent medical attention.',
    recommendations: ['Seek emergency care now', 'Use cool compresses', 'Antipyretics as directed'],
    nextSteps: 'Go to the nearest emergency department.',
  });
}

export function analyzeReading(readingType, values, age) {
  switch (readingType) {
    case 'blood_pressure':
      return analyzeBloodPressure(values, age);
    case 'blood_sugar':
      return analyzeBloodSugar(values, age);
    case 'heart_rate':
      return analyzeHeartRate(values, age);
    case 'oxygen_saturation':
      return analyzeOxygen(values, age);
    case 'temperature':
      return analyzeTemperature(values, age);
    default:
      return makeResult('monitor', {
        status: 'Unknown Reading Type',
        interpretation: 'We could not determine the reading type.',
        recommendations: ['Select a valid reading type'],
        nextSteps: 'Retry with a supported device type.',
      });
  }
}

export function urgencyRank(urgency) {
  return URGENCY_META[urgency]?.level ?? 0;
}
