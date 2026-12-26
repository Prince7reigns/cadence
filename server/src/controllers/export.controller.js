import { asyncHandler } from '../utils/asyncHandler.js';
import * as exportService from '../services/export.service.js';

export const exportData = asyncHandler(async (req, res) => {
  const result = await exportService.exportUserData(
    req.userId,
    req.validated.query
  );
  res.setHeader('Content-Type', result.contentType);
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${result.filename}"`
  );
  res.status(200).send(result.body);
});
