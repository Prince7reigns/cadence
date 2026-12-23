import { asyncHandler } from '../utils/asyncHandler.js';
import * as monthService from '../services/month.service.js';

export const getMonth = asyncHandler(async (req, res) => {
  const month = await monthService.getMonth(
    req.userId,
    req.validated.params.year,
    req.validated.params.month
  );
  res.status(200).json(month);
});
