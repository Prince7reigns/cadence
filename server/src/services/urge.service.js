import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { resolveLocalDate } from '../utils/dateUtils.js';
import * as urgeRepository from '../repositories/urgeLog.repository.js';

function notFoundError() {
  return new ApiError(404, 'NOT_FOUND', 'Urge log not found');
}

function toUrgeDto(urge) {
  return {
    id: urge._id.toString(),
    date: urge.date,
    category: urge.category,
    intensity: urge.intensity,
    outcome: urge.outcome,
    trigger: urge.trigger,
    note: urge.note,
    occurredAt: urge.occurredAt.toISOString(),
  };
}

function summarize(urges) {
  const summary = {
    total: urges.length,
    resisted: 0,
    delayed: 0,
    acted: 0,
    resistancePct: 0,
  };
  for (const urge of urges) {
    summary[urge.outcome] += 1;
  }
  if (summary.total > 0) {
    summary.resistancePct =
      Math.round((summary.resisted / summary.total) * 1000) / 10;
  }
  return summary;
}

export async function createUrge(userId, urgeData) {
  const date = resolveLocalDate(urgeData.date, env.DEFAULT_TIMEZONE);
  const urge = await urgeRepository.create(userId, {
    ...urgeData,
    date,
    year: Number(date.slice(0, 4)),
    month: Number(date.slice(5, 7)),
  });
  return toUrgeDto(urge);
}

export async function listUrges(userId, query) {
  let urges;
  if (query.date) {
    urges = await urgeRepository.findByUserAndDate(userId, query.date);
  } else {
    const currentDate = resolveLocalDate(undefined, env.DEFAULT_TIMEZONE);
    const year = query.year ?? Number(currentDate.slice(0, 4));
    const month = query.month ?? Number(currentDate.slice(5, 7));
    urges = await urgeRepository.findByUserAndMonth(userId, year, month);
  }

  return {
    urges: urges.map(toUrgeDto),
    summary: summarize(urges),
  };
}

export async function deleteUrge(userId, id) {
  const existing = await urgeRepository.findByIdForUser(userId, id);
  if (!existing) throw notFoundError();
  const deleted = await urgeRepository.deleteByIdForUser(userId, id);
  if (!deleted) throw notFoundError();
  return deleted._id.toString();
}
