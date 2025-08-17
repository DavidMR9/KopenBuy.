const modeloUsuario = require("../models/usuario.models");

// Obtener todos los usuarios
exports.obtenerUsuarios = async function(req, res) {
  try {
    const usuarios = await modeloUsuario.find().select('-__v');
    res.status(200).json({
      success: true,
      count: usuarios.length,
      data: usuarios
    });
  } catch (error) {
    console.error('Error al obtener usuarios:', error);
    res.status(500).json({
      success: false,
      error: "Error interno del servidor al obtener usuarios"
    });
  }
};

// Obtener usuario por ID
exports.obtenerUsuarioPorId = async (req, res) => {
  try {
    const usuario = await modeloUsuario.findById(req.params.id).select('-__v');
    if (!usuario) {
      return res.status(404).json({
        success: false,
        error: "Usuario no encontrado"
      });
    }
    res.status(200).json({
      success: true,
      data: usuario
    });
  } catch (error) {
    console.error('Error al obtener usuario:', error);
    res.status(500).json({
      success: false,
      error: "Error interno del servidor"
    });
  }
};

// Crear nuevo usuario
exports.crearUsuario = async (req, res) => {
  try {
    const camposRequeridos = ['nombreCompleto', 'email', 'direccion', 'numeroTelefonico', 'ciudad', 'municipio'];
    const camposFaltantes = camposRequeridos.filter(campo => !req.body[campo]);
    
    if (camposFaltantes.length > 0) {
      return res.status(400).json({
        success: false,
        error: `Campos requeridos faltantes: ${camposFaltantes.join(', ')}`
      });
    }

    // Crear el objeto con todos los campos
    const datosUsuario = {
      nombreCompleto: req.body.nombreCompleto?.trim(),
      edad: req.body.edad,
      email: req.body.email?.toLowerCase().trim(),
      direccion: req.body.direccion?.trim(),
      numeroTelefonico: req.body.numeroTelefonico?.trim(),
      ciudad: req.body.ciudad?.trim(),
      municipio: req.body.municipio?.trim()
    };

    const nuevoUsuario = new modeloUsuario(datosUsuario);
    const usuarioGuardado = await nuevoUsuario.save();
    
    res.status(201).json({
      success: true,
      message: "Usuario creado exitosamente",
      data: usuarioGuardado
    });
  } catch (error) {
    console.error("Error al crear usuario:", error);
    
    // Manejar errores específicos de MongoDB
    if (error.code === 11000) {
      const camposDuplicados = Object.keys(error.keyPattern);
      return res.status(400).json({
        success: false,
        error: `Ya existe un usuario con ese ${camposDuplicados.join(' y ')}`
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
      error: "No se pudo crear el usuario"
    });
  }
};

// Actualizar usuario
exports.actualizarUsuario = async (req, res) => {
  try {
    const id = req.params.id;
    
    // Preparar datos para actualización (solo campos presentes)
    const datosActualizados = {};
    
    const camposPermitidos = [ 'nombreCompleto', 'edad',  'email', 'direccion', 'numeroTelefonico', 'ciudad', 'municipio'];
    
    camposPermitidos.forEach(campo => {
      if (req.body[campo] !== undefined) {
        if (typeof req.body[campo] === 'string') {
          datosActualizados[campo] = req.body[campo].trim();
          if (campo === 'email') {
            datosActualizados[campo] = datosActualizados[campo].toLowerCase();
          }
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

    const usuarioActualizado = await modeloUsuario.findByIdAndUpdate(
      id, 
      datosActualizados, 
      { 
        new: true, 
        runValidators: true,
        select: '-__v'
      }
    );
    
    if (!usuarioActualizado) {
      return res.status(404).json({
        success: false,
        error: "Usuario no encontrado"
      });
    }
    
    res.status(200).json({
      success: true,
      message: "Usuario actualizado exitosamente",
      data: usuarioActualizado
    });
  } catch (error) {
    console.error("Error al actualizar usuario:", error);
    
    if (error.code === 11000) {
      const camposDuplicados = Object.keys(error.keyPattern);
      return res.status(400).json({
        success: false,
        error: `Ya existe un usuario con ese ${camposDuplicados.join(' y ')}`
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
      error: "No se pudo actualizar el usuario"
    });
  }
};

// Eliminar usuario
exports.eliminarUsuario = async (req, res) => {
  try {
    const idUsuario = req.params.id;
    
    const usuarioEliminado = await modeloUsuario.findByIdAndDelete(idUsuario);
    
    if (!usuarioEliminado) {
      return res.status(404).json({
        success: false,
        error: "Usuario no encontrado"
      });
    }
    
    res.status(200).json({
      success: true,
      message: "Usuario eliminado correctamente",
      data: {
        id: usuarioEliminado._id,
        nombreCompleto: usuarioEliminado.nombreCompleto,
        email: usuarioEliminado.email
      }
    });
  } catch (error) {
    console.error("Error al eliminar usuario:", error);
    res.status(500).json({
      success: false,
      error: "No se pudo eliminar el usuario"
    });
  }
};

// Buscar usuarios por criterios
exports.buscarUsuarios = async (req, res) => {
  try {
    const { nombreCompleto, ciudad, municipio, email } = req.query;
    const filtros = {};
    
    if (nombreCompleto) filtros.nombreCompleto = { $regex: nombreCompleto, $options: 'i' };
    if (ciudad) filtros.ciudad = { $regex: ciudad, $options: 'i' };
    if (municipio) filtros.municipio = { $regex: municipio, $options: 'i' };
    if (email) filtros.email = { $regex: email, $options: 'i' };
    
    const usuarios = await modeloUsuario.find(filtros).select('-__v');
    
    res.status(200).json({
      success: true,
      count: usuarios.length,
      data: usuarios
    });
  } catch (error) {
    console.error('Error al buscar usuarios:', error);
    res.status(500).json({
      success: false,
      error: "Error al buscar usuarios"
    });
  }
};