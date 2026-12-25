const axios = require('axios')
let Cart = require('../models/cartSchema')
let Coupon = require('../models/couponSchema')
let Order = require('../models/orderSchema')
let Product = require('../models/productSchema')
let makePaymentPayload = require('../utils/paymentPayload')

// create payment
const paymentController = async (req, res) => {
    try {
        let { desc, cus_name, cus_email, cus_add1, cus_add2, cus_city, cus_state, cus_postcode, cus_phone, coupon } = req.body
        let owner = req.user ? req.user._id : req.body.owner

        if (!desc || !cus_name || !cus_email || !cus_add1 || !cus_city || !cus_state || !cus_postcode || !cus_phone || !owner) {
            return res.status(400).json({
                success: false,
                message: "Please fill all the required fields"
            })
        }

        let findCart = await Cart.find({ owner }).populate('productId').lean()

        if (!findCart || findCart.length == 0) {
            return res.status(400).json({
                success: false,
                message: "Cart is empty"
            })
        }

        let total = 0

        // calculate total after product discount
        findCart.map((item) => {
            if (!item.productId) return
            let { price, discountPrice, discountType } = item.productId
            let unitPrice = price
            if (discountType == "percent") {
                unitPrice = price - (price * discountPrice) / 100
            } else if (discountType == "fixed") {
                unitPrice = price - discountPrice
            }
            total += unitPrice * item.quantity
        })

        // apply coupon if provided
        if (coupon) {
            let existingCoupon = await Coupon.findOne({ code: coupon })

            if (!existingCoupon) {
                return res.status(404).json({
                    success: false,
                    message: "Invalid coupon code"
                })
            }

            if (total < existingCoupon.minimumAmount) {
                return res.status(400).json({
                    success: false,
                    message: `Please add at least ${existingCoupon.minimumAmount} taka to use this coupon.`
                })
            }

            if (existingCoupon.couponType == "percent") {
                let afterTotal = (total * existingCoupon.couponAmount) / 100
                total = total - afterTotal
            } else if (existingCoupon.couponType == "fixed") {
                total = total - existingCoupon.couponAmount
            }
        }

        let tran_id = `eco_${Date.now()}`

        const payload = makePaymentPayload({
            tran_id,
            total,
            desc,
            cus_name,
            cus_email,
            cus_add1,
            cus_add2,
            cus_city,
            cus_state,
            cus_postcode,
            cus_phone
        });

        const response = await fetch("https://sandbox.aamarpay.com/jsonpost.php", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`aamarPay HTTP ${response.status}: ${errorText}`);
        }

        const data = await response.json();

        if (data.result !== "true" && !data.payment_url) {
            return res.status(400).json({
                success: false,
                message: "Payment initiation rejected by gateway",
                details: data,
            });
        }

        let saveOrder = new Order({
            tran_id: tran_id,
            owner: owner,
            amount: total,
            coupon: coupon,
            desc: desc,
            products: findCart
        })

        await saveOrder.save()

        return res.status(200).json({
            success: true,
            payment_url: data.payment_url,
            data,
        });
    } catch (error) {
        console.error("aamarPay error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error while initiating payment",
            error: error.message,
        });
    }
}

// verify payment
const paymentVerifyController = async (req, res) => {
    try {
        let { tran_id } = req.params
        let owner = req.params.owner || (req.user ? req.user._id : null)

        if (!tran_id || !owner) {
            return res.status(400).json({
                success: false,
                message: "Please provide both tran_id and owner"
            })
        }

        let store_id = process.env.AAMARPAY_STORE_ID || "aamarpaytest"
        let signature_key = process.env.AAMARPAY_SIGNATURE_KEY || "dbb74894e82415a2f7ff0ec3a97e4183"

        // check transaction status
        const response = await axios.get(
            `https://sandbox.aamarpay.com/api/v1/trxcheck/request.php?request_id=${tran_id}&store_id=${store_id}&signature_key=${signature_key}&type=json`,
            {
                headers: {
                    "Content-Type": "application/json",
                },
            }
        )

        // update order status if failed
        if (response.data.pay_status == "Failed") {
            await Order.findOneAndUpdate(
                { tran_id: tran_id },
                { status: "failed" }
            )
            return res.status(400).json({
                success: false,
                message: "Payment failed"
            })
        }

        // update order status and clear cart if successful
        if (response.data.pay_status == "Successful") {
            let data = await Order.findOneAndUpdate({ tran_id: tran_id },{ status: "paid" },{ new: true })

            if (data) {
                await Cart.deleteMany({ owner: owner })
            }

            return res.status(200).json({
                success: true,
                message: "Payment Paid",
                order: data
            })
        }

        return res.status(400).json({
            success: false,
            message: `Unhandled payment status: ${response.data.pay_status}`
        })
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: `server error: ${error.message}`
        })
    }
}

