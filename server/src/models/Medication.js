import mongoose from 'mongoose';

const medicationSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
    name: { type: String, required: true, trim: true },
    dosage: { type: String, default: '' },
    frequency: { type: String, default: 'Once daily' },
    times: { type: [String], default: [] },
    instructions: { type: String, default: '' },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
    takenDoses: {
      type: [
        {
          date: { type: String, required: true }, // YYYY-MM-DD
          times: { type: [String], default: [] },
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

medicationSchema.index({ patient: 1, isActive: 1 });

export default mongoose.model('Medication', medicationSchema);
