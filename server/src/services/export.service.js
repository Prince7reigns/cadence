import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { resolveLocalDate } from '../utils/dateUtils.js';
import * as exportRepository from '../repositories/export.repository.js';

function sanitizeCsvCell(value) {
  const raw = value === null || value === undefined ? '' : String(value);
  const formulaSafe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

function buildCsv(payload) {
  const header = [
    'recordType',
    'id',
    'date',
    'titleOrName',
    'categoryOrSubject',
    'statusOrStage',
    'detail',
  ];
  const rows = [header.join(',')];

  const pushRow = (recordType, id, date, titleOrName, categoryOrSubject, statusOrStage, detail) => {
    rows.push(
      [
        recordType,
        id,
        date,
        titleOrName,
        categoryOrSubject,
        statusOrStage,
        detail,
      ]
        .map(sanitizeCsvCell)
        .join(',')
    );
  };

  for (const habit of payload.habits) {
    pushRow(
      'habit',
      habit.id,
      habit.startDate,
      habit.name,
      habit.category,
      habit.archivedAt ? 'archived' : 'active',
      `${habit.frequencyType} | freezeLimit=${habit.monthlyFreezeLimit}`
    );
  }
  for (const log of payload.habitLogs) {
    pushRow(
      'habit_log',
      log.id,
      log.date,
      log.habitId,
      '',
      log.status,
      log.note
    );
  }
  for (const target of payload.monthTargets) {
    pushRow(
      'month_target',
      target.id,
      `${target.year}-${String(target.month).padStart(2, '0')}`,
      target.habitId,
      '',
      'override',
      `targetCount=${target.targetCount}`
    );
  }
  for (const goal of payload.monthlyGoals) {
    pushRow(
      'monthly_goal',
      goal.id,
      `${goal.year}-${String(goal.month).padStart(2, '0')}`,
      goal.title,
      goal.unit,
      goal.status,
      `${goal.currentValue ?? 0}/${goal.targetValue ?? ''}`
    );
  }
  for (const urge of payload.urgeLogs) {
    pushRow(
      'urge_log',
      urge.id,
      urge.date,
      urge.trigger,
      urge.category,
      urge.outcome,
      `intensity=${urge.intensity}${urge.note ? ` | ${urge.note}` : ''}`
    );
  }
  for (const topic of payload.revisionTopics) {
    pushRow(
      'revision_topic',
      topic.id,
      topic.nextReviewDate || topic.createdDate,
      topic.title,
      topic.subject,
      topic.archivedAt ? 'archived' : topic.stage,
      topic.lastReviewNote
    );
  }

  return `${rows.join('\n')}\n`;
}

export async function exportUserData(userId, { format = 'json', date: rawDate } = {}) {
  const date = resolveLocalDate(rawDate, env.DEFAULT_TIMEZONE);
  const raw = await exportRepository.findAllUserData(userId);
  if (!raw.user) {
    throw new ApiError(404, 'NOT_FOUND', 'User not found');
  }

  const payload = {
    exportedAt: new Date().toISOString(),
    date,
    user: {
      id: raw.user._id.toString(),
      email: raw.user.email,
      displayName: raw.user.displayName,
      timezone: raw.user.timezone,
      theme: raw.user.theme,
      createdAt: raw.user.createdAt?.toISOString() ?? null,
    },
    habits: raw.habits.map((h) => ({
      id: h._id.toString(),
      name: h.name,
      description: h.description || '',
      category: h.category,
      frequencyType: h.frequencyType,
      scheduledDays: h.scheduledDays || [],
      weeklyTarget: h.weeklyTarget ?? null,
      isUncomfortable: h.isUncomfortable,
      monthlyFreezeLimit: h.monthlyFreezeLimit,
      startDate: h.startDate,
      order: h.order,
      archivedAt: h.archivedAt ? h.archivedAt.toISOString() : null,
      archivedDate: h.archivedDate ?? null,
    })),
    habitLogs: raw.habitLogs.map((l) => ({
      id: l._id.toString(),
      habitId: l.habitId.toString(),
      date: l.date,
      status: l.status,
      note: l.note || '',
    })),
    monthTargets: raw.monthTargets.map((t) => ({
      id: t._id.toString(),
      habitId: t.habitId.toString(),
      year: t.year,
      month: t.month,
      targetCount: t.targetCount,
    })),
    monthlyGoals: raw.monthlyGoals.map((g) => ({
      id: g._id.toString(),
      year: g.year,
      month: g.month,
      title: g.title,
      targetValue: g.targetValue ?? null,
      currentValue: g.currentValue ?? 0,
      unit: g.unit || '',
      status: g.status,
      order: g.order,
    })),
    urgeLogs: raw.urgeLogs.map((u) => ({
      id: u._id.toString(),
      date: u.date,
      category: u.category,
      intensity: u.intensity,
      outcome: u.outcome,
      trigger: u.trigger || '',
      note: u.note || '',
      occurredAt: u.occurredAt ? u.occurredAt.toISOString() : null,
    })),
    revisionTopics: raw.revisionTopics.map((r) => ({
      id: r._id.toString(),
      title: r.title,
      prompt: r.prompt,
      answer: r.answer,
      subject: r.subject,
      effortWeight: r.effortWeight,
      stage: r.stage,
      createdDate: r.createdDate,
      lastReviewedDate: r.lastReviewedDate ?? null,
      lastReviewedAt: r.lastReviewedAt ? r.lastReviewedAt.toISOString() : null,
      lastReviewNote: r.lastReviewNote || '',
      nextReviewDate: r.nextReviewDate ?? null,
      reviewCount: r.reviewCount,
      reviewHistory: r.reviewHistory || [],
      archivedAt: r.archivedAt ? r.archivedAt.toISOString() : null,
    })),
  };

  if (format === 'csv') {
    return {
      contentType: 'text/csv; charset=utf-8',
      filename: `cadence-export-${date}.csv`,
      body: buildCsv(payload),
    };
  }

  return {
    contentType: 'application/json; charset=utf-8',
    filename: `cadence-export-${date}.json`,
    body: JSON.stringify(payload, null, 2),
  };
}
