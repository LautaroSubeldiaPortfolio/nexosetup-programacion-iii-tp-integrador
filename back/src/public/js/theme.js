// public/js/theme.js: cambia el tema claro/oscuro y lo guarda en localStorage para que sobreviva al recargar
// el tema es un atributo (data-theme) en <html>; el css tiene variables distintas segun ese atributo
// el script inline del head aplica el tema guardado antes de pintar (evita el parpadeo)
const btnTema = document.getElementById("btnTema");

btnTema.addEventListener("click", () => {
	const actual = document.documentElement.dataset.theme;
	const nuevo = actual === "dark" ? "light" : "dark";

	document.documentElement.dataset.theme = nuevo;
	// try/catch porque localStorage puede estar bloqueado (modo privado) y no queremos que rompa
	try {
		localStorage.setItem("tema", nuevo);
	} catch (e) {}
});
