// routes/auth.routes.js: rutas de login/logout. una ruta = verbo http + url + [middlewares...] + controlador
// los middlewares corren de izquierda a derecha; si uno responde o hace next(error), corta la cadena
import { Router } from "express";
import { showLogin, login, logout } from "../controllers/auth.controllers.js";
import { validateLoginBody } from "../middlewares/validators.js";

const router = Router();

router.get("/login", showLogin);
router.post("/login", validateLoginBody, login);
router.post("/logout", logout); // post y no get para que un link cualquiera no pueda cerrar la sesion

export default router;
