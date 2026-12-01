// models/sale.models.js: ventas. es el modelo mas importante para explicar
// relacion muchos a muchos: una venta tiene muchos productos y un producto esta en muchas ventas
// -> se resuelve con la tabla intermedia product_sales (sale_id, product_id, quantity, unit_price)
import pool from "../database/db.js";
import { fechaArgentina } from "../utils/index.js";

// crea la venta y sus renglones en product_sales
// uso una transaccion: o se guarda todo o no se guarda nada
// (si se insertara la venta y fallara el insert de renglones, quedaria una venta vacia)
export const createSale = async (userName, items) => {
	// getConnection = saco UNA conexion del pool y la uso para todo el proceso,
	// porque una transaccion tiene que viajar siempre por la misma conexion
	const connection = await pool.getConnection();

	try {
		await connection.beginTransaction(); // desde aca nada es definitivo hasta el commit

		// los precios los leo de la bd, nunca confio en el precio que manda el front
		// IN (?) con un array se expande solo a IN (1,2,3); filtro active = 1 para no vender inactivos
		const ids = items.map((item) => item.product_id);
		const [products] = await connection.query(
			"SELECT id, name, variant, price FROM products WHERE id IN (?) AND active = 1",
			[ids]
		);

		// si pidieron 3 ids y la bd encontro menos, alguno no existe o esta inactivo
		if (products.length !== ids.length) {
			const error = new Error("Hay productos que no existen o ya no están disponibles");
			error.status = 400;
			throw error; // el catch hace rollback y el errorHandler responde 400
		}

		// armamos cada renglon con los datos reales de la bd
		const renglones = items.map((item) => {
			const product = products.find((p) => p.id === item.product_id);
			return {
				product_id: product.id,
				name: product.name,
				variant: product.variant,
				quantity: item.quantity,
				unit_price: product.price,
				// round a 2 decimales para evitar errores de coma flotante (0.1 + 0.2)
				subtotal: Math.round(product.price * item.quantity * 100) / 100
			};
		});

		// total = suma de subtotales (reduce acumula en acc)
		const total = Math.round(renglones.reduce((acc, r) => acc + r.subtotal, 0) * 100) / 100;
		const date = fechaArgentina();

		// 1) insertamos la venta (cabecera)
		const [result] = await connection.query(
			"INSERT INTO sales (user_name, date, total_price) VALUES (?, ?, ?)",
			[userName, date, total]
		);
		const saleId = result.insertId;

		// 2) insert masivo de los renglones: VALUES ? con un array de arrays -> una sola consulta
		// guardamos unit_price en cada renglon para que si el precio cambia despues, el historial no se rompa
		const valores = renglones.map((r) => [saleId, r.product_id, r.quantity, r.unit_price]);
		await connection.query(
			"INSERT INTO product_sales (sale_id, product_id, quantity, unit_price) VALUES ?",
			[valores]
		);

		await connection.commit(); // todo salio bien: se guarda definitivamente

		return { id: saleId, date, user_name: userName, total_price: total, items: renglones };
	} catch (error) {
		await connection.rollback(); // algo fallo: se deshace todo lo hecho en la transaccion
		throw error; // lo relanzamos para que el controlador lo mande al errorHandler
	} finally {
		connection.release(); // siempre devolver la conexion al pool, haya ido bien o mal
	}
};

// una fila por cada producto de cada venta (sirve para el excel y para armar el listado)
// JOIN de 3 tablas: sales -> product_sales -> products
export const selectSalesRows = async () => {
	const sql = `
		SELECT s.id AS sale_id, s.date, s.user_name, s.total_price,
		       p.id AS product_id, p.name, p.variant, ps.quantity, ps.unit_price
		FROM sales s
		JOIN product_sales ps ON ps.sale_id = s.id
		JOIN products p ON p.id = ps.product_id
		ORDER BY s.id DESC, p.name`;
	const [rows] = await pool.query(sql);
	return rows;
};

// ventas con sus productos adentro: [{ id, date, user_name, total_price, products: [...] }]
// el join devuelve filas planas (la venta se repite por cada producto), aca las agrupamos
export const selectSalesWithProducts = async () => {
	const rows = await selectSalesRows();
	// Map = clave -> valor, la clave es el id de la venta (mantiene el orden de insercion)
	const ventas = new Map();

	rows.forEach((row) => {
		// si es la primera vez que vemos esta venta, creamos su objeto con la lista vacia
		if (!ventas.has(row.sale_id)) {
			ventas.set(row.sale_id, {
				id: row.sale_id,
				date: row.date,
				user_name: row.user_name,
				total_price: row.total_price,
				products: []
			});
		}
		// y agregamos el producto de esta fila a su venta
		ventas.get(row.sale_id).products.push({
			id: row.product_id,
			name: row.name,
			variant: row.variant,
			quantity: row.quantity,
			unit_price: row.unit_price
		});
	});

	return [...ventas.values()];
};
