// src/jwt.js
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-me";
const ONE_YEAR = 60 * 60 * 24 * 365;

export function signAccessToken(user) {
    return jwt.sign(
        { sub: user.id, role: user.role, typ: "access" },
        JWT_SECRET,
        { expiresIn: ONE_YEAR }
    );
}

export function signRefreshToken(user) {
    return jwt.sign(
        { sub: user.id, role: user.role, typ: "refresh" },
        JWT_SECRET,
        { expiresIn: ONE_YEAR }
    );
}

export function verifyToken(token) {
    return jwt.verify(token, JWT_SECRET);
}
