const { getUser } = require("../services/session");
const User = require("../models/customer");

async function restrictUser(req, res, next) {
  const token = req.cookies.uid;
  const user = await getUser(token);
  if (!user) return res.status(401).json({ error: "Unauthorized" });
  req.user = user;
  res.locals.user = user;
  // res.locals.showNavbar = true;
  next();
}

async function restrictAdmin(req, res, next) {
  const token = req.cookies.uid; // Use cookie-based auth
  const payload = await getUser(token);

  if (!payload) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  // Get full user from DB to check isAdmin
  const user = await User.findById(payload._id);

  if (!user || !user.isAdmin) {
    return res.status(403).json({ error: "Forbidden: Admins only" });
  }

  req.user = user;
  res.locals.user = null;
  // res.locals.showNavbar = false;
  next();
}

module.exports = {
  restrictUser,
  restrictAdmin,
};
