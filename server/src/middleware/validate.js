import { AppError } from '../utils/AppError.js';

export function validate(schema) {
  return (req, res, next) => {
    if (req.body === undefined) {
      throw new AppError(
        400,
        'Request body is missing. Send a JSON body and set Content-Type to application/json',
        'VALIDATION_ERROR',
      );
    }

    const result = schema.safeParse(req.body);

    if (!result.success) {
      const issue = result.error.issues[0];
      throw new AppError(400, `${issue.path.join('.')}: ${issue.message}`, 'VALIDATION_ERROR');
    }

    req.body = result.data;
    next();
  };
}