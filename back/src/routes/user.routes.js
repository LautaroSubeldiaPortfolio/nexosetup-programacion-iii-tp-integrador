// routes/user.routes.js: alta de admin. el control de 'primer admin libre' esta en el controlador
import { Router } from "express";
import { createAdminUser } from "../controllers/user.controllers.js";
import { validateUserBody } from "../middlewares/validators.js";

const router = Router();

// post /api/users
router.post("/", validateUserBody, createAdminUser);

export default router;
