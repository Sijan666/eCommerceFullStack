const Wishlist = require('../models/wishlistSchema')
const Product = require('../models/productSchema')

// add to wishlist
const addToWishlistController = async (req, res) => {
    try {
        const { productId } = req.body
        const user = req.user._id

        if (!productId) {
            return res.status(400).json({
                success: false,
                message: "Product ID is required"
            })
        }

        const existingProduct = await Product.findOne({ _id: productId })

        if (!existingProduct) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            })
        }

        const wishlist = await Wishlist.findOneAndUpdate(
            { user },
            { $addToSet: { products: productId } },
            { new: true, upsert: true, setDefaultsOnInsert: true }
        ).populate('products')

        return res.status(200).json({
            success: true,
            message: "Product added to wishlist successfully",
            data: wishlist.products
        })
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "server error",
            error: error.message
        })
    }
}

// remove from wishlist
const removeFromWishlistController = async (req, res) => {
    try {
        const { productId } = req.params
        const user = req.user._id

        if (!productId) {
            return res.status(400).json({
                success: false,
                message: "Product ID is required"
            })
        }

        const wishlist = await Wishlist.findOneAndUpdate(
            { user },
            { $pull: { products: productId } },
            { new: true }
        ).populate('products')

        if (!wishlist) {
            return res.status(404).json({
                success: false,
                message: "Wishlist not found"
            })
        }

        return res.status(200).json({
            success: true,
            message: "Product removed from wishlist successfully",
            data: wishlist.products
        })
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "server error",
            error: error.message
        })
    }
}

// get wishlist
const getWishlistController = async (req, res) => {
    try {
        const user = req.user._id

        const wishlist = await Wishlist.findOne({ user }).populate('products')

        if (!wishlist || wishlist.products.length === 0) {
            return res.status(200).json({
                success: true,
                message: "Wishlist fetched successfully",
                count: 0,
                data: []
            })
        }

        return res.status(200).json({
            success: true,
            message: "Wishlist fetched successfully",
            count: wishlist.products.length,
            data: wishlist.products
        })
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "server error",
            error: error.message
        })
    }
}

module.exports = { addToWishlistController, removeFromWishlistController, getWishlistController }
