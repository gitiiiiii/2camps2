const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../middleware/auth'); // 1. Import middleware
const User = require('../models/User'); // 2. Import User model
const RouteRequest = require('../models/RouteRequest'); // 3. Import new RouteRequest model

// 4. THIS ROUTE IS UPDATED
// Show the user's profile page
router.get('/profile', isAuthenticated, async (req, res) => {
  // We use 'isAuthenticated' middleware now instead of the 'if' check

  // Redirect non-users
  if (req.session.user.role === 'admin') {
    return res.redirect('/admin/dashboard');
  }
  if (req.session.user.role === 'driver') {
    return res.redirect('/driver/dashboard');
  }

  try {
    // Find the full user details and populate their 'route'
    const user = await User.findById(req.session.user._id).populate('route');

    res.render('profile', { 
      title: 'My Profile', 
      page: 'profile', 
      currentUser: user // Pass the full, populated user object
    });

  } catch (err) {
    console.error(err);
    res.redirect('/');
  }
});

// 5. THIS ROUTE IS NEW
// Handle the "Request Route Change" form POST
router.post('/profile/request-route-change', isAuthenticated, async (req, res) => {
  try {
    // Check if a request already exists
    const existingRequest = await RouteRequest.findOne({ 
      user: req.session.user._id, 
      status: 'pending' 
    });

    if (existingRequest) {
      console.log('User already has a pending request');
      // Add a query param to show a message in the EJS
      return res.redirect('/profile?error=pending');
    }

    // Create the new request
    const request = new RouteRequest({
      user: req.session.user._id,
      currentRoute: req.session.user.route, // Store their current route ID
      reason: "User requested a route change via profile page."
    });
    
    await request.save();

    // Add a query param to show a success message
    res.redirect('/profile?success=request-sent');
  
  } catch (err) {
    console.error(err);
    res.redirect('/profile?error=server');
  }
});


module.exports = router;