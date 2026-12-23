import { asyncHandler } from '../utils/asyncHandler.js';
import * as habitService from '../services/habit.service.js';

export const listHabits = asyncHandler(async (req, res) => {
  const includeArchived = req.validated.query.includeArchived === 'true';
  const habits = await habitService.listHabits(req.userId, includeArchived);
  res.status(200).json({ habits });
});

export const createHabit = asyncHandler(async (req, res) => {
  const habit = await habitService.createHabit(req.userId, req.validated.body);
  res.status(201).json({ habit });
});

export const updateHabit = asyncHandler(async (req, res) => {
  const habit = await habitService.updateHabit(
    req.userId,
    req.validated.params.id,
    req.validated.body
  );
  res.status(200).json({ habit });
});

export const archiveHabit = asyncHandler(async (req, res) => {
  const habit = await habitService.archiveHabit(
    req.userId,
    req.validated.params.id,
    req.validated.body.date
  );
  res.status(200).json({ habit });
});

export const deleteHabit = asyncHandler(async (req, res) => {
  const deletedId = await habitService.deleteHabit(
    req.userId,
    req.validated.params.id
  );
  res.status(200).json({ deletedId });
});
