const mongoose = require('mongoose');

const StoreSchema = new mongoose.Schema({
    store_location: {
        type: String,
        required: true,
        unique: true
    },
    coordinates: {
        type: { type: String, enum: ['Point'], default: 'Point' },
        coordinates: { type: [Number], required: true } // [longitude, latitude]
    },
    currency: {
        type: String,
        required: true
    },
    tax_percentage: {
        type: Number,
        required: true
    },
    premium_items: {
        type: [String],
        default: []
    }
});
// Geospatial index
StoreSchema.index({ coordinates: "2dsphere" });

module.exports = mongoose.model('Store', StoreSchema);
