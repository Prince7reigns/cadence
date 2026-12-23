import { asyncHandler } from '../utils/asyncHandler.js';
import * as todayService from '../services/today.service.js';

export const getToday = asyncHandler(async (req, res) => {
  const payload = await todayService.getToday(
    req.userId,
    req.validated.query.date
  );
  res.status(200).json(payload);
});
