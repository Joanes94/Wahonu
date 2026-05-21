import { validationResult } from 'express-validator';
import { errorResponse } from '../utils/helpers.js';

export const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return errorResponse(res, 'Données invalides', 422, errors.array().map(e => ({
      field: e.path,
      message: e.msg,
    })));
  }
  next();
};
