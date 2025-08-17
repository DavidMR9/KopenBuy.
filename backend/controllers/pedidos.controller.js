const modelopedido = require("../models/pedido.models");

// Obtener todos los pedidos
exports.obtenerPedidos = async (req, res) => {
  try {
    const pedidos = await modelopedido.find().select('-__v').populate('productos.producto', 'nombre titulo precioPesos');
    console.log("Pedidos:", pedidos);
    
    res.status(200).json({
      success: true,
      count: pedidos.length,
      data: pedidos
    });
  } catch (error) {
    console.error('Error al obtener pedidos:', error);
    res.status(500).json({
      success: false,
      error: 'Error interno del servidor al obtener pedidos'
    });
  }
};

// Obtener pedido por ID
exports.obtenerPedidoPorId = async (req, res) => {
  try {
    const pedido = await modelopedido.findById(req.params.id).select('-__v').populate('productos.producto', 'nombre titulo precioPesos imagen');
    if (!pedido) {
      return res.status(404).json({
        success: false,
        error: "Pedido no encontrado"
      });
    }
    
    res.status(200).json({
      success: true,
      data: pedido
    });
  } catch (error) {
    console.error('Error al obtener pedido:', error);
    res.status(500).json({
      success: false,
      error: "Error interno del servidor"
    });
  }
};

