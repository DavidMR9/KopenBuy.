require('dotenv').config();
const exp = require("express");
const enrutador = require("./router");
const path = require("path");
const methodOverride = require('method-override');
const productoController = require('../backend/controllers/producto.controller');

const app = exp();

// Configuración de vistas
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "./views/"));

// Middlewares
app.use(exp.urlencoded({ extended: true }));
app.use(exp.json());
app.use(methodOverride('_method'));

// Servir archivos estáticos
app.use(exp.static(path.join(__dirname, 'public')));

// Rutas
app.use("/KopenBuy", enrutador);

// OPCIÓN 1: Ruta principal que obtiene productos y renderiza landing
app.get("/", async (req, res) => {
    try {
        const products = await productoController.obtenerProductosDesdeBD();
        res.render("pages/landing", { products });
    } catch (error) {
        console.error('Error al obtener productos:', error);
        // Renderizar landing sin productos si hay error
        res.render("pages/landing", { products: [] });
    }
});

// OPCIÓN 2: Si quieres usar la función listarProductos, crea una nueva función
// Descomenta esto y comenta la OPCIÓN 1 si prefieres este enfoque
/*
// Crear nueva función en el controlador para landing
exports.renderLanding = async (req, res) => {
    try {
        const products = await exports.obtenerProductosDesdeBD();
        res.render("pages/landing", { products });
    } catch (error) {
        console.error('Error:', error);
        res.render("pages/landing", { products: [] });
    }
};

// Y usar esta ruta:
// app.get("/", productoController.renderLanding);
*/

// Manejo de errores 404
app.use((req, res) => {
    res.status(404).send('Página no encontrada');
});

// Manejo de errores del servidor
app.use((error, req, res, next) => {
    console.error('Error del servidor:', error);
    res.status(500).send('Error interno del servidor');
});

app.listen(8080, function() {
    console.log("Servidor conectado en el puerto 8080");
    console.log("Visita: http://localhost:8080");
});