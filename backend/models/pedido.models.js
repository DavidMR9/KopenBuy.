const mongoose = require('mongoose');

const pedidoSchema = new mongoose.Schema({
  cliente: {
    nombre: {
      type: String,
      required: [true, 'El nombre del cliente es requerido'],
      trim: true
    },
    email: {
      type: String,
      required: [true, 'El email del cliente es requerido'],
      trim: true,
      lowercase: true
    },
    telefono: {
      type: String,
      required: [true, 'El teléfono del cliente es requerido'],
      trim: true
    },
    documento: {
      type: String,
      required: [true, 'El documento del cliente es requerido'],
      trim: true
    }
  },
  
  productos: [{
    producto: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Producto',
      required: [true, 'La referencia del producto es requerida']
    },
    cantidad: {
      type: Number,
      required: [true, 'La cantidad es requerida'],
      min: [1, 'La cantidad debe ser mayor a 0']
    },
    precioUnitario: {
      type: Number,
      required: [true, 'El precio unitario es requerido'],
      min: [0, 'El precio unitario no puede ser negativo']
    }
  }],
  
  direccionEnvio: {
    direccion: {
      type: String,
      required: [true, 'La dirección es requerida'],
      trim: true
    },
    ciudad: {
      type: String,
      required: [true, 'La ciudad es requerida'],
      trim: true
    },
    departamento: {
      type: String,
      required: [true, 'El departamento es requerido'],
      trim: true
    }
  },
  
  estado: {
    type: String,
    required: [true, 'El estado del pedido es requerido'],
    enum: ['pendiente', 'confirmado', 'enviado', 'entregado', 'cancelado'],
    default: 'pendiente',
    lowercase: true,
    trim: true
  },
  
  metodoPago: {
    type: String,
    required: [true, 'El método de pago es requerido'],
    enum: ['efectivo', 'tarjeta', 'transferencia', 'nequi', 'daviplata'],
    lowercase: true,
    trim: true
  },
  
  costoEnvio: {
    type: Number,
    default: 0,
    min: [0, 'El costo de envío no puede ser negativo']
  },
  
  total: {
    type: Number,
    required: [true, 'El total es requerido'],
    min: [0, 'El total no puede ser negativo']
  },
  
  fechaPedido: {
    type: Date,
    default: Date.now
  },
  
  notas: {
    type: String,
    trim: true,
    default: ''
  }
}, {
  timestamps: true,
  collection: 'pedidos'
});

module.exports = mongoose.model('Pedido', pedidoSchema);