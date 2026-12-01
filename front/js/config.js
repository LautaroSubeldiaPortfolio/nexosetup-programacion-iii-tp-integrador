// ! js/config.js: unica constante global del front. se carga primero (ver el orden de los <script> en cada html)
// ! las pantallas la usan para armar todas las urls: fetch(`${API_URL}/api/...`)
// ! ojo: como el front y el back estan en puertos distintos, el back necesita cors() (ver back/index.js)
// ! url del backend, si lo subis a otro lado cambias solo esta linea
const API_URL = "http://localhost:3000";
