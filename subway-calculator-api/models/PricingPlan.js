const mongoose = require('mongoose');

const ItemSchema = new mongoose.Schema({
    category: String,
    name: String,
    description: String,
    half_price: Number,
    full_price: Number,
    extra_charge: Number
}, { _id: false });

const PricingPlanSchema = new mongoose.Schema({
    store_location: {
        type: String,
        required: true,
        ref: 'Store'
    },
    valid_from: {
        type: Date,
        required: true
    },
    valid_to: {
        type: Date,
        required: true
    },
    items: {
        type: [ItemSchema],
        required: true
    }
});

// Compound index for temporal queries
PricingPlanSchema.index({ store_location: 1, valid_from: 1, valid_to: 1 });

// Text index for search
// PricingPlanSchema.index({ 
//     "items.name": "text", 
//     "items.description": "text" 
// });

module.exports = mongoose.model('PricingPlan', PricingPlanSchema);
