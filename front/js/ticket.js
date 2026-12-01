// ! js/ticket.js: ticket de compra (datos que devolvio la api) + descarga en pdf
// ! pantalla del ticket: muestra la venta que devolvio la api, baja el pdf y reinicia el sistema
exigirNombre();

// ! la venta llega por sessionStorage, la guardo carrito.js despues de que el back respondio 201
let venta = null;
try {
	venta = JSON.parse(sessionStorage.getItem("ticket"));
} catch (e) {}

// ! si entran directo a ticket.html sin haber comprado, no hay nada que mostrar
if (!venta) {
	window.location.href = "productos.html";
}

// ! el back manda la fecha en formato mysql (yyyy-mm-dd hh:mm:ss), la damos vuelta a formato argentino
const textoFecha = (fecha) => {
	// ! viene como "2026-11-23 17:35:29", la mostramos como dd/mm/aaaa hh:mm
	const [dia, hora] = fecha.split(" ");
	const [anio, mes, d] = dia.split("-");
	return `${d}/${mes}/${anio} ${hora.slice(0, 5)}`;
};

const dibujarTicket = () => {
	document.getElementById("tNumero").textContent = venta.number;
	document.getElementById("tFecha").textContent = textoFecha(venta.date);
	document.getElementById("tCliente").textContent = venta.user_name;
	document.getElementById("tTotal").textContent = formatearPrecio(venta.total_price);

	document.getElementById("tDetalle").replaceChildren(
		...venta.items.map((item) =>
			el(
				"tr",
				{},
				el("td", {}, item.variant ? `${item.name} (${item.variant})` : item.name),
				el("td", { class: "num" }, String(item.quantity)),
				el("td", { class: "num" }, formatearPrecio(item.unit_price)),
				el("td", { class: "num" }, formatearPrecio(item.subtotal))
			)
		)
	);
};

/* # =====================
# 	pdf (jsPDF)
# =====================*/
// ! jsPDF viene de un cdn (ver ticket.html); se arma el pdf escribiendo texto en coordenadas
const descargarPdf = () => {
	if (!window.jspdf) {
		alert("No se pudo cargar la librería del PDF, revisá tu conexión a internet");
		return;
	}

	const { jsPDF } = window.jspdf;
	const doc = new jsPDF();

	// ! igual que con pygame, se trabaja con coordenadas x e y
	let y = 20;

	doc.setFontSize(20);
	doc.text("NexoSetup", 20, y);
	y += 8;
	doc.setFontSize(11);
	doc.text("Ticket de compra", 20, y);

	y += 12;
	doc.text(`N° de venta: ${venta.number}`, 20, y);
	y += 7;
	doc.text(`Fecha: ${textoFecha(venta.date)}`, 20, y);
	y += 7;
	doc.text(`Cliente: ${venta.user_name}`, 20, y);

	y += 12;
	doc.setFontSize(12);
	doc.text("Detalle", 20, y);
	y += 8;
	doc.setFontSize(10);

	venta.items.forEach((item) => {
		// ! si no hay mas lugar en la hoja pasamos a otra
		if (y > 270) {
			doc.addPage();
			y = 20;
		}
		const nombre = item.variant ? `${item.name} (${item.variant})` : item.name;
		doc.text(`${item.quantity} x ${nombre}`, 20, y);
		doc.text(formatearPrecio(item.subtotal), 190, y, { align: "right" });
		y += 7;
	});

	y += 8;
	doc.setFontSize(14);
	doc.text(`TOTAL: ${formatearPrecio(venta.total_price)}`, 190, y, { align: "right" });

	doc.save(`ticket-nexosetup-${venta.number}.pdf`);
};

document.getElementById("btnPdf").addEventListener("click", descargarPdf);

// ! salir: se borra todo lo de la compra y el sistema vuelve a empezar (es un autoservicio, no un e-commerce)
// ! requisito: al salir el sistema se reinicia (se borra nombre, ticket y carrito)
document.getElementById("btnSalir").addEventListener("click", () => {
	sessionStorage.removeItem("ticket");
	sessionStorage.removeItem("nombreUsuario");
	localStorage.removeItem(CLAVE_CARRITO);
	window.location.href = "index.html";
});

if (venta) {
	dibujarTicket();
}
