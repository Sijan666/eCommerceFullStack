const express = require("express")
const { createCategory, createsubCategory } = require("../controllers/vendorController")
const { createproduct, allproducts, categoryWiseProducts, ownerWiseProducts, subCategoryWiseProducts, deleteProduct, bulkProductUpload, updateProduct, exportProductsController } = require("../controllers/productController")
const { createCoupon } = require("../controllers/couponController")
const { vendorMiddleware } = require("../middlewares/roleMiddleware")
const router = express.Router()
const upload = require('../utils/storage');

/**
 * @swagger
 * tags:
 *   - name: Vendor
 *     description: Vendor category and subcategory routes
 *   - name: Product
 *     description: Product management routes
 */

/**
 * @swagger
 * /api/v1/vendor/createcategory:
 *   post:
 *     summary: Create a new category
 *     tags: [Vendor]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *     responses:
 *       201:
 *         description: Category created successfully
 */
router.post("/createcategory", vendorMiddleware, createCategory)

/**
 * @swagger
 * /api/v1/vendor/createsubcategory:
 *   post:
 *     summary: Create a new subcategory
 *     tags: [Vendor]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               category:
 *                 type: string
 *                 description: ID of the parent category
 *     responses:
 *       201:
 *         description: Subcategory created successfully
 */
router.post("/createsubcategory", vendorMiddleware, createsubCategory)

/**
 * @swagger
 * /api/v1/vendor/createcoupon:
 *   post:
 *     summary: Create a new coupon
 *     tags: [Vendor]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               code:
 *                 type: string
 *               couponType:
 *                 type: string
 *                 enum: [percent, fixed]
 *               couponAmount:
 *                 type: number
 *               minimumAmount:
 *                 type: number
 *     responses:
 *       201:
 *         description: Coupon created successfully
 *       400:
 *         description: Invalid data or coupon already exists
 */
router.post("/createcoupon", vendorMiddleware, createCoupon)


// product route

/**
 * @swagger
 * /api/v1/vendor/createproduct:
 *   post:
 *     summary: Create a new product with images
 *     tags: [Product]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               image:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *                 description: Upload up to 5 images
 *               name:
 *                 type: string
 *               price:
 *                 type: number
 *               category:
 *                 type: string
 *     responses:
 *       201:
 *         description: Product created successfully
 */
// attach multer middleware for product images
router.post("/createproduct", vendorMiddleware, upload.array("image", 5), createproduct);

/**
 * @swagger
 * /api/v1/vendor/allproducts:
 *   get:
 *     summary: Get all products for vendor view
 *     tags: [Product]
 *     responses:
 *       200:
 *         description: All products fetched successfully
 */
// get all products for vendor view
router.get('/allproducts', allproducts)

/**
 * @swagger
 * /api/v1/vendor/export/products:
 *   get:
 *     summary: Export all products as an Excel file
 *     tags: [Product]
 *     responses:
 *       200:
 *         description: Products exported successfully
 *         content:
 *           application/vnd.openxmlformats-officedocument.spreadsheetml.sheet:
 *             schema:
 *               type: string
 *               format: binary
 *       500:
 *         description: Internal server error
 */
router.get('/export/products', vendorMiddleware, exportProductsController)

/**
 * @swagger
 * /api/v1/vendor/product/delete/{id}:
 *   delete:
 *     summary: Delete a product
 *     tags: [Product]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Product deleted successfully
 */
router.delete('/product/delete/:id', vendorMiddleware, deleteProduct);

/**
 * @swagger
 * /api/v1/vendor/product/category/{id}:
 *   get:
 *     summary: Get products by category ID
 *     tags: [Product]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Success
 */
router.get('/product/category/:id', categoryWiseProducts)

/**
 * @swagger
 * /api/v1/vendor/product/subcategory/{id}:
 *   get:
 *     summary: Get products by subcategory ID
 *     tags: [Product]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Success
 */
router.get('/product/subcategory/:id', subCategoryWiseProducts)

/**
 * @swagger
 * /api/v1/vendor/product/owner/{id}:
 *   get:
 *     summary: Get products by owner ID
 *     tags: [Product]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Success
 */
router.get('/product/owner/:id', ownerWiseProducts)

/**
 * @swagger
 * /api/v1/vendor/bulk/productupload:
 *   post:
 *     summary: Bulk upload products via CSV/Excel file
 *     tags: [Product]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: Upload the bulk product file
 *     responses:
 *       200:
 *         description: Bulk upload successful
 */
router.post('/bulk/productupload', vendorMiddleware, upload.single('file'), bulkProductUpload)

/**
 * @swagger
 * /api/v1/vendor/updateproduct/{id}:
 *   post:
 *     summary: Update an existing product
 *     tags: [Product]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               photo:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *                 description: Upload new photos (if any)
 *               name:
 *                 type: string
 *               price:
 *                 type: number
 *     responses:
 *       200:
 *         description: Product updated successfully
 */
router.post("/updateproduct/:id", vendorMiddleware, upload.array("photo"), updateProduct);


module.exports = router
