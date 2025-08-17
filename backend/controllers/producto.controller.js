const modeloproducto = require("../../backend/models/productos.models");

// Obtener todos los productos
exports.obtenerProductos = async (req, res) => {
  try {
    const productos = await modeloproducto.find().select('-__v');
    console.log("Productos:", productos);
    
    res.status(200).json({
      success: true,
      count: productos.length,
      data: productos
    });
  } catch (error) {
    console.error('Error al obtener productos:', error);
    res.status(500).json({
      success: false,
      error: 'Error interno del servidor al obtener productos'
    });
  }
};

// Obtener productos desde base de datos (para uso interno)
exports.obtenerProductosDesdeBD = async () => {
  try {
    const products = await modeloproducto.find().lean(); // usamos "products" para que coincida con la vista
    return products;
  } catch (error) {
    console.error("Error en la base de datos:", error);
    throw new Error('Error al obtener productos de la base de datos');
  }
};

// Listar productos para renderizar en vista
exports.listarProductos = async (req, res) => {
  try {
    const products = await exports.obtenerProductosDesdeBD(); 
    res.render('landing', { products }); // enviamos "products" para el EJS
  } catch (error) {
    console.error(error);
    res.status(500).send('Error al obtener productos');
  }
};

// Obtener producto por ID
exports.obtenerProductoPorId = async (req, res) => {
  try {
    const producto = await modeloproducto.findById(req.params.id).select('-__v');
    if (!producto) {
      return res.status(404).json({
        success: false,
        error: "Producto no encontrado"
      });
    }
    
    res.status(200).json({
      success: true,
      data: producto
    });
  } catch (error) {
    console.error('Error al obtener producto:', error);
    res.status(500).json({
      success: false,
      error: "Error interno del servidor"
    });
  }
};

// Crear nuevo producto
exports.crearProducto = async (req, res) => {
  try {
    // Validar campos requeridos
    const camposRequeridos = ['nombre', 'titulo', 'descripcion', 'precioPesos', 'stock', 'imagen', 'categoria'];
    const camposFaltantes = camposRequeridos.filter(campo => !req.body[campo]);
    
    if (camposFaltantes.length > 0) {
      return res.status(400).json({
        success: false,
        error: `Campos requeridos faltantes: ${camposFaltantes.join(', ')}`
      });
    }

    // Validar categoría
    const categoriasValidas = ['laptops', 'smartphone', 'audio', 'gaming'];
    if (!categoriasValidas.includes(req.body.categoria.toLowerCase())) {
      return res.status(400).json({
        success: false,
        error: `Categoría inválida. Debe ser: ${categoriasValidas.join(', ')}`
      });
    }

    // Crear el objeto con todos los campos
    const datosProducto = {
      nombre: req.body.nombre?.trim(),
      titulo: req.body.titulo?.trim(),
      descripcion: req.body.descripcion?.trim(),
      precioPesos: parseFloat(req.body.precioPesos),
      descuento: req.body.descuento ? parseFloat(req.body.descuento) : 0,
      stock: parseInt(req.body.stock),
      imagen: req.body.imagen?.trim(),
      categoria: req.body.categoria?.toLowerCase().trim()
    };

    const nuevoProducto = new modeloproducto(datosProducto);
    const productoGuardado = await nuevoProducto.save();
    
    res.status(201).json({
      success: true,
      message: "Producto creado exitosamente",
      data: productoGuardado
    });
    
  } catch (error) {
    console.error("Error al crear producto:", error);
    
    // Manejar errores específicos de MongoDB
    if (error.code === 11000) {
      const camposDuplicados = Object.keys(error.keyPattern);
      return res.status(400).json({
        success: false,
        error: `Ya existe un producto con ese ${camposDuplicados.join(' y ')}`
      });
    }
    
    if (error.name === 'ValidationError') {
      const errores = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        error: "Errores de validación",
        details: errores
      });
    }
    
    res.status(500).json({
      success: false,
      error: "No se pudo crear el producto"
    });
  }
};

