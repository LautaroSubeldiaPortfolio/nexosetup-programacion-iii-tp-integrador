// controllers/sale.controllers.js: endpoints de ventas
import { createSale, selectSalesWithProducts } from "../models/sale.models.js";
import { numeroTicket } from "../utils/index.js";

// post /api/sales  -> lo llama el front cuando el cliente confirma la compra
// body esperado: { customer_name, items: [{ product_id, quantity }] } (sin precios, el back los busca)
export const postSale = async (req, res, next) => {
	try {
		const { customer_name, items } = req.body;

		// si mandan el mismo producto dos veces, sumamos las cantidades
		// (product_sales tiene clave primaria compuesta y no admite repetidos)
		const agrupados = new Map();
		items.forEach((item) => {
			const id = Number(item.product_id);
			agrupados.set(id, (agrupados.get(id) || 0) + Number(item.quantity));
		});
		// pasamos el Map de vuelta a un array de objetos para el modelo
		const itemsLimpios = [...agrupados].map(([product_id, quantity]) => ({ product_id, quantity }));

		// toda la logica de la transaccion esta en el modelo
		const sale = await createSale(customer_name.trim(), itemsLimpios);

		// devolvemos todo lo que necesita el front para armar el ticket (number = n° con ceros)
		res.status(201).json({
			message: "Venta registrada",
			sale: { ...sale, number: numeroTicket(sale.id) }
		});
	} catch (error) {
		next(error);
	}
};

// get /api/sales  -> listado de ventas con sus productos (solo admin, lo protege la ruta)
export const getSales = async (req, res, next) => {
	try {
		res.status(200).json(await selectSalesWithProducts());
	} catch (error) {
		next(error);
	}
};
