import { ApiError } from '../utils/ApiError.js';
import * as monthlyGoalRepository from '../repositories/monthlyGoal.repository.js';

function notFoundError() {
  return new ApiError(404, 'NOT_FOUND', 'Monthly goal not found');
}

function conflictError() {
  return new ApiError(
    409,
    'CONFLICT',
    'A goal with this title already exists for this month'
  );
}

function toGoalDto(goal) {
  return {
    id: goal._id.toString(),
    year: goal.year,
    month: goal.month,
    title: goal.title,
    targetValue: goal.targetValue,
    currentValue: goal.currentValue,
    unit: goal.unit,
    status: goal.status,
    order: goal.order,
  };
}

function rethrowDuplicateTitle(error) {
  if (error?.code === 11000) throw conflictError();
  throw error;
}

export async function createGoal(userId, goalData) {
  try {
    const goal = await monthlyGoalRepository.create(userId, goalData);
    return toGoalDto(goal);
  } catch (error) {
    rethrowDuplicateTitle(error);
  }
}

export async function updateGoal(userId, id, updates) {
  const existing = await monthlyGoalRepository.findByIdForUser(userId, id);
  if (!existing) throw notFoundError();

  try {
    const goal = await monthlyGoalRepository.updateById(userId, id, updates);
    if (!goal) throw notFoundError();
    return toGoalDto(goal);
  } catch (error) {
    rethrowDuplicateTitle(error);
  }
}

export async function deleteGoal(userId, id) {
  const goal = await monthlyGoalRepository.deleteById(userId, id);
  if (!goal) throw notFoundError();
  return goal._id.toString();
}
