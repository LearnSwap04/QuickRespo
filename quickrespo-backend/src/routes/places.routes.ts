import { Router } from 'express';
import { z } from 'zod';
import {
  geocodeLocation,
  getCategories,
  getNearbyPlaces,
  getPlaceDetails,
} from '../controllers/places.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { asyncHandler } from '../middleware/error.middleware';
import { validateQuery } from '../middleware/validate.middleware';

const router = Router();

const nearbyQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  category: z.string().trim().min(1),
  radius: z.coerce.number().min(200).max(50000).default(3000),
});

const geocodeQuerySchema = z.object({
  q: z.string().trim().min(2, 'Enter at least 2 characters to search'),
});

router.get('/categories', requireAuth, asyncHandler(getCategories));

router.get(
  '/nearby',
  requireAuth,
  validateQuery(nearbyQuerySchema),
  asyncHandler(getNearbyPlaces)
);

router.get(
  '/geocode',
  requireAuth,
  validateQuery(geocodeQuerySchema),
  asyncHandler(geocodeLocation)
);

router.get('/:id', requireAuth, asyncHandler(getPlaceDetails));

export default router;
