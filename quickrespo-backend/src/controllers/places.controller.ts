import { Request, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { AppError } from '../middleware/error.middleware';
import { SearchHistory } from '../models/SearchHistory';
import {
  geocodeAddress,
  getPlaceById,
  searchNearbyPlaces,
} from '../services/olamaps.service';
import { CATEGORIES, getCategoryConfig } from '../utils/categoryMap';

export async function getCategories(_req: Request, res: Response): Promise<void> {
  const categories = CATEGORIES.map(({ id, label, icon, color, isEmergency }) => ({
    id,
    label,
    icon,
    color,
    isEmergency: Boolean(isEmergency),
  }));

  res.status(200).json({
    success: true,
    data: { categories },
  });
}

export async function getNearbyPlaces(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const { lat, lng, category, radius } = (
    req as AuthenticatedRequest & {
      validatedQuery: {
        lat: number;
        lng: number;
        category: string;
        radius: number;
      };
    }
  ).validatedQuery;

  const categoryConfig = getCategoryConfig(category);
  if (!categoryConfig) {
    throw new AppError(`Unsupported category: ${category}`, 400, 'INVALID_CATEGORY');
  }

  const places = await searchNearbyPlaces(lat, lng, categoryConfig.id, radius);

  if (req.user?.userId) {
    SearchHistory.create({
      userId: req.user.userId,
      category: categoryConfig.id,
      radiusKm: Number((radius / 1000).toFixed(2)),
      lat,
      lng,
    }).catch((err) => {
      console.warn('[SearchHistory] Failed to save:', (err as Error).message);
    });
  }

  res.status(200).json({
    success: true,
    data: {
      places,
      total: places.length,
      category: categoryConfig.id,
      radiusMeters: radius,
    },
  });
}

export async function getPlaceDetails(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const place = await getPlaceById(String(id));
  if (!place) {
    throw new AppError('Place details not found', 404, 'PLACE_NOT_FOUND');
  }

  res.status(200).json({
    success: true,
    data: { place },
  });
}

export async function geocodeLocation(req: Request, res: Response): Promise<void> {
  const { q } = (
    req as Request & { validatedQuery: { q: string } }
  ).validatedQuery;
  const locations = await geocodeAddress(q);
  res.status(200).json({
    success: true,
    data: { locations },
  });
}