// reorder
const reOrderController = async (req, res) => {
    try {
        let { orderId } = req.body
        let owner = req.user ? req.user._id : req.body.owner

        if (!orderId || !owner) {
            return res.status(400).json({
                success: false,
                message: "Order ID and owner are required"
            })
        }

        let orderData = await Order.findOne({ _id: orderId, owner })

        if (!orderData) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            })
        }

        let added = []
        let skipped = []

        for (const item of orderData.products) {
            const productId = item.productId && item.productId._id ? item.productId._id : item.productId
            const quantity = Number(item.quantity) || 1

            const existingProduct = await Product.findOne({ _id: productId })

            if (!existingProduct) {
                skipped.push({
                    productId,
                    quantity,
                    reason: "Product not found"
                })
                continue
            }

            const existingCart = await Cart.findOne({ productId, owner })
            const currentQuantity = existingCart ? existingCart.quantity : 0

            if (existingProduct.stock >= currentQuantity + quantity) {
                if (existingCart) {
                    existingCart.quantity = existingCart.quantity + quantity
                    await existingCart.save()
                } else {
                    await new Cart({
                        productId,
                        quantity,
                        owner
                    }).save()
                }

                added.push({
                    productId,
                    quantity
                })
            } else {
                skipped.push({
                    productId,
                    quantity,
                    reason: "Insufficient stock"
                })
            }
        }

        return res.status(200).json({
            success: true,
            message: "Reorder processed successfully",
            added,
            skipped
        })
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: `server error: ${error.message}`
        })
    }
}

// retry payment
const retryPaymentController = async (req, res) => {
    try {
        const { orderId } = req.params
        const owner = req.user._id

        if (!orderId) {
            return res.status(400).json({
                success: false,
                message: "Order ID is required"
            })
        }

        let order = await Order.findOne({ _id: orderId })

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            })
        }

        if (order.owner.toString() !== owner.toString()) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to retry this payment"
            })
        }

        if (order.status !== "failed" && order.status !== "pending") {
            return res.status(400).json({
                success: false,
                message: "Only failed or pending orders can be retried"
            })
        }

        let { desc, cus_name, cus_email, cus_add1, cus_add2, cus_city, cus_state, cus_postcode, cus_phone } = req.body
        let tran_id = `eco_${Date.now()}`

        const payload = makePaymentPayload({
            tran_id,
            total: order.amount,
            desc: desc || order.desc,
            cus_name,
            cus_email: cus_email || (req.user ? req.user.email : ""),
            cus_add1,
            cus_add2,
            cus_city,
            cus_state,
            cus_postcode,
            cus_phone
        });

        const response = await fetch("https://sandbox.aamarpay.com/jsonpost.php", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`aamarPay HTTP ${response.status}: ${errorText}`);
        }

        const data = await response.json();

        if (data.result !== "true" && !data.payment_url) {
            return res.status(400).json({
                success: false,
                message: "Payment initiation rejected by gateway",
                details: data,
            });
        }

        order.tran_id = tran_id
        order.status = "pending"
        await order.save()

        return res.status(200).json({
            success: true,
            message: "Payment retry initiated successfully",
            payment_url: data.payment_url,
            data,
        });
    } catch (error) {
        console.error("aamarPay retry error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error while retrying payment",
            error: error.message,
        });
    }
}

module.exports = { paymentController, paymentVerifyController, reOrderController, retryPaymentController }