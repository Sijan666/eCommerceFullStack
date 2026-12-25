const Product = require('../models/productSchema')
const Cart = require('../models/cartSchema')
const Order = require('../models/orderSchema')
const Review = require('../models/reviewSchema')
const ExcelJS = require('exceljs')
const {readSheet} = require('read-excel-file/node')
const schema = require('../utils/bulkSchema');

// remove selected images by index or filename (single value or array)
const removeSelectedImages = (images, deleteImage) => {
    const deleteValues = Array.isArray(deleteImage) ? deleteImage : [deleteImage];
    const indexesToDelete = new Set();

    deleteValues.forEach((value) => {
        const stringValue = String(value).trim();
        if (stringValue === "") return;

        if (/^\d+$/.test(stringValue)) {
            const index = Number(stringValue);
            if (index >= 0 && index < images.length) {
                indexesToDelete.add(index);
            }
            return;
        }

        images.forEach((image, index) => {
            if (!image.url) return;
            const fileName = image.url.split(/[\\/]/).pop();
            if (image.url === stringValue || fileName === stringValue || image.url.endsWith(stringValue)) {
                indexesToDelete.add(index);
            }
        });
    });

    Array.from(indexesToDelete)
        .sort((a, b) => b - a)
        .forEach((index) => {
            images.splice(index, 1);
        });

    return images;
}


// upload bulk product
const bulkProductUpload = async (req, res) => {
    try {
        const { objects, errors } = await readSheet(req.file.path, { schema });
        
        if (errors) {
            return res.status(400).json({ 
                success: false, 
                message: "Excel format error! Please check your file.", 
                errors: errors 
            });
        }

        const products = objects.map((product) => { 
            return {
                ...product,
                slug : product.slug ? product.slug : product.title.toLowerCase().split(" ").join("-"),
                sku : product.sku ? product.sku : `eco-${product.title.substring(0,4)}-${Date.now()}`,
                images: [
                    {
                        url: product.images,
                        isMain: false
                    }
                ]
            };
        });

        console.log(products);

        await Product.insertMany(products);

        return res.status(201).json({
            success : true,
            message : "All products uploaded successfully"
        });
    } catch (error) {
        console.error("Bulk Upload Error:", error);
        return res.status(500).json({
            success: false,
            message: "server error",
            error: error.message
        });
    }
}


// create product
const createproduct = async (req,res) => {
    try {
        let {title,description,shortDescription,price,discountPrice,discountType,discountDate,category,subCategory,isMain,owner,stock} = req.body
        if (!owner && req.user) {
            owner = req.user._id;
        }
        
        if (!title || !description || !shortDescription || !price || discountPrice === undefined || discountPrice === "" || !category || !subCategory) {
            return res.status(400).json({
                success: false,
                message: "Please fill all the field"
            });
        }

        if (discountPrice && discountType) {
            if (discountType == "percent") {
                let afterDiscount = (price * discountPrice) / 100
                if (afterDiscount >= price ) {
                    return res.status(400).json({
                        success : false,
                        message : "Discount price can't be higher than original price"
                    })
                }
            }else{
                if (discountPrice >= price ) {
                    return res.status(400).json({
                        success : false,
                        message : "Discount price can't be higher than original price"
                    })
                }
            }
        }

        if (discountDate) {
            const inputDate = new Date(discountDate);
            const today = new Date();
            inputDate.setHours(0, 0, 0, 0);
            today.setHours(0, 0, 0, 0);
            if (inputDate < today) {
                return res.status(400).json({
                    success: false,
                    message: "Discount date cannot be in the past"
                });
            }
        }

        let images = []

        req.files?.map((item,index) => {
            images.push({
                url : item.path,
                isMain : index == isMain ? true : false
            })
        })

        if (price <= 0) {
            return res.status(400).json({
                success: false,
                message: "Price must be greater than zero."
            })
        }

        if (discountPrice < 0) {
            return res.status(400).json({
                success: false,
                message: "Discount cannot be negative."
            })
        }

        if (stock < 0) {
            return res.status(400).json({
                success: false,
                message: "Stock cannot be negative."
            })
        }

        let slug = title.toLowerCase().split(" ").join("-");

        let existingProductSlug = await Product.findOne({slug})
        if (existingProductSlug) {
            return res.status(400).json({
                success: false,
                message: "Slug is already exist"
            })
        }

        let sku = `eco-${Date.now()}`

        let existingSku = await Product.findOne({sku})
        if (existingSku) {
            return res.status(400).json({
                success: false,
                message: "Sku is already exist"
            })
        }

        let product = await new Product({
            title,
            description,
            shortDescription,
            price,
            discountPrice,
            discountType,
            discountDate,
            stock,
            category,
            subCategory,
            slug,
            sku,
            images,
            owner
        }).save()

        res.status(201).json({
            success : true,
            message : "Product Created Successfully",
            product : product
        })
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: `Internal server error : ${error.message}`
        })
    }
}


