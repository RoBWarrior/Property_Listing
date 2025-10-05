const User = require("../models/customer");
const { setUser } = require("../services/session");
const bcrypt = require("bcryptjs");

async function signup(req, res) {
  try {
    const { username, email, password } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      req.flash("error_msg", "User already exists");
      return res.redirect("/signup");
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    await User.create({
      username,
      email,
      password: hashedPassword,
    });

    req.flash("success_msg", "Signup successful! You can now log in.");
    return res.redirect("/login");

  } catch (err) {
    console.error(err);
    req.flash("error_msg", "Something went wrong during signup.");
    return res.redirect("/signup");
  }
}

async function login(req, res) {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      req.flash("error_msg", "Invalid email or password");
      return res.redirect("/login");
    }

    const token = await setUser(user);
    res.cookie("uid", token, {
      httpOnly: true,
      secure: false, // Set to true in production
      sameSite: "strict",
    });

    req.flash("success_msg", "Logged in successfully");

    // 🔍 Check if user is admin
    if (user.isAdmin) {
      return res.redirect("/admin/dashboard");
    }

    // Default user route
    return res.redirect("/user/home");

  } catch (err) {
    console.error(err);
    req.flash("error_msg", "Something went wrong during login.");
    return res.redirect("/login");
  }
}


async function logout(req, res) {
  res.clearCookie("uid");
  req.flash("success_msg", "Logged out successfully");
  return res.redirect("/login");
}

module.exports = {
  signup,
  login,
  logout,
};
