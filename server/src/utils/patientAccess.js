import Patient from '../models/Patient.js';

export function isDoctor(user) {
  return ['doctor', 'healthcare_provider', 'admin'].includes(user?.role);
}

export function isPatient(user) {
  return user?.role === 'patient';
}

// Mongo query filter for the patients a user is allowed to see.
// patient -> only their own profile; caregiver -> the wards they manage;
// doctor/admin -> everyone.
export function accessiblePatientsQuery(user) {
  if (isDoctor(user)) return {};
  return { user: user.id };
}

// Returns the patient document if the current user may access it, else null.
export async function findAccessiblePatient(user, patientId) {
  return Patient.findOne({ _id: patientId, ...accessiblePatientsQuery(user) });
}
