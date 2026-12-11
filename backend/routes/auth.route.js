import express from 'express';
import { validate } from '../middlewares/validate.middleware.js';
import { loginSchema, signupSchema } from '../validators/auth.validator.js';
import { login, signup, checkAuth, logout } from '../controllers/auth.controller.js';
import passport from 'passport';
const router = express.Router()

router.post("/signup", validate(signupSchema), signup);
router.post("/login", validate(loginSchema), login);
router.post("/logout", logout);
router.get(
    "/google-auth",
    passport.authenticate("google", { scope: ["profile", "email"] })
);

router.get(
    "/google/callback",
    passport.authenticate("google", { session: false }),
    (req, res) => {
        const token = req.user.token;
        const isProd = process.env.NODE_ENV === "production";

        res.cookie("token", token, {
            httpOnly: true,
            secure: isProd,
            sameSite: isProd ? "none" : "lax",
            path: "/",
            maxAge: 7 * 24 * 60 * 60 * 1000
        });
        const frontendUrl = (process.env.FEV || "http://localhost:5173")
            .split(",")[0]
            .trim()
            .replace(/\/$/, "");
        res.redirect(`${frontendUrl}/auth/callback#token=${encodeURIComponent(token)}`);
    }
);

router.get("/me", checkAuth)

export default router;