import Medication from '../models/Medication.js';
import Patient from '../models/Patient.js';
import { findAccessiblePatient } from '../utils/patientAccess.js';

async function assertMedicationAccess(req, res, medication) {
  if (!medication) return res.status(404).json({ error: 'Medication not found' });
  const patient = await findAccessiblePatient(req.user, medication.patient);
  if (!patient) return res.status(404).json({ error: 'Medication not found' });
  return patient;
}

export async function createMedication(req, res) {
  try {
    const { patientId, name, dosage, frequency, times, instructions, startDate, endDate } = req.body;

    if (!patientId || !name) {
      return res.status(400).json({ error: 'Patient and medication name are required' });
    }

    const patient = await findAccessiblePatient(req.user, patientId);
    if (!patient) return res.status(404).json({ error: 'Patient not found' });

    const medication = new Medication({
      patient: patient._id,
      name,
      dosage: dosage || '',
      frequency: frequency || 'Once daily',
      times: Array.isArray(times) ? times : times ? String(times).split(',').map((t) => t.trim()) : [],
      instructions: instructions || '',
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
      isActive: true,
    });

    await medication.save();
    return res.status(201).json({ message: 'Medication added', medication });
  } catch (err) {
    console.error('[medications] create error:', err);
    return res.status(500).json({ error: 'Failed to add medication' });
  }
}

export async function listMedications(req, res) {
  try {
    const patientId = req.params.patientId;
    const patient = await findAccessiblePatient(req.user, patientId);
    if (!patient) return res.status(404).json({ error: 'Patient not found' });

    const medications = await Medication.find({ patient: patient._id }).sort({ isActive: -1, createdAt: -1 });
    return res.json({ medications });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load medications' });
  }
}

export async function updateMedication(req, res) {
  try {
    const med = await Medication.findById(req.params.id);
    if (!(await assertMedicationAccess(req, res, med))) return;

    const fields = ['name', 'dosage', 'frequency', 'instructions', 'isActive'];
    for (const f of fields) {
      if (req.body[f] !== undefined) med[f] = req.body[f];
    }
    if (req.body.times !== undefined) med.times = Array.isArray(req.body.times) ? req.body.times : [];
    if (req.body.startDate !== undefined) med.startDate = req.body.startDate ? new Date(req.body.startDate) : null;
    if (req.body.endDate !== undefined) med.endDate = req.body.endDate ? new Date(req.body.endDate) : null;

    await med.save();
    return res.json({ message: 'Medication updated', medication: med });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update medication' });
  }
}

export async function toggleDoseTaken(req, res) {
  try {
    const med = await Medication.findById(req.params.id);
    if (!(await assertMedicationAccess(req, res, med))) return;

    const { date, time, taken } = req.body;
    if (!date || !time) return res.status(400).json({ error: 'Date and time required' });

    let dose = med.takenDoses.find((d) => d.date === date);
    if (!dose) {
      dose = { date, times: [] };
      med.takenDoses.push(dose);
    }

    const idx = dose.times.indexOf(time);
    if (taken && idx === -1) dose.times.push(time);
    if (!taken && idx !== -1) dose.times.splice(idx, 1);

    await med.save();
    return res.json({ message: 'Dose updated', medication: med });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update dose' });
  }
}

export async function deleteMedication(req, res) {
  try {
    const med = await Medication.findById(req.params.id);
    if (!(await assertMedicationAccess(req, res, med))) return;
    await Medication.findByIdAndDelete(med._id);
    return res.json({ message: 'Medication deleted' });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to delete medication' });
  }
}
