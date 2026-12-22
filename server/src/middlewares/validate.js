import { ApiError } from '../utils/ApiError.js';

const REQUEST_PARTS = ['body', 'query', 'params'];

export function validate(schemas) {
  return (req, _res, next) => {
    const validated = {};
    const details = [];

    for (const part of REQUEST_PARTS) {
      const schema = schemas[part];
      if (!schema) continue;

      const result = schema.safeParse(req[part]);
      if (result.success) {
        validated[part] = result.data;
        continue;
      }

      for (const issue of result.error.issues) {
        if (issue.code === 'unrecognized_keys' && Array.isArray(issue.keys)) {
          details.push(
            ...issue.keys.map((key) => ({
              path: key,
              message: 'Unrecognized field',
            }))
          );
          continue;
        }

        details.push({
          path: issue.path.length > 0 ? issue.path.map(String).join('.') : part,
          message: issue.message,
        });
      }
    }

    if (details.length > 0) {
      return next(
        new ApiError(400, 'VALIDATION_ERROR', 'Request validation failed', details)
      );
    }

    req.validated = { ...req.validated, ...validated };
    return next();
  };
}
