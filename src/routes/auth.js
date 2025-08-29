// src/routes/auth.js
import express from "express";
import { pool } from "../db/db.js";
import { hashPassword, verifyPassword } from "../security/security.js";
import { signAccessToken, signRefreshToken } from "../jwt/jwt.js";

export const authRouter = express.Router();

// REGISTER
authRouter.post("/register", async (req, res) => {
    const { name, email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: "Email and password required" });
    }

    try {
        const client = await pool.connect();
        try {
            const existing = await client.query(
                "select id from app_user where email = $1",
                [email]
            );
            if (existing.rowCount > 0) {
                return res.status(409).json({ error: "Email already registered" });
            }

            const userRes = await client.query(
                "insert into app_user (email, name, role) values ($1, $2, $3) returning id, email, name, role",
                [email, name || "Nuevo Creador", "influencer"]
            );
            const user = userRes.rows[0];

            const passwordHash = await hashPassword(password);
            await client.query(
                "insert into password_credential (user_id, password_hash) values ($1, $2)",
                [user.id, passwordHash]
            );

            await client.query(
                "insert into auth_identity (user_id, provider, provider_user_id) values ($1, $2, $3)",
                [user.id, "password", email]
            );

            const accessToken = signAccessToken(user);
            const refreshToken = signRefreshToken(user);

            res.status(201).json({
                user: {
                    id: user.id,
                    email: user.email,
                    name: user.name,
                    role: user.role,
                    influencer_status: "pending",
                    avatar_url: null,
                },
                tokens: { accessToken, refreshToken },
            });
        } finally {
            client.release();
        }
    } catch (err) {
        res.status(500).json({ error: "Internal server error" });
    }
});

// LOGIN
authRouter.post("/login", async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({ error: "Email and password required" });
    }

    try {
        const client = await pool.connect();
        try {
            const userRes = await client.query(
                `select u.id, u.email, u.avatar_url, u.name, u.role, ic.status as influencer_status, pc.password_hash
         from app_user u
         join password_credential pc on pc.user_id = u.id
         left join influencer_profile ic on ic.user_id = u.id
         where u.email = $1`,
                [email]
            );
            if (userRes.rowCount === 0) {
                return res.status(401).json({ error: "Invalid credentials" });
            }

            const user = userRes.rows[0];
            const valid = await verifyPassword(user.password_hash, password);
            if (!valid) {
                return res.status(401).json({ error: "Invalid credentials" });
            }

            const accessToken = signAccessToken(user);
            const refreshToken = signRefreshToken(user);

            res.json({
                user: {
                    id: user.id,
                    email: user.email,
                    name: user.name,
                    role: user.role,
                    influencer_status: user.influencer_status,
                    avatar_url: user.avatar_url,
                },
                tokens: { accessToken, refreshToken },
            });
        } finally {
            client.release();
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Internal server error" });
    }
});
