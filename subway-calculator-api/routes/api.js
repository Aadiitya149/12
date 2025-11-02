const express = require('express');
const router = express.Router();
const storeController = require('../controllers/storeController.js');
const planController = require('../controllers/planController.js');
const sandwichController = require('../controllers/sandwichController.js');

// Store routes
router.post('/store', storeController.createStore);
router.put('/store/:store_location', storeController.updateStore);
router.get('/stores', storeController.getAllStores);
router.get('/stores/nearby', storeController.findNearbyStores); // ✅ NEW

// Plan routes
router.post('/plan', planController.createPlan);
router.get('/plan/:plan_id', planController.getPlan);
router.get('/items/search', planController.searchItems); // ✅ NEW

// Sandwich/Order routes
router.post('/calculate', sandwichController.calculatePrice);
router.get('/analytics/revenue', sandwichController.getRevenueAnalytics); // ✅ NEW

module.exports = router;