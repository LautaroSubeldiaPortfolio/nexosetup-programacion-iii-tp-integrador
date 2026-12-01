// controllers/export.controllers.js: exportar las ventas a excel (requisito de la consigna)
// usamos exceljs: arma un .xlsx en memoria y lo escribe directo en la respuesta http
import ExcelJS from "exceljs";
import { selectSalesRows } from "../models/sale.models.js";
import { numeroTicket } from "../utils/index.js";

// get /export/sales  -> descarga un .xlsx con todas las ventas
export const exportSales = async (req, res, next) => {
	try {
		// una fila por producto de cada venta (el mismo query que usa el panel)
		const rows = await selectSalesRows();

		// workbook = el archivo excel, worksheet = una hoja
		const workbook = new ExcelJS.Workbook();
		const sheet = workbook.addWorksheet("Ventas");

		// definimos las columnas: header = titulo, key = nombre del campo, width = ancho
		sheet.columns = [
			{ header: "N° venta", key: "number", width: 12 },
			{ header: "Fecha", key: "date", width: 20 },
			{ header: "Cliente", key: "user_name", width: 22 },
			{ header: "Producto", key: "name", width: 32 },
			{ header: "Variante", key: "variant", width: 30 },
			{ header: "Cantidad", key: "quantity", width: 10 },
			{ header: "Precio unitario", key: "unit_price", width: 16 },
			{ header: "Subtotal", key: "subtotal", width: 14 },
			{ header: "Total de la venta", key: "total_price", width: 18 }
		];
		sheet.getRow(1).font = { bold: true }; // encabezados en negrita

		// agregamos una fila por cada renglon de venta
		rows.forEach((row) => {
			sheet.addRow({
				number: numeroTicket(row.sale_id),
				date: row.date,
				user_name: row.user_name,
				name: row.name,
				variant: row.variant,
				quantity: row.quantity,
				unit_price: row.unit_price,
				subtotal: row.unit_price * row.quantity,
				total_price: row.total_price
			});
		});

		// formato de plata en las columnas de precios
		["unit_price", "subtotal", "total_price"].forEach((key) => {
			sheet.getColumn(key).numFmt = '"$"#,##0.00';
		});

		// los headers le dicen al navegador que es una descarga y no que lo muestre
		res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
		res.setHeader("Content-Disposition", "attachment; filename=ventas-nexosetup.xlsx");

		await workbook.xlsx.write(res); // escribe el archivo directo en la respuesta (stream)
		res.end();
	} catch (error) {
		next(error);
	}
};
