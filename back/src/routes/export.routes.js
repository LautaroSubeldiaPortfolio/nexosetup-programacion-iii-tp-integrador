// routes/export.routes.js: descarga del excel, protegida con requireLogin (es una vista/descarga, no json)
import { Router } from "express";
import { exportSales } from "../controllers/export.controllers.js";
import { requireLogin } from "../middlewares/middlewares.js";

const router = Router();

router.get("/sales", requireLogin, exportSales);

export default router;
