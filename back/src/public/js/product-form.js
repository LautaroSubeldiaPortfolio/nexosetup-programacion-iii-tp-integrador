// public/js/product-form.js: alta y modificacion de producto (corre en el navegador)
// por que fetch y no el submit normal: asi la pagina no se recarga y mostramos los errores del back
// (el array errors de validators.js) sin perder lo que el usuario escribio
const form = document.getElementById("productForm");
const formError = document.getElementById("formError");
const inputImagen = document.getElementById("image");
const preview = document.getElementById("preview");

// vista previa de la imagen elegida: createObjectURL arma una url temporal local al archivo, sin subirlo
inputImagen.addEventListener("change", () => {
	const archivo = inputImagen.files[0];
	if (archivo) {
		preview.src = URL.createObjectURL(archivo);
	}
});

// arma el cartel de error: mensaje general + lista de errores (con textContent, nunca innerHTML con datos)
const mostrarErrores = (message, errors = []) => {
	formError.innerHTML = "";
	formError.append(message);

	if (errors.length > 0) {
		const lista = document.createElement("ul");
		errors.forEach((texto) => {
			const li = document.createElement("li");
			li.textContent = texto;
			lista.appendChild(li);
		});
		formError.appendChild(lista);
	}
	formError.hidden = false;
	formError.scrollIntoView({ behavior: "smooth", block: "center" });
};

form.addEventListener("submit", async (event) => {
	event.preventDefault(); // frenamos el envio normal del form
	formError.hidden = true;

	// el ejs dejo data-mode (crear/editar) y data-id en el form: asi la misma pantalla sirve para POST y PUT
	const esAlta = form.dataset.mode === "crear";
	const url = esAlta ? "/api/products" : `/api/products/${form.dataset.id}`;
	const method = esAlta ? "POST" : "PUT";

	// formData agarra todos los inputs, incluido el file
	// ojo: no hay que setear el Content-Type a mano, el navegador le pone el boundary solo
	const datos = new FormData(form);

	try {
		const response = await fetch(url, { method, body: datos });

		// 401 = se vencio la sesion, volvemos al login
		if (response.status === 401) {
			window.location.href = "/login";
			return;
		}

		const data = await response.json();

		// 400 (validacion) / 409 / 500: mostramos lo que dijo el back
		if (!response.ok) {
			return mostrarErrores(data.message, data.errors);
		}

		window.location.href = "/dashboard";
	} catch (error) {
		// el catch solo salta si no hubo respuesta (servidor caido, sin red)
		mostrarErrores("No se pudo conectar con el servidor");
	}
});
