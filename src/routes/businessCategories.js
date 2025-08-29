// src/routes/businessCategories.js
import express from "express";
import { pool } from "../db/db.js";

export const businessCategoriesRouter = express.Router();

businessCategoriesRouter.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      `select id, name, slug from business_category order by name asc`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch categories" });
  }
});
