import { Response, Router } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth.middleware';
import { AppError, asyncHandler } from '../middleware/error.middleware';
import { validateBody } from '../middleware/validate.middleware';
import { SearchHistory } from '../models/SearchHistory';
import { User } from '../models/User';

const router = Router();

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100),
  college: z.string().trim().max(150).optional(),
});

router.patch(
  '/profile',
  requireAuth,
  validateBody(updateProfileSchema),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { name, college } = req.body as { name: string; college?: string };
    const user = await User.findByIdAndUpdate(
      req.user?.userId,
      { name: name.trim(), college: college?.trim() || undefined },
      { new: true }
    );
    if (!user) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }
    res.json({
      success: true,
      data: {
        user: {
          id: String(user._id),
          name: user.name,
          email: user.email ?? null,
          mobile: user.mobile ?? null,
          college: user.college ?? null,
        },
      },
    });
  })
);

router.get(
  '/history',
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const history = await SearchHistory.find({ userId: req.user?.userId })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();
    res.json({ success: true, data: { history } });
  })
);

export default router;
