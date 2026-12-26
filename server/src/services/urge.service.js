import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { resolveLocalDate } from '../utils/dateUtils.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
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

function summarizeCounts(total, outcomeGroups) {
  const summary = {
    total,
    resisted: 0,
    delayed: 0,
    acted: 0,
    resistancePct: 0,
  };
  for (const group of outcomeGroups) {
    if (group?._id && Object.hasOwn(summary, group._id)) {
      summary[group._id] = group.count;
    }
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
  const { page, limit, skip } = parsePagination(query, {
    defaultLimit: 10,
    maxLimit: 50,
  });

  const userObjectId =
    typeof userId === 'string' ? new mongoose.Types.ObjectId(userId) : userId;

  let filter;
  if (query.date) {
    filter = { userId: userObjectId, date: query.date };
  } else {
    const currentDate = resolveLocalDate(undefined, env.DEFAULT_TIMEZONE);
    const year = query.year ?? Number(currentDate.slice(0, 4));
    const month = query.month ?? Number(currentDate.slice(5, 7));
    filter = { userId: userObjectId, year, month };
  }

  const [urges, total, outcomeGroups] = await urgeRepository.findPaginatedByFilter(
    filter,
    { skip, limit }
  );

  return {
    urges: urges.map(toUrgeDto),
    summary: summarizeCounts(total, outcomeGroups),
    pagination: buildPaginationMeta({ page, limit, total }),
  };
}

export async function deleteUrge(userId, id) {
  const existing = await urgeRepository.findByIdForUser(userId, id);
  if (!existing) throw notFoundError();
  const deleted = await urgeRepository.deleteByIdForUser(userId, id);
  if (!deleted) throw notFoundError();
  return deleted._id.toString();
}
