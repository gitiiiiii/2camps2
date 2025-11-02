document.addEventListener('DOMContentLoaded', () => {
  const routeSelector = document.getElementById('routeSelector');
  const busList = document.getElementById('active-bus-list');
  const loadingState = document.getElementById('loading-state');
  const cardTemplate = document.getElementById('bus-card-template');

  // This holds all the map markers so we can move them
  const busMarkers = {};

  // 1. Initialize the Leaflet Map
  const map = L.map('map').setView([12.9716, 77.5946], 12); // Centered on Bangalore
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(map);

  // 2. Connect to Socket.IO
  const socket = io();

  // 3. Listen for live updates
  socket.on('locationUpdate', (busData) => {
    console.log('Socket update received:', busData);
    updateBusOnMap(busData);
  });

  // 4. Handle route selection
  routeSelector.addEventListener('change', () => {
    const routeId = routeSelector.value;
    
    // Clear old buses from map and list
    clearAllBuses();
    
    if (routeId) {
      // Fetch the initial list of active buses for this route
      fetchInitialLocations(routeId);
    }
  });

  // --- Helper Functions ---

  async function fetchInitialLocations(routeId) {
    if (loadingState) loadingState.style.display = 'block';
    
    try {
      const response = await fetch(`/api/locations/${routeId}`);
      const buses = await response.json();

      if (buses.length > 0) {
        if (loadingState) loadingState.style.display = 'none';
        buses.forEach(bus => {
          updateBusOnMap(bus);
        });
      } else {
        if (loadingState) loadingState.textContent = 'No active buses on this route.';
      }
    } catch (err) {
      console.error('Error fetching initial locations:', err);
      if (loadingState) loadingState.textContent = 'Error loading buses.';
    }
  }

  function updateBusOnMap(bus) {
    if (!bus.location) return;

    if (loadingState) loadingState.style.display = 'none';

    const [lng, lat] = bus.location.coordinates;
    const driverId = bus.driverInfo._id;
    const driverName = bus.driverInfo.name;

    // 1. Update Map Marker
    if (busMarkers[driverId]) {
      // Marker already exists, just move it
      busMarkers[driverId].setLatLng([lat, lng]);
    } else {
      // Create new marker
      busMarkers[driverId] = L.marker([lat, lng])
        .addTo(map)
        .bindPopup(`<b>Driver:</b> ${driverName}`);
    }

    // 2. Update "Active Buses" List
    let card = busList.querySelector(`.bus-card[data-bus-id="${driverId}"]`);
    
    if (!card) {
      // Create new card from template
      card = cardTemplate.content.cloneNode(true).firstElementChild;
      card.dataset.busId = driverId;
      busList.appendChild(card);
    }

    // 3. Fill card with data
    card.querySelector('.bus-name').textContent = `Bus (Driver: ${driverName})`;
    card.querySelector('.bus-driver').textContent = `Route: ${bus.route.name || 'N/A'}`; // Assumes route is populated
    card.querySelector('.bus-updated').textContent = `Last update: ${new Date(bus.createdAt).toLocaleTimeString()}`;
  }
  
  function clearAllBuses() {
    // Remove all markers from map
    for (const id in busMarkers) {
      map.removeLayer(busMarkers[id]);
    }
    // Clear the list
    busList.innerHTML = '';
    // Show loading state again
    if (loadingState) {
      loadingState.style.display = 'block';
      loadingState.textContent = 'Waiting for live bus data...';
    }
  }

  // Initialize Feather Icons
  feather.replace();
});