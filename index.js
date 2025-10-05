const express = require("express");
require("dotenv").config();
const app = express();
const expressLayout = require('express-ejs-layouts');
const flash = require('connect-flash');
const session = require('express-session');
const methodOverride = require('method-override');
const cookieParser = require("cookie-parser");
const { restrictUser } = require("./middlewares/auth");
const routes = require("./routes/route");
const postroutes = require("./routes/post.route");
const { connectMongoDB } = require("./connection");
const PORT = 8000;
const adminRoutes = require("./routes/admin");
const userRoutes = require("./routes/user");

// Database connection
const mongoURI = "mongodb://127.0.0.1:27017/propertylisting"
connectMongoDB(mongoURI);

// Middleware
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(methodOverride('_method'));
app.use(express.static('public'));

// Session and flash
app.use(
  session({
    secret: 'secret',
    resave: false,
    saveUninitialized: true,
    cookie: { maxAge: 1000 * 60 * 60 * 24 * 7 },
  })
);
app.use(flash());
app.use((req, res, next) => {
  res.locals.success_msg = req.flash('success_msg');
  res.locals.error_msg = req.flash('error_msg');
  next();
});

// View engine
app.use(expressLayout);
app.set('layout', 'layouts/main');
app.set('view engine', 'ejs');
app.set('views', __dirname + '/views');
app.use("/uploads", express.static("public/uploads"));

// Routes
app.use("/", routes);
app.use("/auth", postroutes);
app.use("/user", userRoutes);
app.use("/admin", adminRoutes);

app.listen(PORT, () => {
  console.log(`App listening on port ${PORT}`);
});
