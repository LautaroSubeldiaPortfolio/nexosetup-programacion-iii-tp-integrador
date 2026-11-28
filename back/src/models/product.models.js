// models/product.models.js: acceso a la bd para productos y categorias
// capa "model" del mvc: aca va SOLO sql, nada de req/res ni de http.
// el controlador llama a estas funciones y ellas devuelven datos
// seguridad: todos los valores que vienen de afuera van con placeholders (?),
// mysql2 los escapa solo -> eso evita la sql injection
import pool from "../database/db.js";

// query base, une el producto con el nombre de su categoria (JOIN)
// la reutilizamos en varias funciones para no repetir el select
const selectBase = `
	SELECT p.id, p.name, p.variant, p.description, p.price, p.image, p.active,
	       p.category_id, c.name AS category
	FROM products p
	JOIN categories c ON c.id = p.category_id`;

// mysql devuelve active como 1/0, lo pasamos a booleano para el json
const armarProducto = (row) => ({ ...row, active: Boolean(row.active) });

export const selectCategories = async () => {
	// pool.query devuelve [filas, metadata], por eso desestructuramos con [rows]
	const [rows] = await pool.query("SELECT id, name FROM categories ORDER BY id");
	return rows;
};

// listado con filtro por categoria y paginacion
// el where se arma con textos fijos, los valores que mandan los usuarios van siempre por placeholders
export const selectProducts = async ({ onlyActive, categoryId, limit, offset }) => {
	const condiciones = [];
	const params = [];

	// onlyActive = true lo usa la tienda (clientes); el panel admin lo pide en false
	if (onlyActive) {
		condiciones.push("p.active = 1");
	}
	if (categoryId) {
		condiciones.push("p.category_id = ?");
		params.push(categoryId);
	}

	const where = condiciones.length > 0 ? `WHERE ${condiciones.join(" AND ")}` : "";

	// primero el total, lo necesita el front para saber cuantas paginas hay
	// [[{ total }]] = primera fila del resultado, campo total
	const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM products p ${where}`, params);

	let sql = `${selectBase} ${where} ORDER BY p.category_id, p.id`;
	const paramsListado = [...params]; // copia, para no tocar los params del count

	// sin limit (el dashboard) trae todo; con limit pagina: LIMIT cuantos OFFSET cuantos saltear
	if (limit) {
		sql += " LIMIT ? OFFSET ?";
		paramsListado.push(limit, offset);
	}

	const [rows] = await pool.query(sql, paramsListado);
	return { rows: rows.map(armarProducto), total };
};

// devuelve el producto o null si no existe (el controlador decide si responde 404)
export const selectProductById = async (id) => {
	const [rows] = await pool.query(`${selectBase} WHERE p.id = ?`, [id]);
	return rows.length > 0 ? armarProducto(rows[0]) : null;
};

export const insertProduct = async ({ name, variant, description, price, image, category_id }) => {
	const sql = `INSERT INTO products (name, variant, description, price, image, category_id)
	             VALUES (?, ?, ?, ?, ?, ?)`;
	const [result] = await pool.query(sql, [name, variant, description, price, image, category_id]);
	return result.insertId; // id autoincremental que le asigno mysql
};

// si no llega imagen nueva (null) el COALESCE deja la que ya estaba
// COALESCE(a, b) devuelve el primer valor que no sea null
export const updateProduct = async (id, { name, variant, description, price, image, category_id }) => {
	const sql = `UPDATE products
	             SET name = ?, variant = ?, description = ?, price = ?, category_id = ?,
	                 image = COALESCE(?, image)
	             WHERE id = ?`;
	const [result] = await pool.query(sql, [name, variant, description, price, category_id, image, id]);
	return result;
};

// baja logica (active = 0) y reactivacion (active = 1)
// por que no DELETE: el producto puede estar en ventas viejas (foreign key de product_sales)
// y ademas asi se puede reactivar. result.affectedRows dice cuantas filas toco (0 = id inexistente)
export const setProductActive = async (id, active) => {
	const [result] = await pool.query("UPDATE products SET active = ? WHERE id = ?", [active ? 1 : 0, id]);
	return result;
};
