const mongoose = require('mongoose');

const ScheduleSchema = new mongoose.Schema({
  route: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Route',
    required: true,
  },
  driver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  vehicle: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vehicle',
    required: true,
  },
  // Example: "08:00 AM"
  departureTime: {
    type: String,
    required: true,
  },
  // Example: "09:15 AM"
  estimatedArrivalTime: {
    type: String,
    required: true,
  },
  // Stores the days of the week this schedule runs
  daysActive: {
    type: [String],
    enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    default: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
  },
}, { timestamps: true });

module.exports = mongoose.model('Schedule', ScheduleSchema);