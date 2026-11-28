// controllers/product.controllers.js: logica de los endpoints de productos
// el controlador: recibe req, llama al modelo, arma la respuesta (res).
// NO escribe sql (eso es del modelo) ni valida formato (eso ya lo hizo el middleware)
// patron de todos: try { ... } catch (error) { next(error) } -> el errorHandler responde
import fs from "node:fs";
import {
	selectCategories,
	selectProducts,
	selectProductById,
	insertProduct,
	updateProduct,
	setProductActive
} from "../models/product.models.js";

const IMAGEN_POR_DEFECTO = "/img/placeholder.svg";

// la imagen que guardo multer, o null si no subieron ninguna
// (la ruta es la que usa el navegador, no la del disco)
const rutaImagen = (req) => (req.file ? `/img/products/${req.file.filename}` : null);

// si despues de subir la imagen falla algo, la borramos para no dejar archivos huerfanos
const borrarImagenSubida = (req) => {
	if (req.file) {
		fs.unlink(req.file.path, () => {});
	}
};

// objeto de paginacion que consume el front: ceil redondea hacia arriba (13 productos / 6 = 3 paginas)
const armarPaginacion = ({ page, limit }, total) => ({
	page,
	limit,
	total,
	totalPages: Math.max(1, Math.ceil(total / limit))
});

// get /api/products/categories
export const getCategories = async (req, res, next) => {
	try {
		res.status(200).json(await selectCategories());
	} catch (error) {
		next(error);
	}
};

// get /api/products/active?category=1&page=1&limit=6  (lo usa la tienda, solo productos activos)
// req.listParams lo dejo validateListQuery ya validado y convertido a numeros
export const getActiveProducts = async (req, res, next) => {
	try {
		const { limit, offset, categoryId } = req.listParams;
		const { rows, total } = await selectProducts({ onlyActive: true, categoryId, limit, offset });

		res.status(200).json({ data: rows, pagination: armarPaginacion(req.listParams, total) });
	} catch (error) {
		next(error);
	}
};

// get /api/products  (todos, activos e inactivos, solo admin)
export const getAllProducts = async (req, res, next) => {
	try {
		const { limit, offset, categoryId } = req.listParams;
		const { rows, total } = await selectProducts({ onlyActive: false, categoryId, limit, offset });

		res.status(200).json({ data: rows, pagination: armarPaginacion(req.listParams, total) });
	} catch (error) {
		next(error);
	}
};

// get /api/products/:id
export const getProductById = async (req, res, next) => {
	try {
		const product = await selectProductById(req.params.id);

		// un producto inactivo solo lo puede ver el admin, para el cliente es como si no existiera
		if (!product || (!product.active && !req.session.user)) {
			return res.status(404).json({ message: "Producto no encontrado" });
		}

		res.status(200).json(product);
	} catch (error) {
		next(error);
	}
};

// post /api/products  (multipart: name, variant, description, price, category_id, image)
// 201 = created. req.body ya viene limpio desde validateProductBody
export const createProduct = async (req, res, next) => {
	try {
		const image = rutaImagen(req) || IMAGEN_POR_DEFECTO;
		const id = await insertProduct({ ...req.body, image });

		res.status(201).json({ message: "Producto creado", id });
	} catch (error) {
		borrarImagenSubida(req); // si fallo el insert, no dejamos la imagen colgada
		next(error);
	}
};

// put /api/products/:id
export const editProduct = async (req, res, next) => {
	try {
		const existe = await selectProductById(req.params.id);
		if (!existe) {
			borrarImagenSubida(req);
			return res.status(404).json({ message: "Producto no encontrado" });
		}

		// si no subieron imagen nueva rutaImagen devuelve null y el COALESCE del modelo conserva la anterior
		// la imagen vieja no se borra del disco, queda ahi (no jode a nadie)
		await updateProduct(req.params.id, { ...req.body, image: rutaImagen(req) });

		res.status(200).json({ message: "Producto modificado" });
	} catch (error) {
		borrarImagenSubida(req);
		next(error);
	}
};

// delete /api/products/:id  -> baja logica, no borra la fila
export const deactivateProduct = async (req, res, next) => {
	try {
		// affectedRows = 0 significa que no existe ese id
		const result = await setProductActive(req.params.id, false);
		if (result.affectedRows === 0) {
			return res.status(404).json({ message: "Producto no encontrado" });
		}

		res.status(200).json({ message: "Producto desactivado" });
	} catch (error) {
		next(error);
	}
};

// patch /api/products/:id/activate  (patch = modificacion parcial, solo cambia el campo active)
export const activateProduct = async (req, res, next) => {
	try {
		const result = await setProductActive(req.params.id, true);
		if (result.affectedRows === 0) {
			return res.status(404).json({ message: "Producto no encontrado" });
		}

		res.status(200).json({ message: "Producto activado" });
	} catch (error) {
		next(error);
	}
};
