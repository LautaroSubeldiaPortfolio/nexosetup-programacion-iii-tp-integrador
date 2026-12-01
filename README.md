# NexoSetup

TP Integrador · Programación III · Lautaro Subeldia

Autoservicio de periféricos y accesorios gamer. Son dos proyectos en un mismo repo:

- `back/`: API REST (JSON) + panel de administración (vistas EJS). Node.js, Express, MySQL con `mysql2` (consultas con placeholders, sin ORM).
- `front/`: el tótem para los clientes. HTML, CSS y JavaScript puro, sin frameworks.
- `database/`: script SQL con el esquema y los 22 productos de prueba.

## Cómo levantarlo

1. Base de datos (una sola vez, el script se puede volver a correr para resetear los datos):

```bash
sudo mysql -e "CREATE USER IF NOT EXISTS 'nexo'@'localhost' IDENTIFIED BY 'nexo1234'; GRANT ALL PRIVILEGES ON nexosetup.* TO 'nexo'@'localhost';"
sudo mysql < database/schema.sql
```

2. Backend:

```bash
cd back
cp .env.example .env     # ajustar usuario y contraseña de mysql si hace falta
npm install
npm run dev              # http://localhost:3000
```

3. Crear el usuario administrador (por endpoint de la API, el password se guarda hasheado con bcrypt):

```bash
curl -X POST http://localhost:3000/api/users \
  -H 'Content-Type: application/json' \
  -d '{"name":"Admin","email":"admin@nexosetup.com","password":"Admin1234!"}'
```

4. Frontend: abrir `front/` con cualquier servidor estático (Live Server en el puerto 5500, o `python3 -m http.server 5500` dentro de `front/`). La url del back está en `front/js/config.js`.

## Accesos

- Tienda: `http://localhost:5500`
- Panel admin: `http://localhost:3000/login` (el botón "Acceso rápido" completa los datos)
  - email: `admin@nexosetup.com`
  - contraseña: `Admin1234!`

## Imágenes de los productos

Las fotos van en `back/src/public/img/products/` con los nombres que figuran en `database/schema.sql` (por ejemplo `teclado-mecanico-tkl.jpg`). Si falta alguna, se muestra `placeholder.svg`. Las imágenes que se suben desde el panel se guardan en la misma carpeta.

## Estructura

```
nexosetup/
├── database/schema.sql
├── back/
│   ├── index.js                 arranca express, middlewares globales y rutas
│   └── src/
│       ├── config/              variables de entorno
│       ├── database/            pool de conexiones a mysql
│       ├── routes/              url + verbo http + middlewares
│       ├── controllers/         reciben req/res y arman la respuesta
│       ├── models/              sentencias sql con placeholders
│       ├── middlewares/         logger, login, validaciones, multer, errores
│       ├── utils/               __dirname y fecha argentina
│       ├── views/               ejs del panel (+ partials)
│       └── public/              css, js e imágenes estáticas
└── front/
    ├── index.html               bienvenida
    ├── productos.html           categorías, paginación y carrito
    ├── carrito.html             cantidades y confirmación de compra
    ├── ticket.html              ticket y descarga en pdf
    ├── css/ js/ img/
```

Recorrido de una petición: `ruta → middleware de validación → controlador → modelo → base de datos`.

## Endpoints

| Método | Ruta | Acceso | Qué hace |
| --- | --- | --- | --- |
| GET | `/api/products/categories` | público | categorías |
| GET | `/api/products/active?category=1&page=1&limit=6` | público | productos activos, paginados |
| GET | `/api/products/:id` | público (inactivos solo admin) | un producto |
| GET | `/api/products?page=1&limit=6` | admin | todos los productos |
| POST | `/api/products` | admin | alta con imagen (multipart) |
| PUT | `/api/products/:id` | admin | modificar (imagen opcional) |
| DELETE | `/api/products/:id` | admin | baja lógica |
| PATCH | `/api/products/:id/activate` | admin | reactivar |
| POST | `/api/sales` | público | registrar una venta |
| GET | `/api/sales` | admin | ventas con sus productos |
| POST | `/api/users` | primer admin libre, después admin | crear administrador |
| GET | `/export/sales` | admin | excel de ventas |

Vistas del panel: `/login`, `/dashboard`, `/dashboard/productos/nuevo`, `/dashboard/productos/:id/editar`, `/dashboard/ventas`.

## Qué no incluye

Los requerimientos extra de fecha de final (encuesta, pantalla de detalle, registros y log de inicios de sesión) no están implementados.
