import { RevisionTopic } from '../models/RevisionTopic.js';

export function findByUser(userId, { includeArchived = false } = {}) {
  const filter = { userId };
  if (!includeArchived) {
    filter.archivedAt = null;
  }
  return RevisionTopic.find(filter).select('-__v').lean();
}

export function countDueForUser(userId, date) {
  return RevisionTopic.countDocuments({
    userId,
    archivedAt: null,
    stage: { $ne: 'mastered' },
    nextReviewDate: { $ne: null, $lte: date },
  });
}

export function findByIdForUser(userId, id, { includeArchived = false } = {}) {
  const filter = { userId, _id: id };
  if (!includeArchived) {
    filter.archivedAt = null;
  }
  return RevisionTopic.findOne(filter).select('-__v');
}

export function create(userId, topicData) {
  return RevisionTopic.create({ ...topicData, userId });
}

export function updateById(userId, id, updates) {
  return RevisionTopic.findOneAndUpdate(
    { userId, _id: id, archivedAt: null },
    { $set: updates },
    { new: true, runValidators: true }
  ).select('-__v');
}

export function archiveById(userId, id, archivedAt) {
  return RevisionTopic.findOneAndUpdate(
    { userId, _id: id },
    { $set: { archivedAt } },
    { new: true, runValidators: true }
  ).select('-__v');
}
