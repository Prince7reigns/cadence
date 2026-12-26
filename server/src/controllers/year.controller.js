import { asyncHandler } from '../utils/asyncHandler.js';
import * as yearService from '../services/year.service.js';

export const getYear = asyncHandler(async (req, res) => {
  const summary = await yearService.getYear(
    req.userId,
    req.validated.params.year,
    req.validated.query.date
  );
  res.status(200).json(summary);
});
