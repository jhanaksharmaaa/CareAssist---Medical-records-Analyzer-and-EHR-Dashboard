import Patient from '../models/Patient.js';
import Medication from '../models/Medication.js';
import Reading from '../models/Reading.js';
import { computeReminders } from '../services/reminderService.js';
import { urgencyRank } from '../services/analysisService.js';
import { accessiblePatientsQuery } from '../utils/patientAccess.js';

export async function getDashboard(req, res) {
  try {
    const patients = await Patient.find({ ...accessiblePatientsQuery(req.user), isActive: true });
    const patientIds = patients.map((p) => p._id);

    const [medications, allReadings, recentAlerts, latestReadings] = await Promise.all([
      Medication.find({ patient: { $in: patientIds }, isActive: true }),
      Reading.find({ patient: { $in: patientIds } }).sort({ createdAt: -1 }),
      Reading.find({
        patient: { $in: patientIds },
        urgency: { $in: ['caution', 'urgent'] },
      })
        .sort({ createdAt: -1 })
        .limit(10)
        .populate('patient', 'firstName lastName'),
      Reading.aggregate([
        { $match: { patient: { $in: patientIds } } },
        { $sort: { createdAt: -1 } },
        {
          $group: {
            _id: '$patient',
            reading: { $first: '$$ROOT' },
          },
        },
        { $replaceRoot: { newRoot: '$reading' } },
      ]),
    ]);

    const patientsById = new Map(patients.map((p) => [String(p._id), p]));
    const reminders = computeReminders(medications, patientsById);

    const alerts = recentAlerts.map((r) => ({
      id: r._id,
      patientId: r.patient?._id,
      patientName: r.patient?.firstName ? `${r.patient.firstName} ${r.patient.lastName}` : 'Patient',
      type: r.type,
      status: r.status,
      urgency: r.urgency,
      values: r.values,
      careRequired: r.careRequired,
      takenAt: r.createdAt,
    }));

    const latestByPatient = {};
    for (const r of latestReadings) latestByPatient[String(r.patient)] = r;

    const patientsView = patients.map((p) => ({
      ...p.toJSON(),
      medCount: medications.filter((m) => String(m.patient) === String(p._id)).length,
      readingCount: allReadings.filter((r) => String(r.patient) === String(p._id)).length,
      latestReading: latestByPatient[String(p._id)] || null,
    }));

    const stats = {
      totalPatients: patients.length,
      totalReadings: allReadings.length,
      totalMedications: medications.length,
      activeAlerts: alerts.length,
      urgentAlerts: alerts.filter((a) => a.urgency === 'urgent').length,
      dueReminders: reminders.length,
      overdueReminders: reminders.filter((r) => r.overdue).length,
      criticalAlert: alerts.some((a) => a.urgency === 'urgent'),
    };

    const medSchedule = medications.map((m) => {
      const patient = patientsById.get(String(m.patient));
      return {
        id: m._id,
        name: m.name,
        dosage: m.dosage,
        frequency: m.frequency,
        times: m.times,
        instructions: m.instructions,
        patientId: m.patient,
        patientName: patient?.fullName ? patient.fullName() : 'Patient',
        takenDoses: m.takenDoses || [],
        isActive: m.isActive,
      };
    });

    return res.json({ stats, patients: patientsView, alerts, reminders, medSchedule });
  } catch (err) {
    console.error('[dashboard] error:', err);
    return res.status(500).json({ error: 'Failed to load dashboard' });
  }
}
