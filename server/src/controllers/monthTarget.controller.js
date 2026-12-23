import { asyncHandler } from '../utils/asyncHandler.js';
import * as habitService from '../services/habit.service.js';

export const upsertMonthlyTarget = asyncHandler(async (req, res) => {
  const target = await habitService.upsertMonthlyTarget(
    req.userId,
    req.validated.params,
    req.validated.body.targetCount
  );
  res.status(200).json({ target });
});
