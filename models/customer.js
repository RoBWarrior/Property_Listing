const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
    required: true,
  },
  phone: {
    type: Number,
  },
  isAdmin: {
    type: Boolean,
    default: false, // regular users by default
  },
  wishlist: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Property"
    }
  ],
  profileImage: {
    type: String,
    default: '',
  }
}, { timestamps: true });

const User = mongoose.model("User", userSchema);

module.exports = User;
