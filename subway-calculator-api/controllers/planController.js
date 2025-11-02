const PricingPlan = require('../models/PricingPlan.js'); 
const mongoose = require('mongoose');

exports.createPlan = async (req, res) => {
    try {
        const planData = {
            ...req.body,
            valid_from: new Date(req.body.valid_from),
            valid_to: new Date(req.body.valid_to)
        };
        
        const plan = await PricingPlan.create(planData);
        
        res.status(201).json({
            "plan_id": plan._id.toString(),
            "store_location": plan.store_location,
            "success": true,
            "message": "Plan Created Successfully"
        });
    } catch (error) {
        res.status(500).json({ success: false, message: "Server Error" });
    }
};

exports.getPlan = async (req, res) => {
    try {
        const { plan_id } = req.params;
        
        if (!mongoose.Types.ObjectId.isValid(plan_id)) {
            return res.status(400).json({ success: false, message: "Invalid Plan ID" });
        }

        const plan = await PricingPlan.findById(plan_id).lean();

        if (!plan) {
            return res.status(404).json({ success: false, message: "Plan not found" });
        }
        
        res.json({
            "plan_id": plan._id.toString(),
            "store_location": plan.store_location,
            "valid_from": plan.valid_from.toISOString().split('T')[0],
            "valid_to": plan.valid_to.toISOString().split('T')[0],
            "items": plan.items
        });

    } catch (error) {
        res.status(500).json({ success: false, message: "Server Error" });
    }
};

// New controller method
exports.searchItems = async (req, res) => {
    try {
        const { query, store_location } = req.query;
        
        if (!query || !store_location) {
            return res.status(400).json({ 
                success: false, 
                message: "Missing required parameters: query and store_location" 
            });
        }
        
        // Use aggregation pipeline instead of find with $text
        const results = await PricingPlan.aggregate([
            // Stage 1: Match by store location
            {
                $match: {
                    store_location: store_location
                }
            },
            
            // Stage 2: Unwind items array
            {
                $unwind: "$items"
            },
            
            // Stage 3: Match items that contain the search query (case-insensitive)
            {
                $match: {
                    $or: [
                        { "items.name": { $regex: query, $options: "i" } },
                        { "items.description": { $regex: query, $options: "i" } }
                    ]
                }
            },
            
            // Stage 4: Group back by plan with matched items
            {
                $group: {
                    _id: "$_id",
                    store_location: { $first: "$store_location" },
                    valid_from: { $first: "$valid_from" },
                    valid_to: { $first: "$valid_to" },
                    items: { $push: "$items" }
                }
            },
            
            // Stage 5: Sort by validity (most recent first)
            {
                $sort: { valid_from: -1 }
            },
            
            // Stage 6: Limit to most recent pricing plan
            {
                $limit: 1
            }
        ]);
        
        res.json({ success: true, results });
        
    } catch (error) {
        console.error('Search error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};