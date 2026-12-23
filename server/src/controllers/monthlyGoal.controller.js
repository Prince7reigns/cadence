import { asyncHandler } from '../utils/asyncHandler.js';
import * as monthlyGoalService from '../services/monthlyGoal.service.js';

export const createGoal = asyncHandler(async (req, res) => {
  const goal = await monthlyGoalService.createGoal(
    req.userId,
    req.validated.body
  );
  res.status(201).json({ goal });
});

export const updateGoal = asyncHandler(async (req, res) => {
  const goal = await monthlyGoalService.updateGoal(
    req.userId,
    req.validated.params.id,
    req.validated.body
  );
  res.status(200).json({ goal });
});

export const deleteGoal = asyncHandler(async (req, res) => {
  const deletedId = await monthlyGoalService.deleteGoal(
    req.userId,
    req.validated.params.id
  );
  res.status(200).json({ deletedId });
});
