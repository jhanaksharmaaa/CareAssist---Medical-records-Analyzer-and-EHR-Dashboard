import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import {
  createMedication,
  listMedications,
  updateMedication,
  toggleDoseTaken,
  deleteMedication,
} from '../controllers/medicationController.js';

const router = Router();

router.use(protect);

router.route('/').post(createMedication);
router.get('/patient/:patientId', listMedications);
router.put('/:id', updateMedication);
router.post('/:id/dose', toggleDoseTaken);
router.delete('/:id', deleteMedication);

export default router;
