// controllers/user.controllers.js: alta de usuarios administradores
import bcrypt from "bcrypt";
import { countUsers, insertUser } from "../models/user.models.js";

// post /api/users  -> crea un usuario administrador
export const createAdminUser = async (req, res, next) => {
	try {
		const { name, email, password } = req.body;

		// si todavia no hay ningun admin dejamos crear el primero sin login
		// (sino nadie podria entrar nunca), de ahi en adelante hace falta estar logueado
		const total = await countUsers();
		if (total > 0 && !req.session.user) {
			return res.status(401).json({ message: "Tenés que iniciar sesión como administrador" });
		}

		// hasheamos ANTES de guardar: en la bd nunca queda la contraseña real.
		// bcrypt agrega un salt aleatorio, por eso dos usuarios con la misma clave tienen hashes distintos
		// 10 = salt rounds, cuantas vueltas de hasheo (mas vueltas = mas lento y mas seguro)
		const passwordHash = await bcrypt.hash(password, 10);
		// el email se guarda en minuscula para que el login no dependa de mayusculas
		const id = await insertUser(name.trim(), email.trim().toLowerCase(), passwordHash);

		res.status(201).json({ message: "Usuario administrador creado", id });
	} catch (error) {
		next(error); // si el email esta repetido el errorHandler responde 409
	}
};
