'use strict';

const { ValidationError } = require('./errorHandler');

/**
 * Returns middleware that validates req[target] against a Joi schema.
 * target: 'body' | 'query' | 'params'
 */
const validate = (schema, target = 'body') => (req, res, next) => {
  const { error, value } = schema.validate(req[target], {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    const message = error.details.map((d) => d.message).join('; ');
    return next(new ValidationError(message));
  }

  req[target] = value;
  return next();
};

module.exports = { validate };
