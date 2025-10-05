const express = require("express");
const router = express.Router();

// Render the signup page
router.get("/signup", (req, res) => {
    res.locals.user = null;
    res.render("signup", { title: "Signup" });
});

// Render the login page
router.get("/login", (req, res) => {
    res.locals.user = null;
    res.render("login", { title: "Login" });
});

// Optional: Show a simple logout confirmation page (or redirect)
router.get("/logout", (req, res) => {
    res.redirect("/login"); // Or render a logout message view
});

module.exports = router;
