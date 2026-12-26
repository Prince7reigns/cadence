import { asyncHandler } from '../utils/asyncHandler.js';
import * as revisionService from '../services/revision.service.js';

export const listRevisions = asyncHandler(async (req, res) => {
  const result = await revisionService.listRevisions(
    req.userId,
    req.validated.query
  );
  res.status(200).json(result);
});

export const createRevision = asyncHandler(async (req, res) => {
  const topic = await revisionService.createRevision(
    req.userId,
    req.validated.body
  );
  res.status(201).json({ topic });
});

export const updateRevision = asyncHandler(async (req, res) => {
  const topic = await revisionService.updateRevision(
    req.userId,
    req.validated.params.id,
    req.validated.body
  );
  res.status(200).json({ topic });
});

export const reviewRevision = asyncHandler(async (req, res) => {
  const topic = await revisionService.reviewRevision(
    req.userId,
    req.validated.params.id,
    req.validated.body
  );
  res.status(200).json({ topic });
});

export const archiveRevision = asyncHandler(async (req, res) => {
  const result = await revisionService.archiveRevision(
    req.userId,
    req.validated.params.id
  );
  res.status(200).json(result);
});
