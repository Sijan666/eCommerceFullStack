const User = require('../models/userSchema')
const Categories = require('../models/categorySchema')
const Category = Categories

// all users
const alluserController = async (req,res) => {
    try {
        let users = await User.find({}).select('-password')
        return res.status(200).json({
            success : true,
            message : `${users.length} users found`,
            data : users
        })
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "server error",
            error: error.message
        })
    }
}


// delete user
const deleteUserController = async (req, res) => {
    try {
        const { id } = req.params;
        
        const deletedUser = await User.findByIdAndDelete(id);

        if (!deletedUser) {
            return res.status(404).json({
                success: false,
                message: "user not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "user deleted successfully"
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "server error",
            error
        });
    }
};


// single user
const singleUserController = async (req,res) => {
    try {
        let {id} = req.params

        let data = await User.findById({_id:id}).select('-password')
        if (!data) {
            return res.status(404).json({
                success: false,
                message: "user not found"
            })
        }
        return res.status(200).json({
            success : true,
            message : `User information`,
            data : data
        })
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "server error",
            error: error.message
        })
    }
}


// active user
const activeUserController = async (req,res) => {
    try {
        let data = await User.find({status : 'active'})
        return res.status(200).json({
            success : true,
            message : `Active user information`,
            data : data
        })
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "server error",
            error: error.message
        })
    }
}


// deactive user
const deactiveUserController = async (req,res) => {
    try {
        let data = await User.find({status : 'deactive'})
        return res.status(200).json({
            success : true,
            message : `Deactive user information`,
            data : data
        })
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "server error",
            error: error.message
        })
    }
}


// update user by admin
const updateUserController = async (req,res) => {
    try {
        let {id} = req.params

        let updatedUser = await User.findByIdAndUpdate({_id:id},req.body,{new:true})
        if (!updatedUser) {
            return res.status(404).json({
                success: false,
                message: "user not found"
            })
        }
        return res.status(200).json({
            success : true,
            message : "User updated successfully",
            data : updatedUser
        })
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "server error",
            error: error.message
        })
    }
}


// update category
const updateCategory = async (req, res) => {
    try {
        let { id } = req.params;

        if (req.body.name) {
            req.body.name = req.body.name.toLowerCase();
        }

        const updatedCategory = await Categories.findByIdAndUpdate(id, req.body, { new: true });

        if (!updatedCategory) {
            return res.status(404).json({
                success: false,
                message: "category not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "category updated successfully",
            data: updatedCategory
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "server error"
        });
    }
};


// delete category
const deleteCategory = async (req, res) => {
    try {
        let { id } = req.params;

        const deletedCategory = await Categories.findByIdAndDelete(id);

        if (!deletedCategory) {
            return res.status(404).json({
                success: false,
                message: "category not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "category deleted successfully"
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "server error"
        });
    }
};


// category status
const categoryStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const updatedCategory = await Category.findByIdAndUpdate(id, { status },{ new: true });

        if (!updatedCategory) {
            return res.status(404).json({ 
                success: false, 
                message: "Category not found" 
            });
        }

        return res.status(200).json({
            success: true,
            message: "Category status changed successfully",
            data: updatedCategory
        });
    } catch (error) {
        return res.status(500).json({ 
            success: false, 
            message: error.message 
        });
    }
};


module.exports = {alluserController, deleteUserController , singleUserController,activeUserController,deactiveUserController,updateUserController,updateCategory,deleteCategory , categoryStatus}
