import { body } from "express-validator";
import { rateLimit } from "express-rate-limit";

export const registrationValidation = [
  body("email")
    .isString()
    .withMessage("Email must be a string")
    .bail()
    .trim()
    .toLowerCase()
    .isEmail()
    .withMessage("Invalid email address"),

  body("password")
    .isString()
    .withMessage("Password must be a string")
    .bail()
    .isStrongPassword({
      minLength: 8,
      minLowercase: 1,
      minUppercase: 1,
      minNumbers: 1,
      minSymbols: 1,
    })
    .withMessage("Password is not strong enough")
    .bail()
    .withMessage("Password must not exceed 72 bytes")
    .hide(),

  body("username")
    .isString()
    .withMessage("Username must be a string")
    .bail()
    .trim()
    .isLength({ min: 6, max: 20 })
    .withMessage("Username must be 6-20 characters"),

  body("profile").isObject().withMessage("Profile must be an object"),

  body("profile.firstName")
    .isString()
    .withMessage("First name must be a string")
    .bail()
    .trim()
    .isLength({ min: 2, max: 20 })
    .withMessage("First name must be 2-20 characters"),

  body("profile.lastName")
    .isString()
    .withMessage("Last name must be a string")
    .bail()
    .trim()
    .isLength({ min: 2, max: 20 })
    .withMessage("Last name must be 2-20 characters"),

  body("profile.bio")
    .optional()
    .isString()
    .withMessage("Bio must be a string")
    .bail()
    .trim()
    .isLength({ max: 200 })
    .withMessage("Bio must not exceed 200 characters"),
];
