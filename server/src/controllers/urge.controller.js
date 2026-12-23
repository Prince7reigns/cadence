import { asyncHandler } from '../utils/asyncHandler.js';
import * as urgeService from '../services/urge.service.js';

export const createUrge = asyncHandler(async (req, res) => {
  const urge = await urgeService.createUrge(req.userId, req.validated.body);
  res.status(201).json({ urge });
});

export const listUrges = asyncHandler(async (req, res) => {
  const result = await urgeService.listUrges(req.userId, req.validated.query);
  res.status(200).json(result);
});

export const deleteUrge = asyncHandler(async (req, res) => {
  const deletedId = await urgeService.deleteUrge(
    req.userId,
    req.validated.params.id
  );
  res.status(200).json({ deletedId });
});