// Crear nuevo pedido
exports.crearPedido = async (req, res) => {
  try {
    // Validar campos requeridos
    const camposRequeridos = ['cliente', 'productos', 'direccionEnvio', 'metodoPago'];
    const camposFaltantes = camposRequeridos.filter(campo => !req.body[campo]);
    
    if (camposFaltantes.length > 0) {
      return res.status(400).json({
        success: false,
        error: `Campos requeridos faltantes: ${camposFaltantes.join(', ')}`
      });
    }

    // Validar que productos sea un array y no esté vacío
    if (!Array.isArray(req.body.productos) || req.body.productos.length === 0) {
      return res.status(400).json({
        success: false,
        error: "Debe incluir al menos un producto en el pedido"
      });
    }

    // Validar estado del pedido
    const estadosValidos = ['pendiente', 'confirmado', 'enviado', 'entregado', 'cancelado'];
    const estado = req.body.estado?.toLowerCase() || 'pendiente';
    if (!estadosValidos.includes(estado)) {
      return res.status(400).json({
        success: false,
        error: `Estado inválido. Debe ser: ${estadosValidos.join(', ')}`
      });
    }

    // Validar método de pago
    const metodosValidos = ['efectivo', 'tarjeta', 'transferencia', 'nequi', 'daviplata'];
    if (!metodosValidos.includes(req.body.metodoPago.toLowerCase())) {
      return res.status(400).json({
        success: false,
        error: `Método de pago inválido. Debe ser: ${metodosValidos.join(', ')}`
      });
    }

    // Crear el objeto con todos los campos
    const datosPedido = {
      cliente: {
        nombre: req.body.cliente.nombre?.trim(),
        email: req.body.cliente.email?.trim(),
        telefono: req.body.cliente.telefono?.trim(),
        documento: req.body.cliente.documento?.trim()
      },
      productos: req.body.productos.map(prod => ({
        producto: prod.producto,
        cantidad: parseInt(prod.cantidad) || 1,
        precioUnitario: parseFloat(prod.precioUnitario) || 0
      })),
      direccionEnvio: {
        direccion: req.body.direccionEnvio.direccion?.trim(),
        ciudad: req.body.direccionEnvio.ciudad?.trim(),
        departamento: req.body.direccionEnvio.departamento?.trim(),
        codigoPostal: req.body.direccionEnvio.codigoPostal?.trim()
      },
      metodoPago: req.body.metodoPago?.toLowerCase().trim(),
      estado: estado,
      subtotal: parseFloat(req.body.subtotal) || 0,
      impuestos: parseFloat(req.body.impuestos) || 0,
      costoEnvio: parseFloat(req.body.costoEnvio) || 0,
      total: parseFloat(req.body.total) || 0,
      notas: req.body.notas?.trim() || ''
    };

    const nuevoPedido = new modelopedido(datosPedido);
    const pedidoGuardado = await nuevoPedido.save();
    
    // Populate para devolver información completa
    const pedidoCompleto = await modelopedido.findById(pedidoGuardado._id).populate('productos.producto', 'nombre titulo precioPesos');
    
    res.status(201).json({
      success: true,
      message: "Pedido creado exitosamente",
      data: pedidoCompleto
    });
    
  } catch (error) {
    console.error("Error al crear pedido:", error);
    
    // Manejar errores específicos de MongoDB
    if (error.code === 11000) {
      const camposDuplicados = Object.keys(error.keyPattern);
      return res.status(400).json({
        success: false,
        error: `Ya existe un pedido con ese ${camposDuplicados.join(' y ')}`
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
      error: "No se pudo crear el pedido"
    });
  }
};

// Actualizar pedido
exports.actualizarPedido = async (req, res) => {
  try {
    const id = req.params.id;
    
    // Preparar datos para actualización (solo campos presentes)
    const datosActualizados = {};
    
    const camposPermitidos = ['cliente', 'productos', 'direccionEnvio', 'metodoPago', 'estado', 'subtotal', 'impuestos', 'costoEnvio', 'total', 'notas'];
    
    camposPermitidos.forEach(campo => {
      if (req.body[campo] !== undefined) {
        if (campo === 'estado' || campo === 'metodoPago') {
          datosActualizados[campo] = req.body[campo].toLowerCase().trim();
        } else if (campo === 'subtotal' || campo === 'impuestos' || campo === 'costoEnvio' || campo === 'total') {
          datosActualizados[campo] = parseFloat(req.body[campo]);
        } else if (campo === 'notas') {
          datosActualizados[campo] = req.body[campo].trim();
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

    // Validar estado si se está actualizando
    if (datosActualizados.estado) {
      const estadosValidos = ['pendiente', 'confirmado', 'enviado', 'entregado', 'cancelado'];
      if (!estadosValidos.includes(datosActualizados.estado)) {
        return res.status(400).json({
          success: false,
          error: `Estado inválido. Debe ser: ${estadosValidos.join(', ')}`
        });
      }
    }

    // Validar método de pago si se está actualizando
    if (datosActualizados.metodoPago) {
      const metodosValidos = ['efectivo', 'tarjeta', 'transferencia', 'nequi', 'daviplata'];
      if (!metodosValidos.includes(datosActualizados.metodoPago)) {
        return res.status(400).json({
          success: false,
          error: `Método de pago inválido. Debe ser: ${metodosValidos.join(', ')}`
        });
      }
    }

    const pedidoActualizado = await modelopedido.findByIdAndUpdate(
      id, 
      datosActualizados, 
      { 
        new: true, 
        runValidators: true,
        select: '-__v'
      }
    ).populate('productos.producto', 'nombre titulo precioPesos');
    
    if (!pedidoActualizado) {
      return res.status(404).json({
        success: false,
        error: "Pedido no encontrado"
      });
    }
    
    res.status(200).json({
      success: true,
      message: "Pedido actualizado exitosamente",
      data: pedidoActualizado
    });
    
  } catch (error) {
    console.error("Error al actualizar pedido:", error);
    
    if (error.code === 11000) {
      const camposDuplicados = Object.keys(error.keyPattern);
      return res.status(400).json({
        success: false,
        error: `Ya existe un pedido con ese ${camposDuplicados.join(' y ')}`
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
      error: "No se pudo actualizar el pedido"
    });
  }
};

// Eliminar pedido
exports.eliminarPedido = async (req, res) => {
  try {
    const idPedido = req.params.id;
    
    const pedidoEliminado = await modelopedido.findByIdAndDelete(idPedido);
    
    if (!pedidoEliminado) {
      return res.status(404).json({
        success: false,
        error: "Pedido no encontrado"
      });
    }
    
    res.status(200).json({
      success: true,
      message: "Pedido eliminado correctamente",
      data: {
        id: pedidoEliminado._id,
        cliente: pedidoEliminado.cliente.nombre,
        total: pedidoEliminado.total
      }
    });
    
  } catch (error) {
    console.error("Error al eliminar pedido:", error);
    res.status(500).json({
      success: false,
      error: "No se pudo eliminar el pedido"
    });
  }
};

// Buscar pedidos por criterios
exports.buscarPedidos = async (req, res) => {
  try {
    const { cliente, estado, metodoPago, fechaDesde, fechaHasta, total } = req.query;
    const filtros = {};
    
    if (cliente) filtros['cliente.nombre'] = { $regex: cliente, $options: 'i' };
    if (estado) filtros.estado = estado.toLowerCase();
    if (metodoPago) filtros.metodoPago = metodoPago.toLowerCase();
    if (total) {
      const totalMax = parseFloat(total);
      filtros.total = { $lte: totalMax }; // Pedidos con total menor o igual
    }
    
    // Filtros por fecha
    if (fechaDesde || fechaHasta) {
      filtros.fechaPedido = {};
      if (fechaDesde) filtros.fechaPedido.$gte = new Date(fechaDesde);
      if (fechaHasta) filtros.fechaPedido.$lte = new Date(fechaHasta);
    }
    
    const pedidos = await modelopedido.find(filtros).select('-__v').populate('productos.producto', 'nombre titulo precioPesos');
    
    res.status(200).json({
      success: true,
      count: pedidos.length,
      data: pedidos
    });
  } catch (error) {
    console.error('Error al buscar pedidos:', error);
    res.status(500).json({
      success: false,
      error: "Error al buscar pedidos"
    });
  }
};

// Obtener pedidos por estado
exports.obtenerPedidosPorEstado = async (req, res) => {
  try {
    const { estado } = req.params;
    const estadosValidos = ['pendiente', 'confirmado', 'enviado', 'entregado', 'cancelado'];
    
    if (!estadosValidos.includes(estado.toLowerCase())) {
      return res.status(400).json({
        success: false,
        error: `Estado inválido. Debe ser: ${estadosValidos.join(', ')}`
      });
    }
    
    const pedidos = await modelopedido.find({ estado: estado.toLowerCase() }).select('-__v').populate('productos.producto', 'nombre titulo precioPesos');
    
    res.status(200).json({
      success: true,
      estado: estado.toLowerCase(),
      count: pedidos.length,
      data: pedidos
    });
  } catch (error) {
    console.error('Error al obtener pedidos por estado:', error);
    res.status(500).json({
      success: false,
      error: "Error al obtener pedidos por estado"
    });
  }
};

// Obtener pedidos por cliente
exports.obtenerPedidosPorCliente = async (req, res) => {
  try {
    const { email, documento } = req.query;
    const filtros = {};
    
    if (email) filtros['cliente.email'] = email.toLowerCase();
    if (documento) filtros['cliente.documento'] = documento;
    
    if (!email && !documento) {
      return res.status(400).json({
        success: false,
        error: "Debe proporcionar email o documento del cliente"
      });
    }
    
    const pedidos = await modelopedido.find(filtros).select('-__v').populate('productos.producto', 'nombre titulo precioPesos');
    
    res.status(200).json({
      success: true,
      count: pedidos.length,
      data: pedidos
    });
  } catch (error) {
    console.error('Error al obtener pedidos por cliente:', error);
    res.status(500).json({
      success: false,
      error: "Error al obtener pedidos por cliente"
    });
  }
};

// Actualizar estado del pedido
exports.actualizarEstadoPedido = async (req, res) => {
  try {
    const { id } = req.params;
    const { estado } = req.body;
    
    if (!estado) {
      return res.status(400).json({
        success: false,
        error: "Estado es requerido"
      });
    }
    
    const estadosValidos = ['pendiente', 'confirmado', 'enviado', 'entregado', 'cancelado'];
    if (!estadosValidos.includes(estado.toLowerCase())) {
      return res.status(400).json({
        success: false,
        error: `Estado inválido. Debe ser: ${estadosValidos.join(', ')}`
      });
    }
    
    const pedidoActualizado = await modelopedido.findByIdAndUpdate(
      id,
      { estado: estado.toLowerCase() },
      { new: true, select: '-__v' }
    ).populate('productos.producto', 'nombre titulo precioPesos');
    
    if (!pedidoActualizado) {
      return res.status(404).json({
        success: false,
        error: "Pedido no encontrado"
      });
    }
    
    res.status(200).json({
      success: true,
      message: `Estado del pedido actualizado a: ${estado}`,
      data: pedidoActualizado
    });
    
  } catch (error) {
    console.error("Error al actualizar estado del pedido:", error);
    res.status(500).json({
      success: false,
      error: "No se pudo actualizar el estado del pedido"
    });
  }
};