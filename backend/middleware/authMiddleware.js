const jwt = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req, res, next) => {
  const authorization = req.headers.authorization;
  const [scheme, token] = authorization ? authorization.split(" ") : [];

  if (scheme?.toLowerCase() !== "bearer" || !token) {
    return res.status(401).json({ message: "No token" });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return res.status(401).json({ message: "Not authorized" });
  }

  try {
    req.user = await User.findById(decoded.id).select("-password");
  } catch (error) {
    return next(error);
  }

  if (!req.user) {
    return res.status(401).json({ message: "Not authorized" });
  }

  return next();
};

module.exports = { protect };