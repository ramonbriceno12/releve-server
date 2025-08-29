// src/routes/apply.js
import express from "express";
import { pool } from "../db/db.js";
import { verifyToken } from "../jwt/jwt.js";

export const applyRouter = express.Router();

applyRouter.post("/creator", async (req, res) => {
    const auth = req.headers.authorization;
    if (!auth?.startsWith("Bearer ")) {
        return res.status(401).json({ error: "Missing token" });
    }

    try {
        const token = auth.split(" ")[1];
        const payload = verifyToken(token);

        const { city_id, instagram_link, tiktok_link } = req.body;

        if (!instagram_link && !tiktok_link) {
            return res.status(400).json({ error: "Provide at least one social link" });
        }
        if (!city_id) {
            return res.status(400).json({ error: "City is required" });
        }

        const result = await pool.query(
            `
        INSERT INTO influencer_profile (
          user_id, status, city_id, instagram_handle, tiktok_handle,
          followers_instagram, followers_tiktok
        )
        VALUES ($1, 'pending', $2, $3, $4, null, null)
        ON CONFLICT (user_id)
        DO UPDATE SET
          city_id = excluded.city_id,
          instagram_handle = excluded.instagram_handle,
          tiktok_handle = excluded.tiktok_handle,
          status = 'pending',
          updated_at = now()
        RETURNING *;
        `,
            [payload.sub, city_id, instagram_link, tiktok_link]
        );

        res.json({ profile: result.rows[0] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Could not apply as creator" });
    }
});


