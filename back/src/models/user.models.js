// models/user.models.js: usuarios administradores
import pool from "../database/db.js";

// cuantos usuarios hay (sirve para saber si todavia no existe ningun admin)
export const countUsers = async () => {
	const [[{ total }]] = await pool.query("SELECT COUNT(*) AS total FROM users");
	return total;
};

// el password que llega ya viene hasheado desde el controlador
// (el modelo nunca ve la contraseña en texto plano)
export const insertUser = async (name, email, passwordHash) => {
	const sql = "INSERT INTO users (name, email, password) VALUES (?, ?, ?)";
	const [result] = await pool.query(sql, [name, email, passwordHash]);
	return result.insertId;
};

// buscamos solo por email, el password se compara aparte con bcrypt
// (no se puede hacer WHERE password = ? porque el hash cambia en cada hasheo por el salt)
export const selectUserByEmail = async (email) => {
	const [rows] = await pool.query("SELECT * FROM users WHERE email = ?", [email]);
	return rows.length > 0 ? rows[0] : null;
};
