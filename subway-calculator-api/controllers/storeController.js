const Store = require('../models/Store.js'); 

exports.createStore = async (req, res) => {
    try {
        await Store.create(req.body);
        res.status(201).json({
            "success": true,
            "message": "Store Created Successfully"
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ 
                "success": false, 
                "message": "Store with this location already exists" 
            });
        }
        res.status(500).json({ success: false, message: "Server Error" });
    }
};

exports.findNearbyStores = async (req, res) => {
    try {
        const { longitude, latitude, maxDistance = 5000 } = req.query;
        
        if (!longitude || !latitude) {
            return res.status(400).json({ 
                success: false, 
                message: "Missing required parameters: longitude and latitude" 
            });
        }
        
        const stores = await Store.find({
            coordinates: {
                $near: {
                    $geometry: {
                        type: "Point",
                        coordinates: [parseFloat(longitude), parseFloat(latitude)]
                    },
                    $maxDistance: parseInt(maxDistance)
                }
            }
        });
        
        res.json({ success: true, stores });
        
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.updateStore = async (req, res) => {
    try {
        const { store_location } = req.params;
        const result = await Store.findOneAndUpdate(
            { store_location }, 
            req.body, 
            { new: true, runValidators: true }
        );

        if (!result) {
            return res.status(404).json({ 
                success: false, 
                message: "Store not found" 
            });
        }

        res.json({ 
            "success": true, 
            "message": "Store Updated Successfully" 
        });
    } catch (error) {
        res.status(500).json({ success: false, message: "Server Error" });
    }
};

exports.getAllStores = async (req, res) => {
    try {
        const stores = await Store.find({}).select('-__v'); 
        res.json({ success: true, stores });
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            message: "Error retrieving stores" 
        });
    }
};