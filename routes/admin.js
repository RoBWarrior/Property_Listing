// routes/admin.js
const express = require("express");
const router = express.Router();
const User = require("../models/customer");
const { restrictAdmin } = require("../middlewares/auth");

// Admin dashboard: list all users
// routes/admin.js
router.get("/dashboard", restrictAdmin, async (req, res) => {
  try {
    const users = await User.find({});
    res.render("admin/users", { 
        users,
        title: "Admin Dashboard",
    }); // Reusing your users.ejs page
  } catch (err) {
    console.error(err);
    res.status(500).send("Something went wrong");
  }
});


// Promote to admin
router.post("/users/:id/make-admin", restrictAdmin, async (req, res) => {
  await User.findByIdAndUpdate(req.params.id, { isAdmin: true });
  res.redirect("/admin/users");
});

module.exports = router;
