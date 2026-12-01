// controllers/auth.controllers.js: login y logout del panel admin
// autenticacion por sesion: al loguearse el servidor guarda al usuario en req.session
// y manda una cookie (connect.sid); en cada peticion siguiente el navegador la devuelve
// y express-session reconstruye req.session. el front nunca ve el password ni el hash
import bcrypt from "bcrypt";
import { selectUserByEmail } from "../models/user.models.js";

// get /login
export const showLogin = (req, res) => {
	// si ya hay sesion no tiene sentido mostrar el login
	if (req.session.user) {
		return res.redirect("/dashboard");
	}
	res.render("login", { title: "Login", error: null });
};

// post /login  (viene de un <form> html, por eso usamos express.urlencoded)
export const login = async (req, res, next) => {
	try {
		const { email, password } = req.body;
		const user = await selectUserByEmail(email.trim().toLowerCase());

		// comparamos el password del form contra el hash de la bd
		// bcrypt.compare vuelve a hashear con el mismo salt (esta dentro del hash) y compara
		// si el usuario no existe no llamamos a compare y queda en false
		const passwordOk = user ? await bcrypt.compare(password, user.password) : false;

		// mismo mensaje si falla el email o el password, asi no damos pistas de cual esta mal
		if (!passwordOk) {
			return res.status(401).render("login", { title: "Login", error: "Email o contraseña incorrectos" });
		}

		// guardamos en la sesion lo justo, nunca el hash
		req.session.user = { id: user.id, name: user.name, email: user.email };
		res.redirect("/dashboard");
	} catch (error) {
		next(error);
	}
};

// post /logout
export const logout = (req, res, next) => {
	// destroy borra la sesion del servidor; despues borramos tambien la cookie del navegador
	req.session.destroy((err) => {
		if (err) return next(err);
		res.clearCookie("connect.sid");
		res.redirect("/login");
	});
};
