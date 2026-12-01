// public/js/dashboard.js: baja logica y reactivacion de productos desde el dashboard
// este js corre en el NAVEGADOR (no en node). usa fetch para pegarle a la api del propio back
// flujo: click en "Eliminar/Activar" -> modal de confirmacion -> fetch DELETE/PATCH -> recarga
const modal = document.getElementById("modalConfirm");
const modalTitulo = document.getElementById("modalTitulo");
const modalTexto = document.getElementById("modalTexto");
const modalError = document.getElementById("modalError");
const btnConfirmar = document.getElementById("modalConfirmar");
const btnCancelar = document.getElementById("modalCancelar");

let seleccion = null; // { id, action } del producto que se esta confirmando

// agarramos todos los botones de la tabla (tienen la clase js-toggle) y les ponemos un listener a cada uno
document.querySelectorAll(".js-toggle").forEach((boton) => {
	boton.addEventListener("click", () => {
		// dataset lee los atributos data-id, data-action y data-name del html
		const { id, action, name } = boton.dataset;
		seleccion = { id, action };

		modalError.hidden = true;
		// textContent (y no innerHTML) para que el nombre del producto nunca se interprete como html
		modalTitulo.textContent = action === "desactivar" ? "¿Eliminar producto?" : "¿Activar producto?";
		modalTexto.textContent =
			action === "desactivar"
				? `"${name}" va a quedar inactivo y los clientes ya no lo van a ver.`
				: `"${name}" va a volver a mostrarse a los clientes.`;

		modal.showModal(); // abre el <dialog> nativo
	});
});

btnCancelar.addEventListener("click", () => modal.close());

btnConfirmar.addEventListener("click", async () => {
	if (!seleccion) return;

	// desactivar = DELETE (baja logica, no borra la fila), activar = PATCH
	const url = seleccion.action === "desactivar" ? `/api/products/${seleccion.id}` : `/api/products/${seleccion.id}/activate`;
	const method = seleccion.action === "desactivar" ? "DELETE" : "PATCH";

	try {
		// no hace falta mandar cookies a mano: es el mismo origen, el navegador manda la de sesion solo
		const response = await fetch(url, { method });

		if (response.status === 401) {
			window.location.href = "/login"; // se vencio la sesion
			return;
		}
		// fetch NO tira error con un 400/404/500, hay que mirar response.ok a mano
		if (!response.ok) {
			const data = await response.json();
			throw new Error(data.message);
		}

		window.location.reload(); // recargamos para ver el listado actualizado
	} catch (error) {
		modalError.textContent = error.message || "No se pudo completar la acción";
		modalError.hidden = false;
	}
});
