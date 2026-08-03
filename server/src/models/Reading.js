import mongoose from 'mongoose';

const READING_TYPES = [
  'blood_pressure',
  'blood_sugar',
  'heart_rate',
  'oxygen_saturation',
  'temperature',
];

const readingSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
    type: { type: String, enum: READING_TYPES, required: true },
    values: { type: mongoose.Schema.Types.Mixed, required: true },
    unit: { type: String, default: '' },

    status: { type: String, default: '' },
    interpretation: { type: String, default: '' },
    urgency: {
      type: String,
      enum: ['normal', 'monitor', 'caution', 'urgent'],
      default: 'normal',
    },
    careRequired: { type: String, default: '' },
    recommendations: { type: [String], default: [] },
    nextSteps: { type: String, default: '' },
    suggestedMedicines: { type: mongoose.Schema.Types.Mixed, default: [] },

    notes: { type: String, default: '' },
    imagePath: { type: String, default: '' },
    ocrText: { type: String, default: '' },
    confidence: { type: Number, default: 0 },
    engine: { type: String, enum: ['ocr', 'simulated', 'manual'], default: 'manual' },
    corrected: { type: Boolean, default: false },
  },
  { timestamps: true }
);

readingSchema.index({ patient: 1, createdAt: -1 });

export default mongoose.model('Reading', readingSchema);
export { READING_TYPES };
