const jwt = require("jsonwebtoken");
const User = require("../models/customer");
const secret = process.env.JWT_SECRET;
async function setUser(user) {
  return jwt.sign(
    {
      _id: user._id,
      email: user.email,
    },
    secret
  );
}

async function getUser(token) {
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, secret);
    const user = await User.findById(decoded._id); // Get fresh user data
    return user;
  } catch (error) {
    return null;
  }
}

module.exports = {
  getUser,
  setUser,
};