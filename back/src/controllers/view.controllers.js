// controllers/view.controllers.js: vistas del panel admin (ssr = server side rendering)
// diferencia con la api: aca el servidor NO devuelve json, devuelve html ya armado
// con res.render("vista", datos); ejs mezcla el html con los datos y manda el resultado
import { selectCategories, selectProducts, selectProductById } from "../models/product.models.js";
import { selectSalesWithProducts } from "../models/sale.models.js";

// get /dashboard  -> listado completo separado por categoria
export const showDashboard = async (req, res, next) => {
	try {
		const categories = await selectCategories();
		// sin limit = trae todos; onlyActive false = tambien los inactivos (el admin los ve todos)
		const { rows: products } = await selectProducts({ onlyActive: false });

		// agrupamos los productos por categoria para mostrarlos separados
		const groups = categories.map((category) => ({
			category: category.name,
			products: products.filter((p) => p.category_id === category.id)
		}));

		// los datos del 2do parametro quedan disponibles como variables dentro del ejs
		res.render("dashboard", {
			title: "Productos",
			groups,
			total: products.length,
			activos: products.filter((p) => p.active).length
		});
	} catch (error) {
		next(error);
	}
};

// get /dashboard/productos/nuevo
export const showCreateForm = async (req, res, next) => {
	try {
		const categories = await selectCategories(); // para el <select> de categorias
		res.render("product-form", { title: "Nuevo producto", mode: "crear", product: null, categories });
	} catch (error) {
		next(error);
	}
};

// get /dashboard/productos/:id/editar  (reutiliza la vista del alta)
// la misma vista sirve para crear y editar: mode y product le dicen que mostrar
export const showEditForm = async (req, res, next) => {
	try {
		const product = await selectProductById(req.params.id);
		if (!product) {
			return res.status(404).send("Producto no encontrado");
		}
		const categories = await selectCategories();
		res.render("product-form", { title: "Modificar producto", mode: "editar", product, categories });
	} catch (error) {
		next(error);
	}
};

// get /dashboard/ventas
export const showSales = async (req, res, next) => {
	try {
		const sales = await selectSalesWithProducts();
		res.render("sales", { title: "Ventas", sales });
	} catch (error) {
		next(error);
	}
};
