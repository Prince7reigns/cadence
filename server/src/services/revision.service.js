import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { addCalendarDays, resolveLocalDate } from '../utils/dateUtils.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import * as revisionRepository from '../repositories/revision.repository.js';

const STAGE_ORDER = ['1d', '3d', '7d', '14d', 'mastered'];
const STAGE_DAYS = {
  '1d': 1,
  '3d': 3,
  '7d': 7,
  '14d': 14,
};

function notFoundError() {
  return new ApiError(404, 'NOT_FOUND', 'Revision topic not found');
}

function conflictError() {
  return new ApiError(
    409,
    'CONFLICT',
    'An active revision topic with this title already exists in this subject'
  );
}

function rethrowDuplicateTitle(error) {
  if (error?.code === 11000) throw conflictError();
  throw error;
}

function daysBetween(fromDate, toDate) {
  const [fromY, fromM, fromD] = fromDate.split('-').map(Number);
  const [toY, toM, toD] = toDate.split('-').map(Number);
  const fromUtc = Date.UTC(fromY, fromM - 1, fromD);
  const toUtc = Date.UTC(toY, toM - 1, toD);
  return Math.round((toUtc - fromUtc) / 86400000);
}

function isDueTopic(topic, date) {
  return (
    topic.stage !== 'mastered' &&
    topic.nextReviewDate !== null &&
    topic.nextReviewDate <= date
  );
}

function isUpcomingTopic(topic, date) {
  return (
    topic.stage !== 'mastered' &&
    topic.nextReviewDate !== null &&
    topic.nextReviewDate > date
  );
}

function toTopicDto(topic, referenceDate) {
  const anchorDate = topic.lastReviewedDate ?? topic.createdDate;
  const daysSinceLastReview = Math.max(0, daysBetween(anchorDate, referenceDate));
  const priorityScore = daysSinceLastReview + topic.effortWeight * 5;

  return {
    id: topic._id.toString(),
    title: topic.title,
    prompt: topic.prompt,
    answer: topic.answer,
    subject: topic.subject,
    effortWeight: topic.effortWeight,
    stage: topic.stage,
    createdDate: topic.createdDate,
    lastReviewedDate: topic.lastReviewedDate ?? null,
    lastReviewedAt: topic.lastReviewedAt
      ? topic.lastReviewedAt.toISOString()
      : null,
    lastReviewNote: topic.lastReviewNote || '',
    nextReviewDate: topic.nextReviewDate ?? null,
    reviewCount: topic.reviewCount,
    daysSinceLastReview,
    priorityScore,
    archivedAt: topic.archivedAt ? topic.archivedAt.toISOString() : null,
  };
}

export async function listRevisions(userId, query) {
  const date = resolveLocalDate(query.date, env.DEFAULT_TIMEZONE);
  const includeArchived = query.includeArchived === 'true';
  const topics = await revisionRepository.findByUser(userId, {
    includeArchived,
  });

  const activeTopics = topics.filter((topic) => !topic.archivedAt);
  const counts = {
    due: activeTopics.filter((topic) => isDueTopic(topic, date)).length,
    upcoming: activeTopics.filter((topic) => isUpcomingTopic(topic, date)).length,
    mastered: activeTopics.filter((topic) => topic.stage === 'mastered').length,
    total: activeTopics.length,
  };

  let filtered = topics;
  if (query.subject && query.subject !== 'All') {
    filtered = filtered.filter((topic) => topic.subject === query.subject);
  }

  if (query.filter === 'due') {
    filtered = filtered.filter((topic) => isDueTopic(topic, date));
  } else if (query.filter === 'upcoming') {
    filtered = filtered.filter((topic) => isUpcomingTopic(topic, date));
  } else if (query.filter === 'mastered') {
    filtered = filtered.filter((topic) => topic.stage === 'mastered');
  }

  const { page, limit, skip } = parsePagination(query, {
    defaultLimit: 12,
    maxLimit: 50,
  });

  // Sort by runtime-computed priorityScore before slicing so ranking stays exact across pages.
  const sorted = filtered
    .map((topic) => toTopicDto(topic, date))
    .sort((left, right) => {
      if (right.priorityScore !== left.priorityScore) {
        return right.priorityScore - left.priorityScore;
      }
      const leftDate = left.nextReviewDate || '9999-12-31';
      const rightDate = right.nextReviewDate || '9999-12-31';
      if (leftDate !== rightDate) {
        return leftDate.localeCompare(rightDate);
      }
      return left.title.localeCompare(right.title);
    });

  const total = sorted.length;
  const pagedTopics = sorted.slice(skip, skip + limit);

  return {
    date,
    counts,
    topics: pagedTopics,
    pagination: buildPaginationMeta({ page, limit, total }),
  };
}

