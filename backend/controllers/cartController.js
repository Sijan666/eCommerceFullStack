let Product = require('../models/productSchema');
let Cart = require('../models/cartSchema');

// create cart
const createCart = async (req, res) => {
    try {
        let { productId, quantity = 1 } = req.body;
        let owner = req.user ? req.user._id : req.body.owner;

        if (!productId || !owner) {
            return res.status(400).json({
                success: false,
                message: "Product ID and owner are required"
            });
        }

        let existingProduct = await Product.findOne({ _id: productId });

        if (!existingProduct) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        let existingCart = await Cart.findOne({ productId: productId, owner });

        if (existingCart) {
            let total = existingCart.quantity + Number(quantity);

            if (total > existingProduct.stock) {
                return res.status(400).json({
                    success: false,
                    message: "Requested quantity exceeds available stock"
                });
            }

            // save updated cart quantity
            existingCart.quantity = total;
            await existingCart.save();
            return res.status(200).json({
                success: true,
                message: "Cart item quantity updated successfully",
                data: existingCart
            });
        }

        if (existingProduct.stock >= Number(quantity)) {
            let cart = await new Cart({
                productId,
                quantity: Number(quantity),
                owner
            }).save();

            return res.status(201).json({
                success: true,
                message: "Product added to cart successfully",
                data: cart
            });
        } else {
            return res.status(400).json({
                success: false,
                message: "Product is currently out of stock"
            });
        }
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to add product to cart",
            error: error.message
        });
    }
};

// increment or decrement
const increDecre = async (req, res) => {
    try {
        let { cartId, quantity = 1, type } = req.body;
        let owner = req.user ? req.user._id : req.body.owner;

        if (!cartId || !type) {
            return res.status(400).json({
                success: false,
                message: "Invalid Data"
            });
        }

        let query = { _id: cartId };
        if (owner) {
            query.owner = owner;
        }

        let existingCart = await Cart.findOne(query).populate("productId");

        if (!existingCart) {
            return res.status(404).json({
                success: false,
                message: "Cart item not found"
            });
        }

        // handle increment
        if (type == "plus") {
            let total = existingCart.quantity + Number(quantity);

            if (existingCart.productId && total > existingCart.productId.stock) {
                return res.status(400).json({
                    success: false,
                    message: "Requested quantity exceeds available stock"
                });
            } else {
                existingCart.quantity = total;
            }
        } else if (type == "minus") {
            // handle decrement and remove if below 1
            existingCart.quantity = existingCart.quantity - Number(quantity);

            if (existingCart.quantity < 1) {
                // delete cart if quantity becomes less than 1
                await Cart.findByIdAndDelete(cartId);

                return res.status(200).json({
                    success: true,
                    message: "Item removed from cart"
                });
            }
        }

        await existingCart.save();

        return res.status(200).json({
            success: true,
            message: "Cart updated successfully",
            data: existingCart
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to update cart quantity",
            error: error.message
        });
    }
};

// get user cart
const getCart = async (req, res) => {
    try {
        let owner = req.params.owner

        if (!owner) {
            return res.status(400).json({
                success: false,
                message: "Owner is required"
            });
        }

        let carts = await Cart.find({ owner }).populate("productId");

        if (!carts || carts.length == 0) {
            return res.status(200).json({
                success: true,
                message: "Cart is empty",
                data: []
            });
        }

        return res.status(200).json({
            success: true,
            message: "Cart fetched successfully",
            count: carts.length,
            data: carts
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to fetch cart items",
            error: error.message
        });
    }
};

module.exports = { createCart, increDecre, getCart };