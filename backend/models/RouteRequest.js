const mongoose = require('mongoose');

const RouteRequestSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  currentRoute: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Route',
  },
  // In a real app, you'd have the user select a new route
  // For now, we'll just store a text reason.
  reason: {
    type: String,
    default: 'User requested a route change.'
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending',
  }
}, { timestamps: true });

module.exports = mongoose.model('RouteRequest', RouteRequestSchema);