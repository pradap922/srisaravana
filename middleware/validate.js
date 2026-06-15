const ApiResponse = require('../utils/apiResponse');

const validate = (schema) => (req, res, next) => {
  if (!schema) return next();
  const { error } = schema.validate(req.body, { abortEarly: false });
  if (error) {
    const message = error.details.map(detail => detail.message).join(', ');
    return new ApiResponse(false, message, null, 400).send(res);
  }
  next();
};

module.exports = validate;