export async function createRevision(userId, data) {
  const date = resolveLocalDate(data.date, env.DEFAULT_TIMEZONE);
  try {
    const topic = await revisionRepository.create(userId, {
      title: data.title,
      prompt: data.prompt,
      answer: data.answer,
      subject: data.subject,
      effortWeight: data.effortWeight,
      stage: '1d',
      createdDate: date,
      nextReviewDate: date,
    });
    return toTopicDto(topic, date);
  } catch (error) {
    rethrowDuplicateTitle(error);
  }
}

export async function updateRevision(userId, id, updates) {
  const existing = await revisionRepository.findByIdForUser(userId, id);
  if (!existing) throw notFoundError();

  try {
    const topic = await revisionRepository.updateById(userId, id, updates);
    if (!topic) throw notFoundError();
    const date = resolveLocalDate(undefined, env.DEFAULT_TIMEZONE);
    return toTopicDto(topic, date);
  } catch (error) {
    rethrowDuplicateTitle(error);
  }
}

export async function reviewRevision(userId, id, { note, passed, date: rawDate }) {
  const topic = await revisionRepository.findByIdForUser(userId, id);
  if (!topic) throw notFoundError();

  const date = resolveLocalDate(rawDate, env.DEFAULT_TIMEZONE);
  const fromStage = topic.stage;
  let toStage;
  let nextReviewDate;

  if (passed) {
    const currentIndex = STAGE_ORDER.indexOf(fromStage);
    toStage = STAGE_ORDER[Math.min(currentIndex + 1, STAGE_ORDER.length - 1)];
    nextReviewDate =
      toStage === 'mastered'
        ? null
        : addCalendarDays(date, STAGE_DAYS[toStage]);
  } else {
    toStage = '1d';
    nextReviewDate = addCalendarDays(date, 1);
  }

  const reviewedAt = new Date();
  const updated = await revisionRepository.updateById(userId, id, {
    stage: toStage,
    nextReviewDate,
    lastReviewedDate: date,
    lastReviewedAt: reviewedAt,
    lastReviewNote: note,
    reviewCount: topic.reviewCount + 1,
    reviewHistory: [
      ...(topic.reviewHistory || []),
      {
        date,
        fromStage,
        toStage,
        passed,
        note,
        reviewedAt,
      },
    ],
  });

  if (!updated) throw notFoundError();
  return toTopicDto(updated, date);
}

export async function archiveRevision(userId, id) {
  const existing = await revisionRepository.findByIdForUser(userId, id, {
    includeArchived: true,
  });
  if (!existing) throw notFoundError();

  if (existing.archivedAt) {
    return {
      archivedId: existing._id.toString(),
      archivedAt: existing.archivedAt.toISOString(),
    };
  }

  const archivedAt = new Date();
  const updated = await revisionRepository.archiveById(userId, id, archivedAt);
  if (!updated) throw notFoundError();

  return {
    archivedId: updated._id.toString(),
    archivedAt: updated.archivedAt.toISOString(),
  };
}
