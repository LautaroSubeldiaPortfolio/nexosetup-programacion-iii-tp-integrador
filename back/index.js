/* # =====================================================================
#	index.js = punto de entrada del back (se arranca con npm run dev)
#	que hace: arma la app de express, le engancha los middlewares
#	globales, monta las rutas y levanta el servidor.
#	el orden de los app.use() IMPORTA: express los ejecuta de arriba
#	hacia abajo para cada peticion.
#	defensa: "una request entra por aca, pasa por los middlewares
#	globales, despues la agarra la ruta que matchea, y si nadie la
#	atiende cae en notFound; si algo tira error cae en errorHandler"
# =====================================================================*/

/* # =====================
#	importaciones
# =====================*/
// ! proyecto en esm ("type": "module" en el package.json), por eso import y no require
import express from "express";
import cors from "cors";
import session from "express-session";
import environments from "./src/config/environments.js";
import { loggerUrl, notFound, errorHandler } from "./src/middlewares/middlewares.js";
// ! los routers vienen de un "barril" (routes/index.js) para importar todo en una sola linea
import { productRoutes, saleRoutes, userRoutes, authRoutes, viewRoutes, exportRoutes } from "./src/routes/index.js";
import { __dirname, join } from "./src/utils/index.js";

/* # =====================
#	config
# =====================*/
// ! sacamos las variables ya leidas del .env (puerto, clave de sesion, url del front)
const { port, session_key, front_url } = environments;
// ! app = la instancia de express, todo cuelga de ella
const app = express();

// ! le decimos a express que renderice con ejs (motor de plantillas del panel admin)
app.set("view engine", "ejs");
// ! y en que carpeta estan los .ejs, con join para que ande en cualquier sistema operativo
app.set("views", join(__dirname, "src/views"));

/* # =====================
#	middlewares globales
#	(corren en TODAS las peticiones, en este orden)
# =====================*/
// ! cors: el front corre en otro origen (localhost:5500) y el navegador por defecto
// ! bloquea los fetch cross-origin; con cors() el back avisa que lo permite.
// ! si falta esto, el front tira "blocked by CORS policy" en la consola
app.use(cors());
// ! logger propio: imprime metodo y url de cada peticion (sirve para ver que pasa)
app.use(loggerUrl);
// ! lee el body cuando viene como json (fetch con Content-Type: application/json)
// ! y lo deja listo en req.body
app.use(express.json());
// ! lo mismo pero para <form> html comunes (application/x-www-form-urlencoded),
// ! lo usa el login; extended:true deja leer objetos anidados
app.use(express.urlencoded({ extended: true }));
// ! sirve archivos estaticos tal cual (css, js del panel, imagenes) sin escribir una ruta por archivo
// ! por ej: GET /img/logo.svg -> src/public/img/logo.svg
app.use(express.static(join(__dirname, "src/public")));

// ! sesiones: el servidor guarda los datos del usuario logueado en memoria
// ! y le manda al navegador solo una cookie con un id firmado
app.use(
	session({
		secret: session_key, // ! firma la cookie para que no se pueda falsificar
		resave: false, // ! no vuelve a guardar la sesion si no hubo cambios
		saveUninitialized: false // ! no crea sesion (ni cookie) para visitantes que no se loguearon
	})
);

// ! res.locals = variables que quedan disponibles en TODAS las vistas ejs
// ! asi en el header podemos preguntar "if (user)" sin pasarlo desde cada controlador
app.use((req, res, next) => {
	res.locals.user = req.session.user || null;
	res.locals.frontUrl = front_url;
	next();
});

/* # =====================
#	rutas
#	cada app.use(prefijo, router) "monta" un router bajo ese prefijo
# =====================*/
app.use("/api/products", productRoutes); // ! crud de productos (json)
app.use("/api/sales", saleRoutes); // ! registrar y listar ventas (json)
app.use("/api/users", userRoutes); // ! alta del admin (json)
app.use("/dashboard", viewRoutes); // ! vistas del panel (ssr con ejs), protegidas con login
app.use("/export", exportRoutes); // ! descarga del excel
app.use("/", authRoutes); // ! /login y /logout

app.get("/", (req, res) => res.redirect("/dashboard")); // ! si no hay sesion, requireLogin lo manda al login

// ! estos dos van SIEMPRE al final:
// ! notFound -> si ninguna ruta de arriba respondio, devuelve 404
// ! errorHandler -> atrapa cualquier error (next(err) o throw) y arma la respuesta
app.use(notFound);
app.use(errorHandler);

// ! recien aca el servidor queda escuchando peticiones en el puerto
app.listen(port, () => {
	console.log(`Servidor corriendo en http://localhost:${port}`);
});
