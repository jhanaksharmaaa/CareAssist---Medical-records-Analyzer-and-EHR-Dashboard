/**
 * Medication reminder service.
 * Computes which scheduled doses are due / overdue right now for each patient.
 */

export function computeReminders(medications, patientsById) {
  const now = new Date();
  const todayStr = toDateStr(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const reminders = [];

  for (const med of medications) {
    if (!med.isActive) continue;
    if (med.endDate && new Date(med.endDate) < now) continue;

    const patient = patientsById.get(String(med.patient)) || patientsById.get(med.patient);
    const taken = med.takenDoses?.find((d) => d.date === todayStr);
    const takenTimes = new Set(taken?.times || []);

    for (const timeStr of med.times || []) {
      if (!timeStr || timeStr.toUpperCase() === 'PRN') continue;

      const [h, m] = timeStr.split(':').map(Number);
      if (isNaN(h) || isNaN(m)) continue;
      const doseMinutes = h * 60 + m;

      if (doseMinutes <= nowMinutes && !takenTimes.has(timeStr)) {
        const overdue = nowMinutes - doseMinutes > 60;
        reminders.push({
          id: `${med._id}-${todayStr}-${timeStr}`,
          medicationId: med._id,
          medicationName: med.name,
          dosage: med.dosage,
          time: timeStr,
          instructions: med.instructions || '',
          patientId: med.patient,
          patientName: patient?.fullName ? patient.fullName() : 'Patient',
          dueAt: timeStr,
          overdue,
          minutesLate: nowMinutes - doseMinutes,
        });
      }
    }
  }

  reminders.sort((a, b) => {
    if (a.overdue !== b.overdue) return a.overdue ? -1 : 1;
    return b.minutesLate - a.minutesLate;
  });

  return reminders;
}

export function toDateStr(date) {
  const d = new Date(date);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}
