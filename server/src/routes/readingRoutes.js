import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import {
  analyzeReadingImage,
  reAnalyzeReading,
  listReadings,
  getTrends,
  getAlerts,
  deleteReading,
} from '../controllers/readingController.js';

const router = Router();

router.use(protect);

router.post('/analyze', upload.single('image'), analyzeReadingImage);
router.get('/alerts', getAlerts);
router.get('/trends/:patientId', getTrends);
router.get('/patient/:patientId', listReadings);
router.post('/:id/reanalyze', reAnalyzeReading);
router.delete('/:id', deleteReading);

export default router;
