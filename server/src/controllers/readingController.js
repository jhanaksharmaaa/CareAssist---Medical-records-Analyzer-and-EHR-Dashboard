import Patient from '../models/Patient.js';
import Reading from '../models/Reading.js';
import { READING_TYPES } from '../models/Reading.js';
import { extractReading } from '../services/ocrService.js';
import { analyzeReading } from '../services/analysisService.js';
import { getMedicineSuggestions } from '../services/medicineService.js';
import { accessiblePatientsQuery, findAccessiblePatient } from '../utils/patientAccess.js';
import path from 'path';

function getUnit(type) {
  return (
    {
      blood_pressure: 'mmHg',
      blood_sugar: 'mg/dL',
      heart_rate: 'BPM',
      oxygen_saturation: '%',
      temperature: '°F',
    }[type] || ''
  );
}

export async function analyzeReadingImage(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please upload a photo of the medical equipment' });
    }

    const patientId = req.body.patientId || req.body.patient_id;
    const readingType = (req.body.readingType || req.body.reading_type || '').toLowerCase();
    const notes = req.body.notes || '';

    if (!patientId) return res.status(400).json({ error: 'Please select a patient' });
    if (!READING_TYPES.includes(readingType)) {
      return res.status(400).json({ error: 'Please select a valid reading type' });
    }

    const patient = await findAccessiblePatient(req.user, patientId);
    if (!patient) return res.status(404).json({ error: 'Patient not found' });

    const absolutePath = path.resolve(req.file.path);
    const extraction = await extractReading(absolutePath, readingType);

    const values = extraction.values;
    const analysis = analyzeReading(readingType, values, patient.age);

    const suggestedMedicines = getMedicineSuggestions(readingType, values, analysis.urgency);

    const reading = new Reading({
      patient: patient._id,
      type: readingType,
      values,
      unit: getUnit(readingType),
      status: analysis.status,
      interpretation: analysis.interpretation,
      urgency: analysis.urgency,
      careRequired: analysis.careRequired,
      recommendations: analysis.recommendations,
      nextSteps: analysis.nextSteps,
      suggestedMedicines,
      notes,
      imagePath: `/uploads/${req.file.filename}`,
      ocrText: extraction.extractedText || '',
      confidence: extraction.confidence || 0,
      engine: extraction.engine || 'simulated',
    });

    await reading.save();

    return res.status(201).json({
      message: 'Reading analyzed successfully',
      reading: reading.toJSON(),
      analysis: {
        urgency: analysis.urgency,
        badge: analysis.badge,
        status: analysis.status,
        interpretation: analysis.interpretation,
        recommendations: analysis.recommendations,
        careRequired: analysis.careRequired,
        nextSteps: analysis.nextSteps,
      },
      extraction: {
        values,
        extractedText: extraction.extractedText,
        confidence: extraction.confidence,
        engine: extraction.engine,
      },
      patient: patient.toJSON(),
    });
  } catch (err) {
    console.error('[readings] analyze error:', err);
    return res.status(500).json({ error: 'Failed to analyze reading: ' + err.message });
  }
}

export async function reAnalyzeReading(req, res) {
  try {
    const { values } = req.body;
    const readingId = req.params.id;

    const reading = await Reading.findOne({ _id: readingId });
    if (!reading) return res.status(404).json({ error: 'Reading not found' });

    const patient = await findAccessiblePatient(req.user, reading.patient);
    if (!patient) return res.status(404).json({ error: 'Patient not found' });

    reading.values = values;
    reading.corrected = true;

    const analysis = analyzeReading(reading.type, values, patient.age);
    reading.status = analysis.status;
    reading.interpretation = analysis.interpretation;
    reading.urgency = analysis.urgency;
    reading.careRequired = analysis.careRequired;
    reading.recommendations = analysis.recommendations;
    reading.nextSteps = analysis.nextSteps;
    reading.suggestedMedicines = getMedicineSuggestions(reading.type, values, analysis.urgency);

    await reading.save();

    return res.json({
      message: 'Reading re-analyzed',
      reading: reading.toJSON(),
      analysis,
      patient: patient.toJSON(),
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to re-analyze reading' });
  }
}

export async function listReadings(req, res) {
  try {
    const patientId = req.params.patientId;
    const patient = await findAccessiblePatient(req.user, patientId);
    if (!patient) return res.status(404).json({ error: 'Patient not found' });

    const readings = await Reading.find({ patient: patient._id }).sort({ createdAt: -1 });
    return res.json({ readings });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load readings' });
  }
}

export async function getTrends(req, res) {
  try {
    const patientId = req.params.patientId;
    const type = req.query.type || 'all';

    const patient = await findAccessiblePatient(req.user, patientId);
    if (!patient) return res.status(404).json({ error: 'Patient not found' });

    const query = { patient: patient._id };
    if (type !== 'all') query.type = type;

    const readings = await Reading.find(query).sort({ createdAt: 1 });

    const series = {};
    for (const r of readings) {
      if (!series[r.type]) series[r.type] = [];
      series[r.type].push({
        date: r.createdAt,
        ...r.values,
        urgency: r.urgency,
      });
    }

    return res.json({ type, series });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load trends' });
  }
}

export async function getAlerts(req, res) {
  try {
    const patients = await Patient.find(accessiblePatientsQuery(req.user)).select('_id firstName lastName');
    const patientIds = patients.map((p) => p._id);

    const urgentReadings = await Reading.find({
      patient: { $in: patientIds },
      urgency: { $in: ['caution', 'urgent'] },
    })
      .sort({ createdAt: -1 })
      .limit(20)
      .populate('patient', 'firstName lastName');

    const alerts = urgentReadings.map((r) => ({
      id: r._id,
      patientName: r.patient?.firstName
        ? `${r.patient.firstName} ${r.patient.lastName}`
        : 'Patient',
      patientId: r.patient?._id,
      type: r.type,
      status: r.status,
      urgency: r.urgency,
      values: r.values,
      careRequired: r.careRequired,
      takenAt: r.createdAt,
    }));

    return res.json({ alerts });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load alerts' });
  }
}

export async function deleteReading(req, res) {
  try {
    const reading = await Reading.findOne({ _id: req.params.id });
    if (!reading) return res.status(404).json({ error: 'Reading not found' });
    if (!(await findAccessiblePatient(req.user, reading.patient))) {
      return res.status(404).json({ error: 'Reading not found' });
    }
    await Reading.findByIdAndDelete(reading._id);
    return res.json({ message: 'Reading deleted' });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to delete reading' });
  }
}
