const Coupon = require('../models/couponSchema')

// create coupon
const createCoupon = async (req, res) => {
    try {
        const { code, couponType, couponAmount, minimumAmount } = req.body
        const owner = req.user ? req.user._id : req.body.owner

        if (!code || !couponType || couponAmount === undefined || couponAmount === "" || !owner) {
            return res.status(400).json({
                success: false,
                message: "Please fill all the fields"
            })
        }

        if (couponType !== "percent" && couponType !== "fixed") {
            return res.status(400).json({
                success: false,
                message: "Coupon type must be 'percent' or 'fixed'"
            })
        }

        const amount = Number(couponAmount)

        if (Number.isNaN(amount) || amount <= 0) {
            return res.status(400).json({
                success: false,
                message: "Coupon amount must be greater than zero"
            })
        }

        if (couponType === "percent" && amount >= 100) {
            return res.status(400).json({
                success: false,
                message: "Discount percentage can't be 100 or more"
            })
        }

        if (minimumAmount !== undefined && minimumAmount !== "" && Number(minimumAmount) < 0) {
            return res.status(400).json({
                success: false,
                message: "Minimum amount cannot be negative"
            })
        }

        const existingCoupon = await Coupon.findOne({ code })

        if (existingCoupon) {
            return res.status(400).json({
                success: false,
                message: "Coupon already exists"
            })
        }

        const coupon = await new Coupon({
            code,
            couponType,
            couponAmount: amount,
            minimumAmount: minimumAmount !== undefined && minimumAmount !== "" ? Number(minimumAmount) : 0,
            owner
        }).save()

        return res.status(201).json({
            success: true,
            message: "Coupon created successfully",
            data: coupon
        })
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "server error",
            error: error.message
        })
    }
}

module.exports = { createCoupon }
