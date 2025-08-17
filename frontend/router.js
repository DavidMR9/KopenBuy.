const express = require("express");
const router = express.Router(); 
const path = require("path");
const mongoose = require('mongoose'); 
const {Validarkey} = require('../backend/APIKEY');




router.use('/assets', express.static(path.join(__dirname, 'assets')));

const controladorPedido = require("../backend/controllers/pedidos.controller");
const controladorUsuario = require("../backend/controllers/usuario.controller");
const controladorProducto = require("../backend/controllers/producto.controller");
const validateApiKey = require("../backend/APIKEY");




const validarObjectId = (req, res, next) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({
      success: false,
      error: "ID inválido"
    });
  }
  next();
};




router.get("/usuarios", controladorUsuario.obtenerUsuarios);
router.post("/usuarios",validateApiKey, controladorUsuario.crearUsuario);



router.put("/usuarios/:id", validarObjectId, controladorUsuario.actualizarUsuario);
router.delete("/usuarios/:id", validarObjectId, controladorUsuario.eliminarUsuario);


router.get("/usuarios/buscar", controladorUsuario.buscarUsuarios);
router.get("/usuarios/:id", validarObjectId, controladorUsuario.obtenerUsuarioPorId);
router.patch("/usuarios/:id", validarObjectId, controladorUsuario.actualizarUsuario);


router.get("/usuarios/ciudad/:ciudad", async (req, res) => {
  try {
    const { ciudad } = req.params;

    req.query.ciudad = ciudad;
    await controladorUsuario.buscarUsuarios(req, res);
  } catch (error) {
    console.error('Error al buscar usuarios por ciudad:', error);
    res.status(500).json({
      success: false,
      error: "Error al buscar usuarios por ciudad"
    });
  }
});

router.get("/usuarios/municipio/:municipio", async (req, res) => {
  try {
    const { municipio } = req.params;

    req.query.municipio = municipio;
    await controladorUsuario.buscarUsuarios(req, res);
  } catch (error) {
    console.error('Error al buscar usuarios por municipio:', error);
    res.status(500).json({
      success: false,
      error: "Error al buscar usuarios por municipio"
    });
  }
});

// ===== RUTAS DE PRODUCTOS =====

// Rutas básicas de productos
router.get("/productos", controladorProducto.obtenerProductos);
router.post("/productos", controladorProducto.crearProducto);
router.put("/productos/:id", validarObjectId, controladorProducto.actualizarProducto);
router.delete("/productos/:id", validarObjectId, controladorProducto.eliminarProducto);

// Ruta para obtener producto por ID
router.get("/productos/:id", validarObjectId, (req, res) => {
  // Asegúrate de que controladorProducto.obtenerProductoPorId exista
  if (controladorProducto.obtenerProductoPorId) {
    controladorProducto.obtenerProductoPorId(req, res);
  } else {
    res.status(501).json({
      success: false,
      error: "Función 'obtenerProductoPorId' no implementada en el controlador de productos"
    });
  }
});

router.patch("/productos/:id", validarObjectId, controladorProducto.actualizarProducto);


// ===== RUTAS DE ESTADÍSTICAS GENERALES =====

// Estadísticas de usuarios
router.get("/usuarios/estadisticas", async (req, res) => {
  try {
    const modeloUsuario = require("../backend/models/usuario.models"); // Importación local para esta ruta
    
    const totalUsuarios = await modeloUsuario.countDocuments();
    const usuariosPorCiudad = await modeloUsuario.aggregate([
      { $group: { _id: "$ciudad", count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);
    
    const edadPromedio = await modeloUsuario.aggregate([
      { $match: { edad: { $exists: true, $ne: null } } }, // Asegura que 'edad' exista
      { $group: { _id: null, promedioEdad: { $avg: "$edad" } } }
    ]);
    
    res.status(200).json({
      success: true,
      data: {
        totalUsuarios,
        usuariosPorCiudad,
        edadPromedio: edadPromedio[0]?.promedioEdad || 0 // Manejo de caso si no hay edades
      }
    });
  } catch (error) {
    console.error('Error al obtener estadísticas de usuarios:', error);
    res.status(500).json({
      success: false,
      error: "Error al obtener estadísticas de usuarios"
    });
  }
});

// Dashboard general con estadísticas de todos los módulos
router.get("/dashboard", async (req, res) => {
  try {
    const modeloUsuario = require("../backend/models/usuario.models"); // Importación local
    
    const estadisticas = {
      totalUsuarios: await modeloUsuario.countDocuments()
    };
    
    try {
      const modeloProducto = require("../backend/models/producto.models"); // Importación local
      estadisticas.totalProductos = await modeloProducto.countDocuments();
    } catch (e) {
      estadisticas.totalProductos = "No disponible (modeloProducto no encontrado)";
    }
    
    // Asumiendo que 'cliente.models' es otro modelo de usuario o similar
    try {
      const modeloCliente = require("../backend/models/cliente.models"); // Importación local
      estadisticas.totalClientes = await modeloCliente.countDocuments();
    } catch (e) {
      estadisticas.totalClientes = "No disponible (modeloCliente no encontrado)";
    }
    
    res.status(200).json({
      success: true,
      message: "Estadísticas del dashboard",
      data: estadisticas
    });
  } catch (error) {
    console.error('Error al obtener estadísticas del dashboard:', error);
    res.status(500).json({
      success: false,
      error: "Error al obtener estadísticas del dashboard"
    });
  }
});

// ===== RUTAS DE VISTAS (LANDING PAGES) =====
// Asegúrate de que tu aplicación Express principal esté configurada para usar un motor de vistas (ej. EJS, Pug)
// y que las rutas a los archivos de vista sean correctas.
router.get('/landing', (req, res) => {
    res.render('pages/landing');
});
router.get('/laptops', (req, res) => {
    res.render('pages/laptops');
});
router.get('/smartphones', (req, res) => {
    res.render('pages/smartphones');
});
router.get('/audio', (req, res) => {
    res.render('pages/audio');
});
router.get('/gaming', (req, res) => {
    res.render('pages/gaming');
});

router.get("/pedidos", controladorPedido.obtenerPedidos);
router.post("/pedidos", controladorPedido.crearPedido);
router.put("/pedidos/:id", validarObjectId, controladorPedido.actualizarPedido);
router.delete("/pedidos/:id", validarObjectId, controladorPedido.eliminarPedido);

router.get("/pedidos/:id", validarObjectId, controladorPedido.obtenerPedidoPorId);

router.patch("/pedidos/:id", validarObjectId, controladorPedido.actualizarPedido);


router.get("/pedidos/buscar", controladorPedido.buscarPedidos);

router.get("/pedidos/estado/:estado", controladorPedido.obtenerPedidosPorEstado);

router.get("/pedidos/cliente", controladorPedido.obtenerPedidosPorCliente);

router.patch("/pedidos/:id/estado", validarObjectId, controladorPedido.actualizarEstadoPedido);

module.exports = router;
