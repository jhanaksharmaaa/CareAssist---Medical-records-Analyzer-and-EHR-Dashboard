import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { getNearbyFacilities, listFacilityTypes } from '../controllers/facilityController.js';

const router = Router();

router.get('/nearby', protect, getNearbyFacilities);
router.get('/types', protect, listFacilityTypes);

export default router;
