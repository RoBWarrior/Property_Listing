const mongoose = require("mongoose");
const reviewSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  rating: Number,
  comment: String,
  title: String,
  createdAt: { type: Date, default: Date.now }
});
const propertySchema = new mongoose.Schema({
  id: {
    type: String,
    required: true,
    unique: true, // Prevent duplicate entries
    trim: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  type: {
    type: String,
    required: true,
    trim: true
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  state: {
    type: String,
    required: true,
    trim: true
  },
  city: {
    type: String,
    required: true,
    trim: true
  },
  areaSqFt: {
    type: Number,
    required: true,
    min: 0
  },
  bedrooms: {
    type: Number,
    min: 0,
    default: 0
  },
  bathrooms: {
    type: Number,
    min: 0,
    default: 0
  },
  amenities: {
    type: [String],
    default: []
  },
  furnished: {
    type: Boolean,
    default: false
  },
  availableFrom: {
    type: Date,
    default: null
  },
  listedBy: {
    type: String,
    trim: true
  },
  tags: {
    type: [String],
    default: []
  },
  colorTheme: {
    type: String,
    trim: true
  },
  rating: {
    type: Number,
    min: 0,
    max: 5,
    default: 0
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  listingType: {
    type: String,
    trim: true
  },
  imageUrl: {
    type: String,
    default: ""
  },
  reviews: [reviewSchema],
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: false
  }
}, { timestamps: true });

const Property = mongoose.model("Property", propertySchema);

module.exports = Property;
