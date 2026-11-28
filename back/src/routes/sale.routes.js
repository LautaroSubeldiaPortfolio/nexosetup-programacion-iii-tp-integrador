// routes/sale.routes.js: ventas. get protegido (admin), post publico (cliente del toten sin login)
import { Router } from "express";
import { postSale, getSales } from "../controllers/sale.controllers.js";
import { requireLoginApi } from "../middlewares/middlewares.js";
import { validateSaleBody } from "../middlewares/validators.js";

const router = Router();

// el cliente no tiene login, por eso crear una venta es publico
router.post("/", validateSaleBody, postSale);

// ver todas las ventas es solo del admin
router.get("/", requireLoginApi, getSales);

export default router;
