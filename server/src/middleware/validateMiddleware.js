import ApiError from "../utils/ApiError.js";

const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body ?? {});

  if (!result.success) {
    const message = result.error.issues.map((issue) => issue.message).join(", ");
    return next(new ApiError(400, message));
  }

  // Replace the body with the cleaned, validated data
  req.body = result.data;
  next();
};

export default validate;