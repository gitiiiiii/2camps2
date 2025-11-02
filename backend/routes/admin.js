const express = require('express');
const router = express.Router();
const { isAdmin } = require('../middleware/auth');

// Import all models
const User = require('../models/User');
const Vehicle = require('../models/Vehicle');
const Route = require('../models/Route');
const Schedule = require('../models/Schedule');
const RouteRequest = require('../models/RouteRequest'); // <-- NEW: Import RouteRequest

// Admin Dashboard
router.get('/dashboard', isAdmin, (req, res) => {
  res.render('admin/dashboard', { 
    title: 'Admin Dashboard',
    page: 'dashboard', 
    currentUser: req.session.user 
  });
});

// --- Manage Users ---
router.get('/users', isAdmin, async (req, res) => {
  const users = await User.find();
  res.render('admin/manage_users', { 
    title: 'Manage Users',
    page: 'dashboard', // Keeps 'Admin Panel' link active
    users, 
    currentUser: req.session.user 
  });
});

router.post('/users', isAdmin, async (req, res) => {
  const { name, email, password, role } = req.body;
  const user = new User({ name, email, password, role });
  await user.save();
  res.redirect('/admin/users');
});

// --- Manage Vehicles ---
router.get('/vehicles', isAdmin, async (req, res) => {
  const vehicles = await Vehicle.find();
  res.render('admin/manage_vehicles', { 
    title: 'Manage Vehicles',
    page: 'dashboard', 
    vehicles, 
    currentUser: req.session.user 
  });
});

router.post('/vehicles', isAdmin, async (req, res) => {
  const { vehicleNumber, model, capacity } = req.body;
  const vehicle = new Vehicle({ vehicleNumber, model, capacity });
  await vehicle.save();
  res.redirect('/admin/vehicles');
});

// --- Manage Routes ---
router.get('/routes', isAdmin, async (req, res) => {
  const routes = await Route.find();
  res.render('admin/manage_routes', { 
    title: 'Manage Routes',
    page: 'dashboard', 
    routes, 
    currentUser: req.session.user 
  });
});

router.post('/routes', isAdmin, async (req, res) => {
  const { name } = req.body;
  const route = new Route({ name, stops: [] }); // Stops are added via edit
  await route.save();
  res.redirect('/admin/routes');
});

// --- Manage Schedules ---
router.get('/schedules', isAdmin, async (req, res) => {
  const schedules = await Schedule.find().populate('route driver vehicle');
  const routes = await Route.find();
  const drivers = await User.find({ role: 'driver' });
  const vehicles = await Vehicle.find();
  
  res.render('admin/manage_schedules', { 
    title: 'Manage Schedules',
    page: 'dashboard', 
    schedules,
    routes,
    drivers,
    vehicles,
    currentUser: req.session.user 
  });
});

router.post('/schedules', isAdmin, async (req, res) => {
  // Handle checkbox data (can be one or multiple)
  const days = Array.isArray(req.body.daysActive) ? req.body.daysActive : [req.body.daysActive];

  const schedule = new Schedule({
    route: req.body.route,
    driver: req.body.driver,
    vehicle: req.body.vehicle,
    departureTime: req.body.departureTime,
    estimatedArrivalTime: req.body.estimatedArrivalTime,
    daysActive: days   });
  await schedule.save();
  res.redirect('/admin/schedules');
});

// --- NEW: Manage Route Requests ---
router.get('/requests', isAdmin, async (req, res) => {
  try {
    const requests = await RouteRequest.find({ status: 'pending' })
      .populate('user', 'name email')
      .populate('currentRoute', 'name');
      
    res.render('admin/manage_requests', {
      title: 'Manage Requests',
      page: 'dashboard',
      requests: requests,
      currentUser: req.session.user
    });
  } catch(err) {
    console.error(err);
    res.redirect('/admin/dashboard');
  }
});

// POST route to approve a request
// Note: This is a simple approval. A real app would let you select the new route.
router.post('/requests/approve/:requestId', isAdmin, async (req, res) => {
  try {
    const request = await RouteRequest.findById(req.params.requestId);
    
    // 1. Update the request status
    request.status = 'approved';
    await request.save();
    
    // 2. In a real app, you would also update the user's route here:
    // await User.findByIdAndUpdate(request.user, { route: newRouteId });
    
    res.redirect('/admin/requests');
  } catch(err) {
    console.error(err);
    res.redirect('/admin/requests?error=1');
  }
});

// POST route to reject a request
router.post('/requests/reject/:requestId', isAdmin, async (req, res) => {
  try {
    await RouteRequest.findByIdAndUpdate(req.params.requestId, { status: 'rejected' });
    res.redirect('/admin/requests');
  } catch(err) {
    console.error(err);
    res.redirect('/admin/requests?error=1');
  }
});

module.exports = router;