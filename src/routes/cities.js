// src/routes/cities.js
import express from "express";
import { pool } from "../db/db.js";

export const citiesRouter = express.Router();

citiesRouter.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, name, country, state FROM city ORDER BY name ASC"
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch cities" });
  }
});
