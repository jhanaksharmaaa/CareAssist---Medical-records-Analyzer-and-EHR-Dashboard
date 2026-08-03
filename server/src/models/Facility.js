import mongoose from 'mongoose';

const facilitySchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    type: {
      type: String,
      enum: ['hospital', 'clinic', 'pharmacy', 'emergency'],
      required: true,
    },
    city: { type: String, required: true },
    specialty: { type: [String], default: [] },
    phone: { type: String, default: '' },
    address: { type: String, default: '' },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    rating: { type: Number, default: 4.0, min: 0, max: 5 },
    hours: { type: String, default: 'Open 24 hours' },
    isEmergency: { type: Boolean, default: false },
  },
  { timestamps: true }
);

facilitySchema.index({ type: 1, city: 1 });

export default mongoose.model('Facility', facilitySchema);
