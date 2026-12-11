import { extractTokenFromRequest, verifyAuthToken } from "../utils/authToken.js";

export const authMiddleware = (req, res, next) => {
    const token = extractTokenFromRequest(req);
    if (!token) {
        return res.status(401).json({ message: "No token found" });
    }

    try {
        const decoded = verifyAuthToken(token);
        req.user = decoded;
        next();
    } catch (error) {
        return res.status(401).json({ message: "Invalid token" });
    }
};
//middleware to check admins hehe!!
export const adminOnly = (req, res, next) => {
    if (req.user.role !== "admin") {
        return res.status(403).json({ message: "Access Denied. Admins Only." });
    }
    next();
};