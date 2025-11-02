const express = require('express');
const router = express.Router();
const Route = require('../models/Route');
const BusLocation = require('../models/BusLocation');
const mongoose = require('mongoose'); // Import mongoose

// Show the main tracking map page
router.get('/', async (req, res) => {
  try {
    const routes = await Route.find();
    
    // ✅ FIX: We must pass 'currentUser' to the header, and a 'title'
    res.render('tracking', { 
      title: 'Live Tracking',
      page: 'track', 
      routes: routes,
      currentUser: req.session.user || null 
    });

  } catch (err) {
    console.error(err);
    res.status(500).send('Server Error');
  }
});

// API endpoint for the map to get initial locations for a route
router.get('/api/locations/:routeId', async (req, res) => {
  try {
    const { routeId } = req.params;
    let matchQuery = {};

    // Check if the user wants all routes or a specific one
    if (routeId !== 'all') {
      matchQuery = { route: new mongoose.Types.ObjectId(routeId) };
    }

    const latestLocations = await BusLocation.aggregate([
      // 1. Match all locations (or only for the selected route)
      { $match: matchQuery },
      
      // 2. Sort by newest first
      { $sort: { createdAt: -1 } },
      
      // 3. Group by driver, taking only the first (newest) location
      { $group: {
          _id: '$driver', 
          doc: { $first: '$$ROOT' }
      }},
      
      // 4. Clean up the document structure
      { $replaceRoot: { newRoot: '$doc' } },
      
      // 5. Join with the User collection to get driver's name
      { $lookup: { 
          from: 'users',
          localField: 'driver',
          foreignField: '_id',
          as: 'driverInfo'
      }},
      
      // 6. Deconstruct the driverInfo array
      { $unwind: '$driverInfo' },
      
      // 7. Remove sensitive data before sending
      { $project: {
          'driverInfo.password': 0,
          'driverInfo.email': 0
      }}
    ]);
    
    res.json(latestLocations);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server Error' });
  }
});

module.exports = router;