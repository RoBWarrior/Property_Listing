const express = require("express");
const router = express.Router();
const { restrictUser } = require("../middlewares/auth");
const { v4: uuidv4 } = require("uuid");
const Property = require("../models/property");
const User = require("../models/customer"); // Adjust the path as needed
const multer = require("multer");
const path = require("path");

// Set up multer storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "public/uploads/"); // Make sure this folder exists
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    const uniqueName = Date.now() + "-" + Math.round(Math.random() * 1E9) + ext;
    cb(null, uniqueName);
  }
});

const upload = multer({ storage: storage });

//Home
router.get("/home", restrictUser, async (req, res) => {
  const perPage = 24; // Listings per page
  const page = parseInt(req.query.page) || 1;

  try {
    const total = await Property.countDocuments(); // Total listings count
    const properties = await Property.find()
      .sort({ createdAt: -1 })
      .skip((page - 1) * perPage)
      .limit(perPage)
      .populate("createdBy", "username email _id");

    const userDoc = await User.findById(req.user._id).lean();
    const user = {
      ...userDoc,
      wishlist: userDoc.wishlist || [], // Ensure it's always an array
    };

    res.render("user/home", {
      title: "Home",
      user,
      activePage: 'home',
      properties,
      currentPage: page,
      totalPages: Math.ceil(total / perPage),
    });
  } catch (err) {
    console.error("Pagination error:", err);
    res.status(500).send("Error loading listings");
  }
});

// My Listings
router.get("/my-listings", restrictUser, async (req, res) => {
  try {
    const properties = await Property.find({ createdBy: req.user._id })
      .sort({ createdAt: -1 });

    res.render("user/my-listings", {
      title: "My Listings",
      user: req.user,
      activePage: 'my-listings',
      properties,
    });
  } catch (err) {
    console.error("Error loading user's listings:", err);
    res.status(500).send("Failed to load your listings.");
  }
});

//Create new listing
router.get("/new", restrictUser, (req, res) => {
  res.render("new", {
    title: "Create New",
    activePage: "new"
  });
});

// POST form data
router.post("/property/new", restrictUser, upload.single("image"), async (req, res) => {
  try {
    const {
      title,
      type,
      price,
      state,
      city,
      areaSqFt,
      bedrooms,
      bathrooms,
      amenities,
      tags,
      furnished,
      isVerified,
    } = req.body;

    const imageUrl = req.file ? `/uploads/${req.file.filename}` : "";

    const property = new Property({
      id: uuidv4(),
      title,
      type,
      price,
      state,
      city,
      areaSqFt,
      bedrooms: parseInt(bedrooms) || 0,
      bathrooms: parseInt(bathrooms) || 0,
      amenities: amenities ? amenities.split(",").map(a => a.trim()) : [],
      tags: tags ? tags.split(",").map(t => t.trim()) : [],
      furnished: !!furnished,
      isVerified: !!isVerified,
      createdBy: req.user._id,
      imageUrl
    });

    await property.save();
    res.redirect("/user/home");
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to create property");
  }
});

//Page for full reviews
router.get("/property/:id/reviews", restrictUser, async (req, res) => {
  try {
    const property = await Property.findById(req.params.id)
      .populate("reviews.user", "username");

    if (!property) return res.status(404).send("Property not found.");

    // Sort all reviews by newest
    const sortedReviews = [...property.reviews].sort((a, b) => b.createdAt - a.createdAt);

    res.render("user/property-reviews", {
      title: "All Reviews",
      user: req.user,
      property,
      reviews: sortedReviews
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Error loading reviews.");
  }
});


//Adding reviews to properties
router.post('/property/:id/review', restrictUser, async (req, res) => {
  const { id } = req.params;
  const { rating, title, comment } = req.body;

  try {
    const property = await Property.findById(id);

    if (!property) {
      return res.status(404).send('Property not found');
    }

    property.reviews.push({
      rating: parseInt(rating),
      title,
      comment,
      user: req.user ? req.user._id : null, // assuming you're using req.user from auth
      createdAt: new Date()
    });

    await property.save();

    res.redirect(`/user/property/${id}`); // ✅ redirect back to property detail page
  } catch (err) {
    console.error(err);
    res.status(500).send('Error submitting review');
  }
});

// View a single property (optional, for detailed view)
router.get("/property/:id", restrictUser, async (req, res) => {
  try {
    const property = await Property.findById(req.params.id)
      .populate("createdBy", "username email")
      .populate("reviews.user", "username"); // <-- Populate reviewer's name

    if (!property) {
      return res.status(404).send("Property not found.");
    }

    const sortedReviews = [...property.reviews]
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 5); // Limit to 5 reviews

    res.render("user/property-detail", {
      title: property.title,
      user: req.user,
      property,
      reviews: sortedReviews
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Error loading property.");
  }
});


router.get("/edit/:id", restrictUser, async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);

    if (!property || !property.createdBy.equals(req.user._id)) {
      return res.status(403).send("Unauthorized to edit this listing.");
    }

    res.render("user/edit-property", {
      title: "Edit Property",
      property,
      activePage: 'my-listings',
      user: req.user
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to load property for editing.");
  }
});

router.post("/edit/:id", restrictUser, upload.single("photo"), async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);

    if (!property || !property.createdBy.equals(req.user._id)) {
      return res.status(403).send("Unauthorized to edit this listing.");
    }

    const {
      title, type, price, state, city, areaSqFt,
      bedrooms, bathrooms, amenities, furnished,
      isVerified, tags
    } = req.body;

    property.title = title;
    property.type = type;
    property.price = price;
    property.state = state;
    property.city = city;
    property.areaSqFt = areaSqFt;
    property.bedrooms = parseInt(bedrooms) || 0;
    property.bathrooms = parseInt(bathrooms) || 0;
    property.amenities = amenities ? amenities.split(",").map(a => a.trim()) : [];
    property.tags = tags ? tags.split(",").map(t => t.trim()) : [];
    property.furnished = !!furnished;
    property.isVerified = !!isVerified;

    if (req.file) {
      property.imageUrl = `/uploads/${req.file.filename}`;
    }

    await property.save();
    res.redirect("/user/my-listings");
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to update property.");
  }
});