// all products
const allproducts = async (req, res) => {
    try {
        let allProducts = await Product.find({}).populate(['category', 'subCategory' , 'owner'])

        return res.status(200).json({
            success: true,
            message: "All products fetched successfully",
            count: allProducts.length,
            product: allProducts
        })
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        })
    }
}


// delete product
const deleteProduct = async (req, res) => {
    try {
        const { id } = req.params;

        const existingInCart = await Cart.findOne({ productId: id });

        if (existingInCart) {
            return res.status(400).json({
                success: false,
                message: "Cannot delete product because it is currently in a user's cart"
            });
        }

        const deletedProduct = await Product.findByIdAndDelete(id);

        if (!deletedProduct) {
            return res.status(404).json({
                success: false,
                message: "Product not found!"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Product deleted successfully",
            data: deletedProduct
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// category wise products
const categoryWiseProducts = async (req, res) => {
    try {
        const { id } = req.params;

        if (!id) {
            return res.status(400).json({
                success: false,
                message: "Invalid Data"
            });
        }

        let products = await Product.find({ category: id }).populate(["category", "subCategory", "owner"])

        if (!products || products.length == 0) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Category wise products fetched successfully",
            count: products.length,
            product: products
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// sub category wise products
const subCategoryWiseProducts = async (req, res) => {
    try {
        const { id } = req.params;

        if (!id) {
            return res.status(400).json({
                success: false,
                message: "Invalid Data"
            });
        }

        let products = await Product.find({ subCategory: id })

        if (!products || products.length == 0) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Sub Category wise products fetched successfully",
            count: products.length,
            product: products
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// owner wise products
const ownerWiseProducts = async (req, res) => {
    try {
        const { id } = req.params;

        if (!id) {
            return res.status(400).json({
                success: false,
                message: "Invalid Data"
            });
        }

        let products = await Product.find({ owner: id })

        if (!products || products.length == 0) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Owner wise products fetched successfully",
            count: products.length,
            product: products
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// update product
const updateProduct = async (req, res) => {
    try {
        const { id } = req.params;
        const { price, discountPrice, discountType } = req.body;

        if (req.body.sku || req.body.slug) {
            return res.status(400).json({
                success: false,
                message: "Update of SKU or Slug is not allowed",
            });
        }

        const existingProduct = await Product.findOne({ _id: id });

        if (!existingProduct) {
            return res.status(404).json({
                success: false,
                message: "Product does not exist.",
            });
        }

        let currentPrice = price || existingProduct.price;

        let currentType = discountType || existingProduct.discountType;

        if (discountType && discountType !== "percent" && discountType !== "fixed") {
            return res.status(400).json({
                success: false,
                message: "Discount type must be 'percent' or 'fixed'"
            });
        }

        if (discountPrice !== undefined && discountPrice !== "") {
            if (discountPrice < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Discount cannot be negative."
                });
            }

            if (currentType === "percent") {
                if (discountPrice >= 100) {
                    return res.status(400).json({
                        success: false,
                        message: "Discount percentage can't be 100 or more"
                    });
                }
            } else {
                if (discountPrice >= currentPrice) {
                    return res.status(400).json({
                        success: false,
                        message: "Discount price can't be higher than or equal to price"
                    });
                }
            }
        }

        const images = [...existingProduct.images];

        if (req.files) {
            req.files.map((item) => {
                images.push({
                    url: item.path,
                    isMain: false,
                });
            });
        }

        existingProduct.images = images;

        Object.assign(existingProduct, req.body);
        existingProduct.images = images;

        if (req.body.isMain !== undefined) {
            existingProduct.images.map((item) => {
                item.isMain = false;
            });
            if (existingProduct.images[req.body.isMain]) {
                existingProduct.images[req.body.isMain].isMain = true;
            }
        }

        if (req.body.deleteImage !== undefined) {
            existingProduct.images = removeSelectedImages(existingProduct.images, req.body.deleteImage);
            if (existingProduct.images.length > 0 && !existingProduct.images.some(img => img.isMain)) {
                existingProduct.images[0].isMain = true;
            }
        }

        await existingProduct.save();

        res.status(200).json({
            success: true,
            message: "Product details have been updated successfully."
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// single product
const getSingleProduct = async (req,res) => {
    try {
        let {slug} = req.params

        if (!slug) {
            return res.status(400).json({
                success: false,
                message: "Invalid Data"
            });
        }

        let singleProduct = await Product.findOne({slug})

        if (!singleProduct) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        res.status(200).json({
            success : true,
            message : "Single Product",
            data : singleProduct
        })
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: `Internal server error : ${error.message}`
        })
    }
}


// rating
const ratingController = async (req, res) => {
    try {
        const { productId, rating, comment } = req.body
        const user = req.user ? req.user._id : req.body.user

        if (!productId || rating === undefined || rating === "" || !user) {
            return res.status(400).json({
                success: false,
                message: "Please fill all the fields"
            })
        }

        const ratingValue = Number(rating)

        if (Number.isNaN(ratingValue) || ratingValue < 1 || ratingValue > 5) {
            return res.status(400).json({
                success: false,
                message: "Rating must be between 1 and 5"
            })
        }

        const existingProduct = await Product.findOne({ _id: productId })

        if (!existingProduct) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            })
        }

        const existingOrder = await Order.findOne({
            owner: user,
            status: "paid",
            "products.productId._id": existingProduct._id
        })

        if (!existingOrder) {
            return res.status(400).json({
                success: false,
                message: "You are not eligible to review this product"
            })
        }

        let images = []

        if (req.files) {
            req.files.map((item) => {
                images.push({
                    url: item.path
                })
            })
        }

        const review = await new Review({
            user,
            product: productId,
            rating: ratingValue,
            comment,
            images
        }).save()

        return res.status(201).json({
            success: true,
            message: "Review submitted successfully",
            data: review
        })
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: `Internal server error : ${error.message}`
        })
    }
}


// update review
const updateReviewController = async (req, res) => {
    try {
        const { id } = req.params
        const user = req.user._id
        const { rating, comment } = req.body

        const existingReview = await Review.findOne({ _id: id })

        if (!existingReview) {
            return res.status(404).json({
                success: false,
                message: "Review not found"
            })
        }

        if (existingReview.user.toString() !== user.toString()) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to update this review"
            })
        }

        if (rating !== undefined && rating !== "") {
            const ratingValue = Number(rating)

            if (Number.isNaN(ratingValue) || ratingValue < 1 || ratingValue > 5) {
                return res.status(400).json({
                    success: false,
                    message: "Rating must be between 1 and 5"
                })
            }

            existingReview.rating = ratingValue
        }

        if (comment !== undefined) {
            existingReview.comment = comment
        }

        let images = [...existingReview.images]

        if (req.files) {
            req.files.map((item) => {
                images.push({
                    url: item.path
                })
            })
        }

        existingReview.images = images

        if (req.body.deleteImage !== undefined) {
            existingReview.images = removeSelectedImages(existingReview.images, req.body.deleteImage)
        }

        await existingReview.save()

        return res.status(200).json({
            success: true,
            message: "Review updated successfully",
            data: existingReview
        })
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: `Internal server error : ${error.message}`
        })
    }
}

// export products as excel
const exportProductsController = async (req, res) => {
    try {
        const products = await Product.find({}).populate(['category', 'subCategory', 'owner'])

        const workbook = new ExcelJS.Workbook()
        const worksheet = workbook.addWorksheet('Products')

        worksheet.columns = [
            { header: 'Title', key: 'title', width: 25 },
            { header: 'Description', key: 'description', width: 35 },
            { header: 'Short Description', key: 'shortDescription', width: 35 },
            { header: 'Price', key: 'price', width: 12 },
            { header: 'Discount Price', key: 'discountPrice', width: 15 },
            { header: 'Discount Type', key: 'discountType', width: 15 },
            { header: 'Stock', key: 'stock', width: 10 },
            { header: 'Status', key: 'status', width: 12 },
            { header: 'SKU', key: 'sku', width: 20 },
            { header: 'Slug', key: 'slug', width: 25 },
            { header: 'Category', key: 'category', width: 20 },
            { header: 'Sub Category', key: 'subCategory', width: 20 },
            { header: 'Owner', key: 'owner', width: 25 },
            { header: 'Images', key: 'images', width: 40 }
        ]

        products.forEach((product) => {
            worksheet.addRow({
                title: product.title || '',
                description: product.description || '',
                shortDescription: product.shortDescription || '',
                price: product.price || 0,
                discountPrice: product.discountPrice || 0,
                discountType: product.discountType || '',
                stock: product.stock || 0,
                status: product.status || '',
                sku: product.sku || '',
                slug: product.slug || '',
                category: product.category ? product.category.name : '',
                subCategory: product.subCategory ? product.subCategory.name : '',
                owner: product.owner ? (product.owner.fullName || product.owner.email || '') : '',
                images: product.images && product.images.length
                    ? product.images.map((image) => image.url).join(', ')
                    : ''
            })
        })

        const buffer = await workbook.xlsx.writeBuffer()

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
        res.setHeader('Content-Disposition', 'attachment; filename="products.xlsx"')

        return res.send(buffer)
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: `Internal server error : ${error.message}`
        })
    }
}


module.exports = {createproduct , allproducts , deleteProduct ,categoryWiseProducts , subCategoryWiseProducts ,  ownerWiseProducts , bulkProductUpload , updateProduct , getSingleProduct , ratingController , updateReviewController , exportProductsController}