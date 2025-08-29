// src/routes/user.js
import express from "express";
import { pool } from "../db/db.js";
import { verifyToken } from "../jwt/jwt.js";

export const userRouter = express.Router();

userRouter.put("/avatar", async (req, res) => {
    const auth = req.headers.authorization;
    if (!auth?.startsWith("Bearer ")) return res.status(401).json({ error: "Missing token" });

    try {
        const token = auth.split(" ")[1];
        const payload = verifyToken(token);
        const { avatar_url } = req.body;

        if (!avatar_url || !avatar_url.match(/\.(png|jpg|jpeg)$/i)) {
            return res.status(400).json({ error: "Invalid image format. Only PNG/JPG allowed." });
        }

        await pool.query("update app_user set avatar_url = $1 where id = $2", [avatar_url, payload.sub]);

        res.json({ success: true, avatar_url });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Could not update avatar" });
    }
});

userRouter.get("/influencer", async (req, res) => {
    const auth = req.headers.authorization;
    if (!auth?.startsWith("Bearer ")) return res.status(401).json({ error: "Missing token" });

    try {
        const token = auth.split(" ")[1];
        const payload = verifyToken(token);

        const userRes = await pool.query(
            `select u.id, u.email, u.name, u.role, ip.status as influencer_status
       from app_user u
       left join influencer_profile ip on ip.user_id = u.id
       where u.id = $1`,
            [payload.sub]
        );

        if (userRes.rowCount === 0) return res.status(404).json({ error: "User not found" });
        res.json(userRes.rows[0]);

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Invalid token" });
    }
});

