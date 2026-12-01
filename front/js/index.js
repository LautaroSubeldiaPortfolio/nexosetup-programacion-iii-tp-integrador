// ! js/index.js: pantalla de bienvenida (requisito: pedir el nombre antes de dejar ver los productos)
// ! pantalla de bienvenida: guarda el nombre y deja pasar a los productos
const formBienvenida = document.getElementById("formBienvenida");
const inputNombre = document.getElementById("nombre");
const errorNombre = document.getElementById("errorNombre");

// ! si ya habia puesto el nombre lo dejamos cargado
// ! si vuelve a esta pantalla despues de haber puesto el nombre, se lo dejamos cargado
inputNombre.value = obtenerNombre() || "";

formBienvenida.addEventListener("submit", (event) => {
	// ! frenamos el envio normal del form (que recargaria la pagina) y validamos nosotros
	event.preventDefault();

	const nombre = inputNombre.value.trim();

	if (nombre.length < 2) {
		errorNombre.textContent = "Escribí tu nombre (mínimo 2 letras) para continuar";
		errorNombre.hidden = false;
		inputNombre.focus();
		return;
	}

	// ! guardamos el nombre para que lo usen las demas pantallas (y despues viaja a la venta como customer_name)
	sessionStorage.setItem("nombreUsuario", nombre);
	window.location.href = "productos.html";
});
