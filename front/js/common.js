// ! js/common.js: funciones compartidas por todas las pantallas del front (carrito, nombre, formato, helpers)
// ! ojo: son scripts clasicos (sin modules), por eso las funciones son globales y cada html tiene que
// ! cargar config.js y common.js ANTES que el js propio de la pagina
/* # =====================
#	carrito (localStorage)
# =====================*/
// ! el carrito vive en localStorage mientras dura la compra
// ! formato: [{ id, name, variant, price, image, quantity }]
// ! por que localStorage y no una variable: si recargan la pagina o cambian de pantalla (html distinto) una variable se pierde, localStorage no
const CLAVE_CARRITO = "nexosetup_carrito";
const CANTIDAD_MAXIMA = 20;

// ! localStorage solo guarda strings: guardamos con JSON.stringify y leemos con JSON.parse
// ! el try/catch es por si el json esta roto o el storage esta bloqueado: devolvemos carrito vacio
const leerCarrito = () => {
	try {
		return (JSON.parse(localStorage.getItem(CLAVE_CARRITO)) || []).map((i) => ({ ...i, quantity: Math.min(i.quantity, CANTIDAD_MAXIMA) }));
	} catch (e) {
		return [];
	}
};

// ! cada vez que cambia el carrito lo guardamos y refrescamos el numerito del header
const guardarCarrito = (carrito) => {
	localStorage.setItem(CLAVE_CARRITO, JSON.stringify(carrito));
	actualizarContador();
};

const cantidadEnCarrito = (id) => {
	const item = leerCarrito().find((i) => i.id === id);
	return item ? item.quantity : 0;
};

// ! suma o resta cantidad, si llega a 0 el producto sale del carrito
// ! delta = +1 / -1. Math.min pone el tope de 20 (el mismo limite que valida el back)
// ! el filter del final saca los items que quedaron en 0
const cambiarCantidad = (producto, delta) => {
	const carrito = leerCarrito();
	const item = carrito.find((i) => i.id === producto.id);

	if (item) {
		item.quantity = Math.min(CANTIDAD_MAXIMA, item.quantity + delta);
	} else if (delta > 0) {
		carrito.push({
			id: producto.id,
			name: producto.name,
			variant: producto.variant,
			price: producto.price,
			image: producto.image,
			quantity: 1
		});
	}

	guardarCarrito(carrito.filter((i) => i.quantity > 0));
};

const quitarDelCarrito = (id) => {
	guardarCarrito(leerCarrito().filter((i) => i.id !== id));
};

// ! reduce recorre el array acumulando: total += precio * cantidad (solo para mostrar, el total real lo calcula el back)
const totalCarrito = () => leerCarrito().reduce((acc, i) => acc + i.price * i.quantity, 0);

/* # =====================
#	nombre del cliente (sessionStorage)
# =====================*/
// ! sessionStorage = dura mientras la pestaña este abierta (para el nombre del cliente es lo ideal: es un toten compartido)
const obtenerNombre = () => sessionStorage.getItem("nombreUsuario");

// ! sin nombre no se puede ver nada de la tienda, volvemos a la bienvenida
const exigirNombre = () => {
	if (!obtenerNombre()) {
		window.location.href = "index.html";
	}
};

/* # =====================
# 	helpers
# =====================*/
// ! Intl.NumberFormat da el formato argentino: $ 85.000
const formatearPrecio = (valor) => {
	return new Intl.NumberFormat("es-AR", {
		style: "currency",
		currency: "ARS",
		minimumFractionDigits: 0,
		maximumFractionDigits: 2
	}).format(valor);
};

// ! las imagenes se guardan en el back como /img/products/..., armamos la url completa
const urlImagen = (ruta) => {
	if (!ruta) return "img/placeholder.svg";
	return ruta.startsWith("http") ? ruta : `${API_URL}${ruta}`;
};

// ! si la imagen no carga, ponemos el placeholder
const imagenConRespaldo = (src, alt, clase) => {
	const img = document.createElement("img");
	img.src = src;
	img.alt = alt;
	img.loading = "lazy";
	if (clase) img.className = clase;
	img.addEventListener("error", () => {
		img.src = "img/placeholder.svg";
	}, { once: true });
	return img;
};

// ! crea un elemento: el("div", { class: "card" }, hijo1, "texto")
// ! uso textContent y no innerHTML para no meter html de la base de datos en la pagina
// ! helper para crear html desde js sin innerHTML: el("tag", {atributos}, ...hijos)
// ! las claves que empiezan con "on" se convierten en eventos (onclick -> addEventListener("click"))
// ! defensa: "innerHTML con datos de la bd seria un riesgo de xss, con textContent el texto nunca se interpreta como html"
const el = (tag, atributos = {}, ...hijos) => {
	const nodo = document.createElement(tag);
	Object.entries(atributos).forEach(([clave, valor]) => {
		if (clave === "class") nodo.className = valor;
		else if (clave.startsWith("on")) nodo.addEventListener(clave.slice(2), valor);
		else nodo.setAttribute(clave, valor);
	});
	hijos.forEach((hijo) => nodo.append(hijo));
	return nodo;
};

/* # =====================
#	header y footer (se arman con js para no repetir el html en cada pagina)
# =====================*/
const actualizarContador = () => {
	const badge = document.getElementById("contadorCarrito");
	if (!badge) return;

	const cantidad = leerCarrito().reduce((acc, i) => acc + i.quantity, 0);
	badge.textContent = cantidad;
	badge.hidden = cantidad === 0;
};

// ! el header y el footer son iguales en las 4 paginas: los armamos una sola vez desde js en vez de copiar el html
// ! el body trae data-page para saber que link marcar como activo (ver los html)
const armarLayout = () => {
	const pagina = document.body.dataset.page;
	const link = (href, texto, id) => {
		const clase = pagina === id ? "active" : "";
		return `<a href="${href}" class="${clase}">${texto}</a>`;
	};

	document.getElementById("app-header").innerHTML = `
		<header class="header">
			<div class="header__inner">
				<a class="brand" href="index.html">
					<img src="img/logo.svg" alt="Logo de NexoSetup">
					<span>NexoSetup</span>
				</a>
				<nav class="nav" aria-label="Navegación principal">
					${link("index.html", "Inicio", "inicio")}
					${link("productos.html", "Productos", "productos")}
					<a href="carrito.html" class="${pagina === "carrito" ? "active" : ""}">
						Carrito <span class="badge-count" id="contadorCarrito" hidden>0</span>
					</a>
					<button type="button" id="btnTema" aria-label="Cambiar tema">Tema</button>
				</nav>
			</div>
		</header>`;

	document.getElementById("app-footer").innerHTML = `
		<footer class="footer">
			<p>TP Integrador 2026 · Programación III · Lautaro Subeldia</p>
			<p><a href="${API_URL}/login">Panel de administración</a></p>
		</footer>`;

	actualizarContador();

	// ! tema claro/oscuro, se guarda en localStorage para que sobreviva al recargar
	// ! tema claro/oscuro: igual que en el panel, se guarda en localStorage
	document.getElementById("btnTema").addEventListener("click", () => {
		const nuevo = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
		document.documentElement.dataset.theme = nuevo;
		try {
			localStorage.setItem("tema", nuevo);
		} catch (e) {}
	});
};

armarLayout();
