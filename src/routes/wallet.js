import express from "express";
import { pool } from "../db/db.js";
import { verifyToken } from "../jwt/jwt.js";

export const walletRouter = express.Router();

walletRouter.get("/", async (req, res) => {
    const auth = req.headers.authorization;
    if (!auth?.startsWith("Bearer ")) {
        return res.status(401).json({ error: "Missing token" });
    }

    try {
        const token = auth.split(" ")[1];
        const payload = verifyToken(token);
        const userId = payload.sub;

        // Get wallet balance (from view)
        const balanceRes = await pool.query(
            `select balance from v_wallet_balances where user_id = $1`,
            [userId]
        );

        const balance =
            balanceRes.rowCount > 0 ? Number(balanceRes.rows[0].balance) : 0;

        // Get weekly allowance (from plan table)
        const allowanceRes = await pool.query(
            `select amount 
       from weekly_allowance_plan 
       where user_id = $1 and active = true
       limit 1`,
            [userId]
        );

        const weeklyAllowance =
            allowanceRes.rowCount > 0 ? Number(allowanceRes.rows[0].amount) : 0;

        res.json({
            balance,
            weekly_allowance: weeklyAllowance,
        });
    } catch (err) {
        console.error("Error in /wallet:", err);
        res.status(401).json({ error: "Invalid token" });
    }
});
