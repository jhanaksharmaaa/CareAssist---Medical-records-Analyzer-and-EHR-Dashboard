import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import path from 'path';
import { fileURLToPath } from 'url';
import { connectDB } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import patientRoutes from './routes/patientRoutes.js';
import readingRoutes from './routes/readingRoutes.js';
import medicationRoutes from './routes/medicationRoutes.js';
import facilityRoutes from './routes/facilityRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || 'server/uploads');

// ── Middleware ──────────────────────────────────────────────
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Static uploads
app.use('/uploads', express.static(UPLOAD_DIR));

// ── Health ──────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'CareAssist MERN API',
    version: '2.0.0',
    uptime: process.uptime(),
    features: [
      'Photo-based medical reading extraction (OCR)',
      'AI medical analysis with urgency classification',
      'Medication management & smart reminders',
      'Nearby care locator with integrated maps',
      'Health trend charts',
      'Emergency alerts',
      'Multi-patient management',
    ],
    supportedReadings: [
      'Blood Pressure',
      'Blood Sugar / Glucose',
      'Heart Rate',
      'Oxygen Saturation (SpO2)',
      'Temperature',
    ],
  });
});

// ── API Routes ──────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/readings', readingRoutes);
app.use('/api/medications', medicationRoutes);
app.use('/api/facilities', facilityRoutes);
app.use('/api/dashboard', dashboardRoutes);

// ── 404 / errors ────────────────────────────────────────────
app.use('/api', (req, res) => res.status(404).json({ error: 'API route not found' }));

app.use((err, req, res, next) => {
  console.error('[server] error:', err.message);
  const status = err.status || 500;
  res.status(status).json({ error: err.message || 'Internal server error' });
});

// ── Start ───────────────────────────────────────────────────
async function start() {
  await connectDB();
  app.listen(PORT, () => {
    console.log('='.repeat(64));
    console.log('🏥 CareAssist Medical Equipment Analyzer — MERN v2.0');
    console.log(`🚀 API server running: http://localhost:${PORT}`);
    console.log(`📷 OCR engine: tesseract.js (with offline fallback)`);
    console.log(`🗺️  Nearby care + integrated maps enabled`);
    console.log('🔐 Demo logins:');
    console.log('   Caregiver  → demo@careassist.com / demo123');
    console.log('   Doctor     → demo.doctor@careassist.com / demo123');
    console.log('   Patient    → demo.patient@careassist.com / demo123');
    console.log('='.repeat(64));
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
