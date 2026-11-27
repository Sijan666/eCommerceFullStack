const jwt = require("jsonwebtoken");

// verify token helper
const verifyToken = (req, res) => {
    let authorizationToken = req.headers.authorization;

    if (!authorizationToken) {
        res.status(401).json({
            success: false,
            message: "token is missing",
        });
        return null;
    }

    let token = authorizationToken.split(" ")[1];

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET_ACCESS);
        req.user = decoded;
        return decoded;
    } catch (error) {
        res.status(401).json({
            success: false,
            message: "invalid or expired token",
        });
        return null;
    }
};

// admin
const adminMiddleware = async (req, res, next) => {
    let decoded = verifyToken(req, res);
    if (!decoded) return;

    if (decoded.role !== "admin") {
        return res.status(401).json({
            success: false,
            message: "you are not authorized",
        });
    }
    next();
};

// vendor
let vendorMiddleware = async (req, res, next) => {
    let decoded = verifyToken(req, res);
    if (!decoded) return;

    if (decoded.role !== "vendor" && decoded.role !== "admin") {
        return res.status(401).json({
            success: false,
            message: "you are not authorized",
        });
    }
    next();
};

// user
let userMiddleware = async (req, res, next) => {
    let decoded = verifyToken(req, res);
    if (!decoded) return;

    next();
};

module.exports = { adminMiddleware, vendorMiddleware, userMiddleware };