// Deleting a Property
router.post("/delete/:id", restrictUser, async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);

    if (!property) {
      return res.status(404).send("Property not found.");
    }

    if (!property.createdBy.equals(req.user._id)) {
      return res.status(403).send("Unauthorized to delete this listing.");
    }

    await property.deleteOne();

    res.redirect("/user/my-listings");
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to delete property.");
  }
});


// ----------------------WISHLIST----------------------------

router.get("/wishlist", restrictUser, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate({
      path: "wishlist",
      populate: {
        path: "createdBy",
        select: "username email _id"
      }
    });

    res.render("user/wishlist", {
      title: "My Wishlist",
      user: req.user,
      activePage: "wishlist",
      properties: user.wishlist
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Could not load wishlist");
  }
});

// Toggle Wishlist (Add or Remove)
router.post('/wishlist/:id', restrictUser, async (req, res) => {
  try {
    const user = await User.findById(req.user);
    const propertyId = req.params.id; // already a string

    if (!user.wishlist) user.wishlist = [];

    let inWishlist;

    if (user.wishlist.includes(propertyId)) {
      // Remove from wishlist
      user.wishlist = user.wishlist.filter(id => id != propertyId);
      inWishlist = false;
    } else {
      // Add to wishlist
      user.wishlist.push(propertyId);
      inWishlist = true;
    }

    await user.save();

    return res.status(200).json({ success: true, inWishlist });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

//Latest page
router.get("/latest", restrictUser, async (req, res) => {
  const perPage = 21; // Listings per page
  const page = parseInt(req.query.page) || 1;

  try {
    const total = await Property.countDocuments(); // Total listings count
    const properties = await Property.find()
      .sort({ createdAt: -1 })
      .skip((page - 1) * perPage)
      .limit(perPage)
      .populate("createdBy", "username email _id");

    const userDoc = await User.findById(req.user._id).lean();
    const user = {
      ...userDoc,
      wishlist: userDoc.wishlist || [], // Ensure it's always an array
    };

    res.render("user/latest", {
      title: "Latest Listings",
      user,
      activePage: 'latest',
      properties,
      currentPage: page,
      totalPages: Math.ceil(total / perPage),
    });
  } catch (err) {
    console.error("Pagination error:", err);
    res.status(500).send("Error loading listings");
  }
});

/**************************************SEARCH QUERY*********************************************************/
router.get('/search', restrictUser, async (req, res) => {
  const query = req.query.q || '';

  // If no query, redirect or show all
  if (!query.trim()) {
    return res.redirect('/user/home');
  }

  const regex = new RegExp(query, 'i'); // case-insensitive search

  try {
    const properties = await Property.find({
      $or: [
        { title: regex },
        { city: regex },
        { state: regex },
        // { description: regex }
      ]
    }).sort({ createdAt: -1 });

    res.render('search-results', {
      title: `Search results for "${query}"`,
      properties,
      query,
      user: req.user
    });
  } catch (err) {
    console.error('Search error:', err);
    res.status(500).send('Server error');
  }
});

const profileStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'public/profile-pics'),
  filename: (req, file, cb) =>
    cb(null, Date.now() + path.extname(file.originalname))
});
const uploadProfile = multer({ storage: profileStorage });

// GET My Account page
router.get('/profile/:userId', restrictUser, async (req, res) => {
  try {
    const targetUserId = req.params.userId;
    const profileUser = await User.findById(targetUserId);
    const loggedInUser = await User.findById(req.user._id);

    if (!profileUser) return res.status(404).send("User not found");

    const isOwnProfile = targetUserId.toString() === req.user._id.toString();

    res.render('user/profile', {
      title: isOwnProfile ? "My Account" : `${profileUser.username}'s Profile`,
      user: profileUser,             // profile being viewed
      loggedInUser,                  // user viewing the profile
      isOwnProfile,
      activePage: isOwnProfile ? 'profile' : null,
    });
  } catch (err) {
    console.error("Profile page error:", err);
    res.status(500).send("Error loading profile");
  }
});

// GET Settings Page
router.get('/settings/:userId', restrictUser, async (req, res) => {
  try {
    if (req.user._id.toString() !== req.params.userId) {
      return res.status(403).send("Unauthorized access");
    }

    const user = await User.findById(req.params.userId);
    res.render('user/settings', {
      title: 'Settings',
      user,
      activePage: 'settings'
    });
  } catch (err) {
    console.error("Settings page error:", err);
    res.status(500).send("Error loading settings");
  }
});

// POST Settings Update
router.post('/settings/:userId', restrictUser, uploadProfile.single('profileImage'), async (req, res) => {
  try {
    if (req.user._id.toString() !== req.params.userId) {
      return res.status(403).send("Unauthorized update");
    }

    const user = await User.findById(req.params.userId);

    user.username = req.body.username || user.username;
    user.phone = req.body.phone || user.phone;

    if (req.file) {
      user.profileImage = '/profile-pics/' + req.file.filename;
    }

    await user.save();
    res.redirect(`/user/settings/${user._id}`);
  } catch (err) {
    console.error("Error updating settings:", err);
    res.status(500).send("Error updating profile");
  }
});



module.exports = router;
