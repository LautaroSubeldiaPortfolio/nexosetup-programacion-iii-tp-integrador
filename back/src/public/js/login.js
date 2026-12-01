// public/js/login.js: boton de acceso rapido para los testers
// solo completa los dos inputs con el admin de prueba; el login real lo hace el form (POST /login)
const btnAcceso = document.getElementById("btnAcceso");

btnAcceso.addEventListener("click", () => {
	document.getElementById("email").value = "admin@nexosetup.com";
	document.getElementById("password").value = "Admin1234!";
});
