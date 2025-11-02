const express = require('express');
const router = express.Router();
const { isDriver } = require('../middleware/auth');
const Schedule = require('../models/Schedule');
const BusLocation = require('../models/BusLocation');

// Show the driver's dashboard
router.get('/dashboard', isDriver, async (req, res) => {
  try {
    // Find the schedule assigned to this specific driver
    const schedule = await Schedule.findOne({ driver: req.session.user._id })
      .populate('route')
      .populate('vehicle');
      
    res.render('driver/dashboard', { page: 'dashboard', schedule });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server Error');
  }
});

// Handle the location update from the driver's browser
router.post('/update-location', isDriver, async (req, res) => {
  const { lat, lng, routeId } = req.body;

  if (!lat || !lng || !routeId) {
    return res.status(400).json({ error: 'Missing data' });
  }

  try {
    const location = new BusLocation({
      driver: req.session.user._id,
      route: routeId,
      location: {
        type: 'Point',
        coordinates: [parseFloat(lng), parseFloat(lat)]
      }
    });
    
    await location.save();

    // Populate driver info before emitting
    const locationToSend = await location.populate('driver', 'name');

    // ✅ BROADCAST this new location to the map via Socket.IO
    req.io.emit('locationUpdate', locationToSend);

    // Send success back to the driver's browser
    res.status(200).json({ success: true, message: 'Location updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;