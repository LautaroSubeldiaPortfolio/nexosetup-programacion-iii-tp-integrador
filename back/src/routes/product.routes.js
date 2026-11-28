// routes/product.routes.js: crud de productos. la ruta solo declara el recorrido:
// requireLoginApi -> (multer) -> validaciones -> controlador. la logica no va aca
import { Router } from "express";
import {
	getCategories,
	getActiveProducts,
	getAllProducts,
	getProductById,
	createProduct,
	editProduct,
	deactivateProduct,
	activateProduct
} from "../controllers/product.controllers.js";
import { requireLoginApi } from "../middlewares/middlewares.js";
import { uploadImage } from "../middlewares/upload.js";
import { validateId, validateListQuery, validateProductBody } from "../middlewares/validators.js";

const router = Router();

// rutas publicas (las usa el front de los clientes)
// ojo con el orden: /categories y /active tienen que ir antes de /:id, sino express las toma como un id
router.get("/categories", getCategories);
router.get("/active", validateListQuery, getActiveProducts);

// rutas del admin, hace falta sesion iniciada
router.get("/", requireLoginApi, validateListQuery, getAllProducts);

// validateId corta con 400 si el id no es numero (tambien frena sql injection por la url)
router.get("/:id", validateId, getProductById);

// primero multer (lee el multipart y guarda la imagen), despues validamos el body, despues el controlador
router.post("/", requireLoginApi, uploadImage, validateProductBody, createProduct);
router.put("/:id", requireLoginApi, validateId, uploadImage, validateProductBody, editProduct);

router.delete("/:id", requireLoginApi, validateId, deactivateProduct);
router.patch("/:id/activate", requireLoginApi, validateId, activateProduct);

export default router;
