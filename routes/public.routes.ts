import { Router } from "express";
import {
  getCompanyInfo,
  getHealth,
  submitContactForm,
} from "../controllers/public.controller.js";
import { contactRateLimiter } from "../middlewares/rateLimit.middleware.js";

const publicRouter = Router();

// Unprotected public routes
publicRouter.get("/health", getHealth);
publicRouter.get("/api/info", getCompanyInfo);
publicRouter.post("/api/public/contact", contactRateLimiter, submitContactForm);

export default publicRouter;
