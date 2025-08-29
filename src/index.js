// src/index.js
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import dotenv from "dotenv";
import { authRouter } from "./routes/auth.js";
import { meRouter } from "./routes/me.js";
import { userRouter } from "./routes/user.js";
import { applyRouter } from "./routes/apply.js";
import { businessRouter } from "./routes/business.js";
import { walletRouter } from "./routes/wallet.js";
import { businessCategoriesRouter } from "./routes/businessCategories.js";
import { citiesRouter } from "./routes/cities.js";

dotenv.config();

const app = express();
app.use(helmet());
app.use(cors());
app.use(morgan("dev"));
app.use(express.json());

app.get("/healthz", (req, res) => {
    res.json({ ok: true });
});

// Auth routes
app.use("/auth", authRouter);

// Apply routes
app.use("/apply", applyRouter);

// Me routes
app.use("/me", meRouter);

// User routes
app.use("/user", userRouter);

// Business routes
app.use("/business", businessRouter);

// Wallet routes
app.use("/wallet", walletRouter);

// Business categories routes
app.use("/business-categories", businessCategoriesRouter);

// Cities routes
app.use("/cities", citiesRouter);

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
    console.log(`Relevé API running on http://localhost:${PORT}`);
});
