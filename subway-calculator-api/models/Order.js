const mongoose = require('mongoose');

const OrderSchema = new mongoose.Schema({
    order_id: {
        type: String,
        unique: true,
        required: true
    },
    store_location: {
        type: String,
        required: true
    },
    order_date: {
        type: Date,
        required: true
    },
    length: {
        type: String,
        enum: ['half', 'full'],
        required: true
    },
    items: [{
        name: String,
        rate: Number
    }],
    total_before_tax: {
        type: Number,
        required: true
    },
    total_after_tax: {
        type: Number,
        required: true
    },
    currency: {
        type: String,
        required: true
    },
    created_at: {
        type: Date,
        default: Date.now
    }
});

// Compound indexes for analytics queries
OrderSchema.index({ store_location: 1, order_date: -1 });
OrderSchema.index({ created_at: -1 });
OrderSchema.index({ store_location: 1, created_at: -1 });

module.exports = mongoose.model('Order', OrderSchema);