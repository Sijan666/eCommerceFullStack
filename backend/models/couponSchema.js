const mongoose = require('mongoose');
const { Schema } = mongoose;

const couponSchema = new Schema({
    code: {
        type: String,
        required: true,
        unique: true
    },
    couponType: {
        type: String,
        enum: ['percent', 'fixed'],
        required: true
    },
    couponAmount: {
        type: Number,
        required: true
    },
    minimumAmount: {
        type: Number,
        default: 0
    },
    status: {
        type: String,
        enum: ['active', 'deactive'],
        default: 'active'
    }
}, { timestamps: true });

module.exports = mongoose.model('Coupon', couponSchema);
