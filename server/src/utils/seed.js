import dotenv from 'dotenv';
import { connectDB } from '../config/db.js';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Patient from '../models/Patient.js';
import Medication from '../models/Medication.js';
import Reading from '../models/Reading.js';
import Facility from '../models/Facility.js';
import { analyzeReading } from '../services/analysisService.js';
import { getMedicineSuggestions } from '../services/medicineService.js';

dotenv.config();

const FACILITIES = [
  // ── Bengaluru ──
  { name: 'Manipal Hospital Old Airport Road', type: 'hospital', city: 'Bengaluru', specialty: ['Cardiology', 'Multi-specialty'], phone: '+91 80 2502 4444', address: '98, HAL Airport Rd, Kodihalli', lat: 12.9584, lng: 77.6489, rating: 4.4, isEmergency: true },
  { name: 'Apollo Hospitals Jayanagar', type: 'hospital', city: 'Bengaluru', specialty: ['Cardiology', 'Multi-specialty'], phone: '+91 80 2656 5656', address: '154/11, Bannerghatta Rd, Jayanagar', lat: 12.925, lng: 77.5938, rating: 4.3, isEmergency: true },
  { name: 'Fortis Hospital Bannerghatta Road', type: 'hospital', city: 'Bengaluru', specialty: ['Emergency', 'Multi-specialty'], phone: '+91 80 6621 4444', address: '154/9, Bannerghatta Rd', lat: 12.8907, lng: 77.5885, rating: 4.1, isEmergency: true },
  { name: 'Narayana Health City', type: 'hospital', city: 'Bengaluru', specialty: ['Cardiac Sciences', 'Multi-specialty'], phone: '+91 80 7122 2000', address: '258/A, Bommasandra Industrial Area', lat: 12.8793, lng: 77.5942, rating: 4.2, isEmergency: true },
  { name: 'Aster CMI Hospital', type: 'hospital', city: 'Bengaluru', specialty: ['Multi-specialty'], phone: '+91 80 4342 1000', address: 'NH-7, Hebbal', lat: 13.0327, lng: 77.5942, rating: 4.2, isEmergency: true },
  { name: 'St. John’s Medical College Hospital', type: 'hospital', city: 'Bengaluru', specialty: ['General Medicine', 'Emergency'], phone: '+91 80 4206 5000', address: 'Sarjapur Rd, John Nagar', lat: 12.9253, lng: 77.5909, rating: 4.0, isEmergency: true },
  { name: 'Apollo Pharmacy — Koramangala', type: 'pharmacy', city: 'Bengaluru', specialty: ['Pharmacy'], phone: '+91 80 4147 0700', address: '5th Block, Koramangala', lat: 12.9352, lng: 77.6245, rating: 4.2 },
  { name: 'MedPlus Pharmacy — Indiranagar', type: 'pharmacy', city: 'Bengaluru', specialty: ['Pharmacy'], phone: '+91 80 2520 8100', address: '100 Ft Rd, Indiranagar', lat: 12.9716, lng: 77.6369, rating: 4.0 },
  { name: '1mg Pharmacy — HSR Layout', type: 'pharmacy', city: 'Bengaluru', specialty: ['Pharmacy'], phone: '+91 80 4458 1000', address: 'HSR Layout, Sector 3', lat: 12.9121, lng: 77.6446, rating: 4.3 },
  { name: 'Cloudnine Clinic — Marathahalli', type: 'clinic', city: 'Bengaluru', specialty: ['Pediatrics', 'Maternity'], phone: '+91 80 4662 4662', address: 'Outer Ring Rd, Marathahalli', lat: 12.9569, lng: 77.7011, rating: 4.1 },

  // ── New Delhi ──
  { name: 'AIIMS New Delhi', type: 'hospital', city: 'Delhi', specialty: ['Multi-specialty', 'Emergency'], phone: '+91 11 2658 8500', address: 'Ansari Nagar, New Delhi', lat: 28.5672, lng: 77.21, rating: 4.4, isEmergency: true },
  { name: 'Max Super Speciality Hospital, Saket', type: 'hospital', city: 'Delhi', specialty: ['Multi-specialty'], phone: '+91 11 2651 5050', address: '1, Press Enclave Rd, Saket', lat: 28.5245, lng: 77.203, rating: 4.3, isEmergency: true },
  { name: 'Indraprastha Apollo Hospitals', type: 'hospital', city: 'Delhi', specialty: ['Cardiology', 'Multi-specialty'], phone: '+91 11 2692 5858', address: 'Sarita Vihar, Mathura Rd', lat: 28.5634, lng: 77.235, rating: 4.4, isEmergency: true },
  { name: 'Fortis Hospital, Vasant Kunj', type: 'hospital', city: 'Delhi', specialty: ['Multi-specialty'], phone: '+91 11 4277 6222', address: 'B-22, Vasant Kunj', lat: 28.526, lng: 77.158, rating: 4.2, isEmergency: true },
  { name: 'Moolchand Medcity', type: 'hospital', city: 'Delhi', specialty: ['Multi-specialty'], phone: '+91 11 4200 0000', address: 'Lala Lajpat Rai Marg, South Delhi', lat: 28.5716, lng: 77.2389, rating: 4.0, isEmergency: true },
  { name: 'Apollo Pharmacy — South Extension', type: 'pharmacy', city: 'Delhi', specialty: ['Pharmacy'], phone: '+91 11 2465 8700', address: 'South Extension Part 1', lat: 28.568, lng: 77.219, rating: 4.1 },

  // ── Mumbai ──
  { name: 'Tata Memorial Hospital', type: 'hospital', city: 'Mumbai', specialty: ['Oncology'], phone: '+91 22 2417 7000', address: 'Dr E Borges Rd, Parel', lat: 19.0407, lng: 72.8349, rating: 4.5, isEmergency: true },
  { name: 'Lilavati Hospital & Research Centre', type: 'hospital', city: 'Mumbai', specialty: ['Multi-specialty'], phone: '+91 22 2675 1000', address: 'A-791, Bandra Reclamation', lat: 19.0465, lng: 72.8287, rating: 4.4, isEmergency: true },
  { name: 'KEM Hospital', type: 'hospital', city: 'Mumbai', specialty: ['Emergency', 'Multi-specialty'], phone: '+91 22 2410 7000', address: 'Acharya Donde Marg, Parel', lat: 19.0027, lng: 72.8424, rating: 4.1, isEmergency: true },
  { name: 'Jaslok Hospital & Research Centre', type: 'hospital', city: 'Mumbai', specialty: ['Multi-specialty'], phone: '+91 22 6657 3000', address: '15, Dr G Deshmukh Marg, Pedder Rd', lat: 18.9712, lng: 72.8115, rating: 4.3, isEmergency: true },
  { name: 'MedPlus Pharmacy — Andheri West', type: 'pharmacy', city: 'Mumbai', specialty: ['Pharmacy'], phone: '+91 22 2630 5000', address: 'Andheri West, Link Rd', lat: 19.1364, lng: 72.8293, rating: 4.0 },
];

