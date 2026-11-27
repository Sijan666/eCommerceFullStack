const express = require("express")
const { updateprofileController } = require("../controllers/userController")
const { getSingleProduct, allproducts } = require("../controllers/productController")
const { ownerwisecategory, categorywisesubcategory, allsubCategories, allCategories } = require("../controllers/vendorController")
const { createCart, increDecre, getCart } = require("../controllers/cartController")
const { paymentController, paymentVerifyController } = require("../controllers/paymentController")
const { userMiddleware } = require("../middlewares/roleMiddleware")
const router = express.Router()

/**
 * @swagger
 * tags:
 *   name: User
 *   description: user panel routes
 */

/**
 * @swagger
 * /api/v1/user/updateprofile:
 *   post:
 *     summary: update user profile
 *     tags: [User]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               fullName:
 *                 type: string
 *     responses:
 *       200:
 *         description: success
 */
router.post("/updateprofile", userMiddleware, updateprofileController)

/**
 * @swagger
 * /api/v1/user/allproducts:
 *   get:
 *     summary: get all products
 *     tags: [User]
 *     responses:
 *       200:
 *         description: success
 */
router.get('/allproducts', allproducts)

/**
 * @swagger
 * /api/v1/user/single/product/{slug}:
 *   get:
 *     summary: get single product by slug
 *     tags: [User]
 *     parameters:
 *       - in: path
 *         name: slug
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: success
 */
router.get("/single/product/:slug" , getSingleProduct)

/**
 * @swagger
 * /api/v1/user/allcategories:
 *   get:
 *     summary: get all categories
 *     tags: [User]
 *     responses:
 *       200:
 *         description: success
 */
router.get("/allcategories", allCategories)

/**
 * @swagger
 * /api/v1/user/allsubcategories:
 *   get:
 *     summary: get all subcategories
 *     tags: [User]
 *     responses:
 *       200:
 *         description: success
 */
router.get("/allsubcategories", allsubCategories)

/**
 * @swagger
 * /api/v1/user/category/{id}/subcategory:
 *   get:
 *     summary: get subcategories by category id
 *     tags: [User]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: success
 */
router.get('/category/:id/subcategory', categorywisesubcategory)

/**
 * @swagger
 * /api/v1/user/user/{id}/category:
 *   get:
 *     summary: get categories by owner id
 *     tags: [User]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: success
 */
router.get('/user/:id/category', ownerwisecategory)

/**
 * @swagger
 * /api/v1/user/create/cart:
 *   post:
 *     summary: add product to cart
 *     tags: [User]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               productId:
 *                 type: string
 *               quantity:
 *                 type: number
 *               owner:
 *                 type: string
 *     responses:
 *       201:
 *         description: product added to cart successfully
 */
router.post('/create/cart' , userMiddleware, createCart)

/**
 * @swagger
 * /api/v1/user/cart/incredecre:
 *   post:
 *     summary: increment or decrement cart item quantity
 *     tags: [User]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               cartId:
 *                 type: string
 *               quantity:
 *                 type: number
 *               type:
 *                 type: string
 *                 enum: [plus, minus]
 *     responses:
 *       200:
 *         description: cart updated successfully
 */
router.post('/cart/incredecre' , userMiddleware, increDecre)

/**
 * @swagger
 * /api/v1/user/get/cart/{owner}:
 *   get:
 *     summary: get user cart by owner id
 *     tags: [User]
 *     parameters:
 *       - in: path
 *         name: owner
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: cart fetched successfully
 */
router.get('/get/cart/:owner', userMiddleware, getCart)

/**
 * @swagger
 * /api/v1/user/payment:
 *   post:
 *     summary: initiate payment
 *     tags: [User]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               desc:
 *                 type: string
 *               cus_name:
 *                 type: string
 *               cus_email:
 *                 type: string
 *               cus_add1:
 *                 type: string
 *               cus_city:
 *                 type: string
 *               cus_state:
 *                 type: string
 *               cus_postcode:
 *                 type: string
 *               cus_phone:
 *                 type: string
 *               owner:
 *                 type: string
 *               coupon:
 *                 type: string
 *     responses:
 *       200:
 *         description: payment initiation response
 */
router.post('/payment' , userMiddleware, paymentController)

/**
 * @swagger
 * /api/v1/user/payment/verify/{tran_id}/{owner}:
 *   get:
 *     summary: verify payment transaction
 *     tags: [User]
 *     parameters:
 *       - in: path
 *         name: tran_id
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: owner
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: payment verification result
 */
router.get('/payment/verify/:tran_id/:owner', paymentVerifyController)

module.exports = router