import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const BEARER_PATTERN = /^Bearer\s+([^\s]+)$/i;
const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

function unauthorized(message = 'Authentication required') {
  return new ApiError(401, 'UNAUTHORIZED', message);
}

export function auth(req, _res, next) {
  const authorization = req.get('authorization')?.trim();
  const match = authorization?.match(BEARER_PATTERN);
  if (!match) {
    return next(unauthorized());
  }

  let payload;
  try {
    payload = jwt.verify(match[1], env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return next(unauthorized('Invalid or expired token'));
  }

  if (
    typeof payload !== 'object' ||
    typeof payload.sub !== 'string' ||
    !OBJECT_ID_PATTERN.test(payload.sub)
  ) {
    return next(unauthorized('Invalid or expired token'));
  }

  req.userId = payload.sub;
  return next();
}