function age(dateStr) {
  const today = new Date();
  const dob = new Date(dateStr);
  let a = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) a--;
  return a;
}

async function seed() {
  await connectDB();

  // ── Clean old data (keep facilities replaceable) ──
  await Promise.all([
    User.deleteMany({}),
    Patient.deleteMany({}),
    Medication.deleteMany({}),
    Reading.deleteMany({}),
    Facility.deleteMany({}),
  ]);

  // ── Demo users (one per role) ──
  async function ensureUser(email, username, firstName, lastName, role, phone) {
    let u = await User.findOne({ email });
    if (!u) {
      u = new User({ email, username, firstName, lastName, phoneNumber: phone || '', role });
      u.setPassword('demo123');
      u.isVerified = true;
      await u.save();
      console.log(`✅ Created demo ${role}: ${email} / demo123`);
    } else {
      u.role = role;
      await u.save();
    }
    return u;
  }

  const demoUser = await ensureUser('demo@careassist.com', 'demo', 'Demo', 'Caregiver', 'caregiver', '+91 98765 43210');
  const demoDoctor = await ensureUser('demo.doctor@careassist.com', 'demo.doctor', 'Dr. Demo', 'Doctor', 'doctor', '+91 98765 43220');
  const demoPatientUser = await ensureUser('demo.patient@careassist.com', 'demo.patient', 'Demo', 'Patient', 'patient', '+91 98765 43221');

  // ── Facilities ──
  await Facility.insertMany(FACILITIES);
  console.log(`✅ Seeded ${FACILITIES.length} care facilities`);

  // ── Demo patients ──
  const demoPatients = [
    {
      firstName: 'Rajesh', lastName: 'Kumar', dateOfBirth: '1955-03-15', gender: 'male',
      phoneNumber: '+91 98765 43210', email: 'rajesh.kumar@email.com', address: '123 MG Road, Bengaluru 560001',
      bloodType: 'B+', heightCm: 170, weightKg: 72.5, allergies: 'Penicillin, Nuts',
      chronicConditions: 'Hypertension, Type 2 Diabetes',
      emergencyContact: { name: 'Priya Kumar', phone: '+91 98765 43211', relation: 'Wife' },
      primaryDoctor: { name: 'Dr. Sushmita Tyagi', phone: '+91 98765 43212', specialty: 'Cardiologist' },
      medications: [
        { name: 'Amlodipine', dosage: '5 mg', frequency: 'Once daily', times: ['08:00'], instructions: 'Take in the morning with breakfast' },
        { name: 'Metformin', dosage: '500 mg', frequency: 'Twice daily', times: ['08:00', '20:00'], instructions: 'Take with meals' },
      ],
      readings: [
        { type: 'blood_pressure', values: { systolic: 135, diastolic: 85, pulse: 78 }, notes: 'Morning reading after medication', hoursAgo: 5 },
        { type: 'blood_sugar', values: { glucose: 140 }, notes: 'Fasting glucose level', hoursAgo: 4 },
        { type: 'blood_pressure', values: { systolic: 128, diastolic: 82, pulse: 74 }, notes: 'Evening reading', hoursAgo: 26 },
      ],
    },
    {
      firstName: 'Priya', lastName: 'Sharma', dateOfBirth: '1952-08-22', gender: 'female',
      phoneNumber: '+91 98765 43213', email: 'priya.sharma@email.com', address: '456 Park Street, Delhi 110001',
      bloodType: 'A+', heightCm: 162, weightKg: 58, allergies: 'Aspirin',
      chronicConditions: 'Arthritis, Osteoporosis',
      emergencyContact: { name: 'Amit Sharma', phone: '+91 98765 43214', relation: 'Son' },
      primaryDoctor: { name: 'Dr. Rajesh Gupta', phone: '+91 98765 43215', specialty: 'Orthopedist' },
      medications: [
        { name: 'Calcium + Vitamin D', dosage: '500 mg + 200 IU', frequency: 'Twice daily', times: ['08:00', '20:00'], instructions: 'Take with meals' },
      ],
      readings: [
        { type: 'blood_pressure', values: { systolic: 120, diastolic: 75, pulse: 70 }, notes: 'Good reading today', hoursAgo: 6 },
        { type: 'oxygen_saturation', values: { spo2: 96 }, notes: 'At rest', hoursAgo: 2 },
      ],
    },
    {
      firstName: 'Amit', lastName: 'Patel', dateOfBirth: '1958-12-05', gender: 'male',
      phoneNumber: '+91 98765 43216', email: 'amit.patel@email.com', address: '789 Gandhi Nagar, Mumbai 400001',
      bloodType: 'O+', heightCm: 175, weightKg: 80, allergies: 'Dust, Pollen',
      chronicConditions: 'Asthma, COPD',
      emergencyContact: { name: 'Sunita Patel', phone: '+91 98765 43217', relation: 'Wife' },
      primaryDoctor: { name: 'Dr. Neha Joshi', phone: '+91 98765 43218', specialty: 'Pulmonologist' },
      medications: [
        { name: 'Salbutamol Inhaler', dosage: '2 puffs', frequency: 'As needed', times: ['PRN'], instructions: 'Use during breathing difficulty' },
      ],
      readings: [
        { type: 'oxygen_saturation', values: { spo2: 96 }, notes: 'Good oxygen levels', hoursAgo: 3 },
        { type: 'heart_rate', values: { heartRate: 82 }, notes: 'After walking', hoursAgo: 24 },
      ],
    },
  ];

  for (const d of demoPatients) {
    const patient = new Patient({ user: demoUser._id, ...d });
    await patient.save();

    for (const m of d.medications) {
      await new Medication({
        patient: patient._id,
        ...m,
        startDate: new Date('2025-01-15'),
      }).save();
    }

    for (const r of d.readings) {
      const patientAge = age(d.dateOfBirth);
      const analysis = analyzeReading(r.type, r.values, patientAge);
      const created = new Date(Date.now() - r.hoursAgo * 3600 * 1000);
      await new Reading({
        patient: patient._id,
        type: r.type,
        values: r.values,
        unit: { blood_pressure: 'mmHg', blood_sugar: 'mg/dL', heart_rate: 'BPM', oxygen_saturation: '%', temperature: '°F' }[r.type],
        status: analysis.status,
        interpretation: analysis.interpretation,
        urgency: analysis.urgency,
        careRequired: analysis.careRequired,
        recommendations: analysis.recommendations,
        nextSteps: analysis.nextSteps,
        suggestedMedicines: getMedicineSuggestions(r.type, r.values, analysis.urgency),
        notes: r.notes,
        confidence: 0.9,
        engine: 'manual',
        createdAt: created,
      }).save();
    }

    console.log(`✅ Patient: ${patient.fullName()} (age ${age(d.dateOfBirth)})`);  }

  // ── Demo patient's own profile (role: patient) ──
  const selfPatient = new Patient({
    user: demoPatientUser._id,
    firstName: 'Demo',
    lastName: 'Patient',
    dateOfBirth: new Date('1990-06-10'),
    gender: 'female',
    phoneNumber: '+91 98765 43221',
    email: 'demo.patient@careassist.com',
    address: '12 Lake View Road, Bengaluru 560034',
    bloodType: 'A+',
    heightCm: 163,
    weightKg: 60,
    allergies: 'None',
    chronicConditions: 'Mild hypertension',
    emergencyContact: { name: 'Rohan Patient', phone: '+91 98765 43222', relation: 'Brother' },
    primaryDoctor: { name: 'Dr. Sushmita Tyagi', phone: '+91 98765 43212', specialty: 'Cardiologist' },
  });
  await selfPatient.save();
  console.log(`✅ Patient: ${selfPatient.fullName()} (age ${age('1990-06-10')}) — demo patient profile`);

  const selfMeds = [
    { name: 'Amlodipine', dosage: '5 mg', frequency: 'Once daily', times: ['08:00'], instructions: 'Take in the morning' },
  ];
  for (const m of selfMeds) {
    await new Medication({ patient: selfPatient._id, ...m, startDate: new Date('2025-01-15') }).save();
  }

  const selfReadings = [
    { type: 'blood_pressure', values: { systolic: 132, diastolic: 84, pulse: 76 }, notes: 'Morning reading', hoursAgo: 3 },
    { type: 'heart_rate', values: { heartRate: 78 }, notes: 'At rest', hoursAgo: 8 },
  ];
  for (const r of selfReadings) {
    const analysis = analyzeReading(r.type, r.values, age('1990-06-10'));
    const created = new Date(Date.now() - r.hoursAgo * 3600 * 1000);
    await new Reading({
      patient: selfPatient._id,
      type: r.type,
      values: r.values,
      unit: { blood_pressure: 'mmHg', blood_sugar: 'mg/dL', heart_rate: 'BPM', oxygen_saturation: '%', temperature: '°F' }[r.type],
      status: analysis.status,
      interpretation: analysis.interpretation,
      urgency: analysis.urgency,
      careRequired: analysis.careRequired,
      recommendations: analysis.recommendations,
      nextSteps: analysis.nextSteps,
      suggestedMedicines: getMedicineSuggestions(r.type, r.values, analysis.urgency),
      notes: r.notes,
      confidence: 0.9,
      engine: 'manual',
      createdAt: created,
    }).save();
  }

  console.log('\n🎉 Seed complete!');
  console.log('   Caregiver: demo@careassist.com / demo123');
  console.log('   Doctor:    demo.doctor@careassist.com / demo123');
  console.log('   Patient:   demo.patient@careassist.com / demo123');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