// Actualizar producto
exports.actualizarProducto = async (req, res) => {
  try {
    const id = req.params.id;
    
    // Preparar datos para actualización (solo campos presentes)
    const datosActualizados = {};
    
    const camposPermitidos = ['nombre', 'titulo', 'descripcion', 'precioPesos', 'descuento', 'stock', 'imagen', 'categoria'];
    
    camposPermitidos.forEach(campo => {
      if (req.body[campo] !== undefined) {
        if (typeof req.body[campo] === 'string') {
          datosActualizados[campo] = req.body[campo].trim();
          if (campo === 'categoria') {
            datosActualizados[campo] = datosActualizados[campo].toLowerCase();
          }
        } else if (campo === 'precioPesos' || campo === 'descuento') {
          datosActualizados[campo] = parseFloat(req.body[campo]);
        } else if (campo === 'stock') {
          datosActualizados[campo] = parseInt(req.body[campo]);
        } else {
          datosActualizados[campo] = req.body[campo];
        }
      }
    });

    if (Object.keys(datosActualizados).length === 0) {
      return res.status(400).json({
        success: false,
        error: "No se proporcionaron datos para actualizar"
      });
    }

    // Validar categoría si se está actualizando
    if (datosActualizados.categoria) {
      const categoriasValidas = ['laptops', 'smartphone', 'audio', 'gaming'];
      if (!categoriasValidas.includes(datosActualizados.categoria)) {
        return res.status(400).json({
          success: false,
          error: `Categoría inválida. Debe ser: ${categoriasValidas.join(', ')}`
        });
      }
    }

    const productoActualizado = await modeloproducto.findByIdAndUpdate(
      id, 
      datosActualizados, 
      { 
        new: true, 
        runValidators: true,
        select: '-__v'
      }
    );
    
    if (!productoActualizado) {
      return res.status(404).json({
        success: false,
        error: "Producto no encontrado"
      });
    }
    
    res.status(200).json({
      success: true,
      message: "Producto actualizado exitosamente",
      data: productoActualizado
    });
    
  } catch (error) {
    console.error("Error al actualizar producto:", error);
    
    if (error.code === 11000) {
      const camposDuplicados = Object.keys(error.keyPattern);
      return res.status(400).json({
        success: false,
        error: `Ya existe un producto con ese ${camposDuplicados.join(' y ')}`
      });
    }
    
    if (error.name === 'ValidationError') {
      const errores = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        error: "Errores de validación",
        details: errores
      });
    }
    
    res.status(500).json({
      success: false,
      error: "No se pudo actualizar el producto"
    });
  }
};

// Eliminar producto
exports.eliminarProducto = async (req, res) => {
  try {
    const idProducto = req.params.id;
    
    const productoEliminado = await modeloproducto.findByIdAndDelete(idProducto);
    
    if (!productoEliminado) {
      return res.status(404).json({
        success: false,
        error: "Producto no encontrado"
      });
    }
    
    res.status(200).json({
      success: true,
      message: "Producto eliminado correctamente",
      data: {
        id: productoEliminado._id,
        nombre: productoEliminado.nombre,
        titulo: productoEliminado.titulo
      }
    });
    
  } catch (error) {
    console.error("Error al eliminar producto:", error);
    res.status(500).json({
      success: false,
      error: "No se pudo eliminar el producto"
    });
  }
};

// Buscar productos por criterios
exports.buscarProductos = async (req, res) => {
  try {
    const { nombre, categoria, precioPesos, stock } = req.query;
    const filtros = {};
    
    if (nombre) filtros.nombre = { $regex: nombre, $options: 'i' };
    if (categoria) filtros.categoria = categoria.toLowerCase();
    if (precioPesos) {
      const precio = parseFloat(precioPesos);
      filtros.precioPesos = { $lte: precio }; // Productos con precio menor o igual
    }
    if (stock) {
      const stockMin = parseInt(stock);
      filtros.stock = { $gte: stockMin }; // Productos con stock mayor o igual
    }
    
    const productos = await modeloproducto.find(filtros).select('-__v');
    
    res.status(200).json({
      success: true,
      count: productos.length,
      data: productos
    });
  } catch (error) {
    console.error('Error al buscar productos:', error);
    res.status(500).json({
      success: false,
      error: "Error al buscar productos"
    });
  }
};