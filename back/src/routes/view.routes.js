// routes/view.routes.js: pantallas del panel (html renderizado con ejs), montadas bajo /dashboard
import { Router } from "express";
import { showDashboard, showCreateForm, showEditForm, showSales } from "../controllers/view.controllers.js";
import { requireLogin } from "../middlewares/middlewares.js";
import { validateId } from "../middlewares/validators.js";

const router = Router();

// todo el panel pasa por requireLogin
router.use(requireLogin); // router.use = aplica el middleware a TODAS las rutas de este router

router.get("/", showDashboard);
router.get("/productos/nuevo", showCreateForm);
router.get("/productos/:id/editar", validateId, showEditForm);
router.get("/ventas", showSales);

export default router;
