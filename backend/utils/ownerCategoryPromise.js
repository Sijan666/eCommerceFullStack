const Categories = require('../models/categorySchema')
const SubCategory = require('../models/subCategorySchema')

const ownerCategoryPromise = async (id) => {
    try {
        const categories = await Categories.find({ owner: id }).populate('owner').lean()
        if (!categories || categories.length == 0) {
            return []
        }

        const data = await Promise.all(
            categories.map(async (item) => {
                const subcategories = await SubCategory.find({ parentCategory: item._id })
                return {
                    ...item,
                    subCategory: subcategories
                }
            })
        )
        return data
    } catch (error) {
        console.log("ownerCategoryPromise error:", error)
        return []
    }
}

module.exports = ownerCategoryPromise