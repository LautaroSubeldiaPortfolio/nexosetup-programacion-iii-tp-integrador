// ! js/carrito.js: pantalla del carrito. cambia cantidades, quita productos y confirma la compra (POST /api/sales)
// ! pantalla del carrito: cambiar cantidades, quitar productos y confirmar la compra
exigirNombre();

const vacio = document.getElementById("vacio");
const contenido = document.getElementById("contenido");
const lista = document.getElementById("lista");
const total = document.getElementById("total");
const modal = document.getElementById("modalCompra");
const modalResumen = document.getElementById("modalResumen");
const modalError = document.getElementById("modalError");
const btnAceptar = document.getElementById("modalAceptar");

// ! redibuja el carrito entero desde localStorage; si esta vacio mostramos el cartel de carrito vacio
const render = () => {
	const carrito = leerCarrito();

	vacio.hidden = carrito.length > 0;
	contenido.hidden = carrito.length === 0;
	if (carrito.length === 0) return;

	lista.replaceChildren(
		...carrito.map((item) =>
			el(
				"article",
				{ class: "renglon card" },
				imagenConRespaldo(urlImagen(item.image), item.name, "renglon__img"),
				el(
					"div",
					{ class: "renglon__info" },
					el("h2", { class: "renglon__nombre" }, item.name),
					el("p", { class: "muted" }, item.variant || ""),
					el("p", {}, `${formatearPrecio(item.price)} c/u`)
				),
				el(
					"div",
					{ class: "cantidad" },
					el("button", { class: "btn btn--ghost btn--small", type: "button", "aria-label": "Restar uno", onclick: () => cambiar(item, -1) }, "−"),
					el("span", { class: "cantidad__valor" }, String(item.quantity)),
					el("button", { class: "btn btn--ghost btn--small", type: "button", "aria-label": "Sumar uno", onclick: () => cambiar(item, 1) }, "+")
				),
				el("p", { class: "renglon__subtotal" }, formatearPrecio(item.price * item.quantity)),
				el("button", { class: "btn btn--danger btn--small", type: "button", onclick: () => quitar(item) }, "Quitar")
			)
		)
	);

	total.textContent = formatearPrecio(totalCarrito());
};

const cambiar = (item, delta) => {
	cambiarCantidad(item, delta);
	render();
};

const quitar = (item) => {
	quitarDelCarrito(item.id);
	render();
};

/* # =====================
#	confirmar compra
# =====================*/
document.getElementById("btnConfirmar").addEventListener("click", () => {
	const cantidad = leerCarrito().reduce((acc, i) => acc + i.quantity, 0);
	modalResumen.textContent = `${cantidad} producto(s) por un total de ${formatearPrecio(totalCarrito())}.`;
	modalError.hidden = true;
	btnAceptar.disabled = false;
	modal.showModal();
});

document.getElementById("modalCancelar").addEventListener("click", () => modal.close());

btnAceptar.addEventListener("click", async () => {
	// ! POST /api/sales: mandamos nombre + [{product_id, quantity}]
	btnAceptar.disabled = true; // evita que hagan doble click y se registre dos veces

	// ! al back solo le mandamos ids y cantidades, el precio lo calcula el con lo que tiene en la bd
	const body = {
		customer_name: obtenerNombre(),
		items: leerCarrito().map((i) => ({ product_id: i.id, quantity: i.quantity }))
	};

	try {
		const response = await fetch(`${API_URL}/api/sales`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(body)
		});
		const data = await response.json();

		if (!response.ok) {
			const detalle = data.errors ? ` ${data.errors.join(". ")}` : "";
			throw new Error(`${data.message}.${detalle}`);
		}

		// ! guardamos el ticket para mostrarlo en la otra pantalla y vaciamos el carrito
		// ! el back respondio 201 con la venta: la guardamos para que ticket.html la muestre
		sessionStorage.setItem("ticket", JSON.stringify(data.sale));
		localStorage.removeItem(CLAVE_CARRITO);
		window.location.href = "ticket.html";
	} catch (error) {
		modalError.textContent = error.message === "Failed to fetch" ? "No se pudo conectar con el servidor" : error.message;
		modalError.hidden = false;
		btnAceptar.disabled = false;
	}
});

render();
