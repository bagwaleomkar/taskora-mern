const { body } = require('express-validator');

const registerRules = [
  body('name')
    .exists({ values: 'undefined' })
    .withMessage('Full name is required')
    .isString()
    .withMessage('Full name must be a string')
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Full name must be between 2 and 80 characters'),
  body('email')
    .exists({ values: 'undefined' })
    .withMessage('Email address is required')
    .isString()
    .withMessage('Email address must be a string')
    .trim()
    .toLowerCase()
    .isEmail()
    .withMessage('Please enter a valid email address')
    .isLength({ max: 160 })
    .withMessage('Email address cannot exceed 160 characters'),
  body('password')
    .exists({ values: 'undefined' })
    .withMessage('Password is required')
    .isString()
    .withMessage('Password must be a string')
    .isLength({ min: 8, max: 128 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/[a-z]/)
    .withMessage('Password must include at least one lowercase letter')
    .matches(/[A-Z]/)
    .withMessage('Password must include at least one uppercase letter')
    .matches(/\d/)
    .withMessage('Password must include at least one number')
    .matches(/[^A-Za-z0-9]/)
    .withMessage('Password must include at least one special character'),
  body('confirmPassword')
    .exists({ values: 'undefined' })
    .withMessage('Please confirm your password')
    .custom((value, { req }) => value === req.body.password)
    .withMessage('Passwords do not match'),
];

const loginRules = [
  body('email')
    .exists({ values: 'undefined' })
    .withMessage('Email address is required')
    .isString()
    .withMessage('Email address must be a string')
    .trim()
    .toLowerCase()
    .isEmail()
    .withMessage('Please enter a valid email address'),
  body('password')
    .exists({ values: 'undefined' })
    .withMessage('Password is required')
    .isString()
    .withMessage('Password must be a string')
    .notEmpty()
    .withMessage('Password cannot be empty'),
];

module.exports = { registerRules, loginRules };
