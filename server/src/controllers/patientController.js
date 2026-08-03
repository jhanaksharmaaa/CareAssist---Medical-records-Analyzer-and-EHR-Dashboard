import Patient from '../models/Patient.js';
import Medication from '../models/Medication.js';
import Reading from '../models/Reading.js';
import { accessiblePatientsQuery, findAccessiblePatient, isPatient } from '../utils/patientAccess.js';

function buildPatientPayload(p) {
  return p.toJSON();
}

export async function listPatients(req, res) {
  try {
    const patients = await Patient.find({ ...accessiblePatientsQuery(req.user), isActive: true }).sort({ createdAt: -1 });

    const enriched = await Promise.all(
      patients.map(async (p) => {
        const [medCount, latestReading] = await Promise.all([
          Medication.countDocuments({ patient: p._id, isActive: true }),
          Reading.findOne({ patient: p._id }).sort({ createdAt: -1 }).lean(),
        ]);
        return {
          ...buildPatientPayload(p),
          medCount,
          readingCount: await Reading.countDocuments({ patient: p._id }),
          latestReading,
        };
      })
    );

    return res.json({ patients: enriched });
  } catch (err) {
    console.error('[patients] list error:', err);
    return res.status(500).json({ error: 'Failed to load patients' });
  }
}

export async function getPatient(req, res) {
  try {
    const patient = await findAccessiblePatient(req.user, req.params.id);
    if (!patient) return res.status(404).json({ error: 'Patient not found' });

    const [medications, readings] = await Promise.all([
      Medication.find({ patient: patient._id }).sort({ createdAt: -1 }),
      Reading.find({ patient: patient._id }).sort({ createdAt: -1 }).limit(50),
    ]);

    return res.json({ patient: buildPatientPayload(patient), medications, readings });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load patient' });
  }
}

export async function createPatient(req, res) {
  try {
    if (isPatient(req.user)) {
      return res.status(403).json({ error: 'Patients manage their own profile only' });
    }
    const { firstName, lastName, dateOfBirth, gender } = req.body;
    if (!firstName || !lastName || !dateOfBirth || !gender) {
      return res.status(400).json({ error: 'First name, last name, date of birth and gender are required' });
    }

    const patient = new Patient({
      user: req.user.id,
      firstName,
      lastName,
      dateOfBirth: new Date(dateOfBirth),
      gender,
      phoneNumber: req.body.phoneNumber || '',
      email: req.body.email || '',
      address: req.body.address || '',
      bloodType: req.body.bloodType || '',
      heightCm: req.body.heightCm || null,
      weightKg: req.body.weightKg || null,
      allergies: req.body.allergies || '',
      chronicConditions: req.body.chronicConditions || '',
      emergencyContact: {
        name: req.body.emergencyContactName || '',
        phone: req.body.emergencyContactPhone || '',
        relation: req.body.emergencyContactRelation || '',
      },
      primaryDoctor: {
        name: req.body.primaryDoctorName || '',
        phone: req.body.primaryDoctorPhone || '',
        specialty: req.body.primaryDoctorSpecialty || '',
      },
    });

    await patient.save();
    return res.status(201).json({ message: 'Patient added', patient: buildPatientPayload(patient) });
  } catch (err) {
    console.error('[patients] create error:', err);
    return res.status(500).json({ error: 'Failed to add patient' });
  }
}

export async function updatePatient(req, res) {
  try {
    const patient = await findAccessiblePatient(req.user, req.params.id);
    if (!patient) return res.status(404).json({ error: 'Patient not found' });

    const fields = [
      'firstName', 'lastName', 'gender', 'phoneNumber', 'email', 'address',
      'bloodType', 'heightCm', 'weightKg', 'allergies', 'chronicConditions', 'notes',
    ];
    for (const f of fields) {
      if (req.body[f] !== undefined) patient[f] = req.body[f];
    }
    if (req.body.dateOfBirth) patient.dateOfBirth = new Date(req.body.dateOfBirth);
    if (req.body.emergencyContactName !== undefined) patient.emergencyContact.name = req.body.emergencyContactName;
    if (req.body.emergencyContactPhone !== undefined) patient.emergencyContact.phone = req.body.emergencyContactPhone;
    if (req.body.emergencyContactRelation !== undefined) patient.emergencyContact.relation = req.body.emergencyContactRelation;
    if (req.body.primaryDoctorName !== undefined) patient.primaryDoctor.name = req.body.primaryDoctorName;
    if (req.body.primaryDoctorPhone !== undefined) patient.primaryDoctor.phone = req.body.primaryDoctorPhone;
    if (req.body.primaryDoctorSpecialty !== undefined) patient.primaryDoctor.specialty = req.body.primaryDoctorSpecialty;

    await patient.save();
    return res.json({ message: 'Patient updated', patient: buildPatientPayload(patient) });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update patient' });
  }
}

export async function deletePatient(req, res) {
  try {
    const patient = await findAccessiblePatient(req.user, req.params.id);
    if (!patient) return res.status(404).json({ error: 'Patient not found' });

    await Promise.all([
      Medication.deleteMany({ patient: patient._id }),
      Reading.deleteMany({ patient: patient._id }),
    ]);
    await Patient.findByIdAndDelete(patient._id);

    return res.json({ message: 'Patient deleted' });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to delete patient' });
  }
}
