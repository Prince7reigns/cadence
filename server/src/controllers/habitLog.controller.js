import { asyncHandler } from '../utils/asyncHandler.js';
import * as habitLogService from '../services/habitLog.service.js';

export const upsertHabitLog = asyncHandler(async (req, res) => {
  const result = await habitLogService.upsertHabitLog(
    req.userId,
    req.validated.body
  );
  res.status(200).json(result);
});

export const deleteHabitLog = asyncHandler(async (req, res) => {
  const result = await habitLogService.deleteHabitLog(
    req.userId,
    req.validated.query
  );
  res.status(200).json(result);
});
