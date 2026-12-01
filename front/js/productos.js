// ! js/productos.js: pantalla de productos (csr = client side rendering: el navegador pide json y dibuja el html)
// ! pantalla de productos: categorias, paginacion y carrito
exigirNombre();

// ! la paginacion la hace el back (LIMIT/OFFSET), el front solo pide la pagina que necesita
const LIMITE = 6; // productos por pagina

const tabs = document.getElementById("tabs");
const grilla = document.getElementById("grilla");
const estado = document.getElementById("estado");
const paginacion = document.getElementById("paginacion");

// ! estado de la pantalla: cuando cambia alguna de estas variables volvemos a dibujar
let categorias = [];
let categoriaActual = null;
let paginaActual = 1;
let productos = []; // ! los de la pagina que se esta mostrando

document.getElementById("saludo").textContent = `Hola, ${obtenerNombre()}`;

/* # =====================
#	pedidos a la api
# =====================*/
// ! helper de fetch: si la api responde con error (status no ok) tiramos una excepcion para caer en el catch
const pedir = async (ruta) => {
	const response = await fetch(`${API_URL}${ruta}`);
	if (!response.ok) {
		throw new Error("La API respondió con un error");
	}
	return response.json();
};

const mostrarError = () => {
	grilla.replaceChildren();
	paginacion.replaceChildren();
	estado.hidden = false;
	estado.textContent = "No pudimos cargar los productos. ";
	estado.append(el("button", { class: "btn btn--small", type: "button", onclick: iniciar }, "Reintentar"));
};

/* # =====================
# 	render
# =====================*/
// ! dibuja las pestañas de categoria con los datos que vinieron de /api/products/categories
const renderTabs = () => {
	tabs.replaceChildren(
		...categorias.map((categoria) =>
			el(
				"button",
				{
					class: `tab ${categoria.id === categoriaActual ? "active" : ""}`,
					type: "button",
					role: "tab",
					"aria-selected": categoria.id === categoriaActual,
					onclick: () => {
						categoriaActual = categoria.id;
						paginaActual = 1; // ! al cambiar de categoria volvemos a la primera pagina
						renderTabs();
						cargarProductos();
					}
				},
				categoria.name
			)
		)
	);
};

// ! arma la tarjeta de un producto; los controles dependen de si ya esta en el carrito
const crearTarjeta = (producto) => {
	const cantidad = cantidadEnCarrito(producto.id);

	// ! si ya esta en el carrito mostramos - cantidad + y quitar, sino el boton agregar
	const controles =
		cantidad === 0
			? el("button", { class: "btn", type: "button", onclick: () => agregar(producto, 1) }, "Agregar al carrito")
			: el(
					"div",
					{ class: "cantidad" },
					el("button", { class: "btn btn--ghost btn--small", type: "button", "aria-label": "Restar uno", onclick: () => agregar(producto, -1) }, "−"),
					el("span", { class: "cantidad__valor" }, String(cantidad)),
					el("button", { class: "btn btn--ghost btn--small", type: "button", "aria-label": "Sumar uno", onclick: () => agregar(producto, 1) }, "+"),
					el("button", { class: "btn btn--danger btn--small", type: "button", onclick: () => quitar(producto) }, "Quitar")
				);

	return el(
		"article",
		{ class: "producto" },
		imagenConRespaldo(urlImagen(producto.image), producto.name, "producto__img"),
		el(
			"div",
			{ class: "producto__body" },
			el("h2", { class: "producto__nombre" }, producto.name),
			el("p", { class: "muted producto__variante" }, producto.variant || ""),
			el("p", { class: "producto__desc" }, producto.description || ""),
			el("p", { class: "producto__precio" }, formatearPrecio(producto.price)),
			controles
		)
	);
};

const renderProductos = () => {
	grilla.replaceChildren(...productos.map(crearTarjeta));
	estado.hidden = productos.length > 0;
	if (productos.length === 0) {
		estado.textContent = "No hay productos disponibles en esta categoría.";
	}
};

// ! botones anterior / numeros / siguiente; totalPages viene en la respuesta del back (pagination.totalPages)
const renderPaginacion = (totalPaginas) => {
	paginacion.replaceChildren();
	if (totalPaginas <= 1) return;

	const ir = (pagina) => {
		paginaActual = pagina;
		cargarProductos();
		window.scrollTo({ top: 0, behavior: "smooth" });
	};

	paginacion.append(
		el("button", { class: "btn btn--ghost btn--small", type: "button", onclick: () => ir(paginaActual - 1), ...(paginaActual === 1 ? { disabled: "" } : {}) }, "Anterior")
	);

	for (let i = 1; i <= totalPaginas; i++) {
		paginacion.append(
			el(
				"button",
				{
					class: `btn btn--small ${i === paginaActual ? "" : "btn--ghost"}`,
					type: "button",
					"aria-current": i === paginaActual ? "page" : "false",
					onclick: () => ir(i)
				},
				String(i)
			)
		);
	}

	paginacion.append(
		el("button", { class: "btn btn--ghost btn--small", type: "button", onclick: () => ir(paginaActual + 1), ...(paginaActual === totalPaginas ? { disabled: "" } : {}) }, "Siguiente")
	);
};

/* # =====================
#	acciones del carrito
# =====================*/
// ! despues de cambiar el carrito solo redibujamos las tarjetas, no hace falta volver a pedir a la api
// ! el carrito esta en localStorage (common.js), no se manda al back hasta confirmar la compra
const agregar = (producto, delta) => {
	cambiarCantidad(producto, delta);
	renderProductos();
};

const quitar = (producto) => {
	quitarDelCarrito(producto.id);
	renderProductos();
};

/* # =====================
# 	carga
# =====================*/
// ! GET /api/products/active?category=..&page=..&limit=..  -> el back responde { data, pagination }
async function cargarProductos() {
	estado.hidden = false;
	estado.textContent = "Cargando productos...";

	try {
		const { data, pagination } = await pedir(`/api/products/active?category=${categoriaActual}&page=${paginaActual}&limit=${LIMITE}`);
		productos = data;
		renderProductos();
		renderPaginacion(pagination.totalPages);
	} catch (error) {
		mostrarError();
	}
}

// ! primero las categorias (para armar las tabs) y despues los productos de la primera
async function iniciar() {
	try {
		categorias = await pedir("/api/products/categories");
		categoriaActual = categoriaActual || categorias[0].id;
		renderTabs();
		await cargarProductos();
	} catch (error) {
		mostrarError();
	}
}

iniciar();
