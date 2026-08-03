import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import {
  listPatients,
  getPatient,
  createPatient,
  updatePatient,
  deletePatient,
} from '../controllers/patientController.js';

const router = Router();

router.use(protect);

router.route('/').get(listPatients).post(createPatient);
router.route('/:id').get(getPatient).put(updatePatient).delete(deletePatient);

export default router;
