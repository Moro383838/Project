const rateLimit = require("express-rate-limit");
const { AppError } = require("../utils/errors");

// Rate limiter for placing bids - 10 bids per minute per user
const bidLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 100, // limit each IP to 10 requests per windowMs
  handler: (req, res, next) => {
    return res.status(429).json({
      success: false,
      message: "Too many bids from this user, please try again later",
    });
  },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  skipSuccessfulRequests: true, // Don't count successful requests
  keyGenerator: function (req) {
    // Use user ID instead of IP for more accurate limiting
    return req.user ? req.user.id : req.ip;
  }
});

module.exports = { bidLimiter };