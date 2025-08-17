const mongoose = require('../config/connection');

const esquemaProducto = mongoose.Schema({
    nombre: {
        type: String,
        required: [true, 'El nombre del producto es requerido'],
        trim: true,
        maxlength: [100, 'El nombre no puede exceder 100 caracteres']
    },
    titulo: {
        type: String,
        required: [true, 'El título del producto es requerido'],
        trim: true,
        maxlength: [150, 'El título no puede exceder 150 caracteres']
    },
    descripcion: {
        type: String,
        required: [true, 'La descripción del producto es requerida'],
        trim: true,
        maxlength: [1000, 'La descripción no puede exceder 1000 caracteres']
    },
    precioPesos: {
        type: Number,
        required: [true, 'El precio en pesos colombianos es requerido'],
        min: [0, 'El precio no puede ser negativo']
    },
    descuento: {
        type: Number,
        default: 0,
        min: [0, 'El descuento no puede ser negativo'],
        max: [100, 'El descuento no puede ser mayor al 100%']
    },
    stock: {
        type: Number,
        required: [true, 'El stock es requerido'],
        min: [0, 'El stock no puede ser negativo'],
        default: 0
    },
    imagen: {
        type: String,
        required: [true, 'La imagen del producto es requerida'],
        trim: true,
        validate: {
            validator: function(v) {
                // Validar que sea una URL válida o una ruta de imagen
                const urlRegex = /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/;
                const pathRegex = /\.(jpg|jpeg|png|gif|bmp|webp)$/i;
                return urlRegex.test(v) || pathRegex.test(v);
            },
            message: 'Debe ser una URL válida o una ruta de imagen válida'
        }
    },
    categoria: {
        type: String,
        required: [true, 'La categoría es requerida'],
        enum: {
            values: ['laptops', 'smartphone', 'audio', 'gaming'],
            message: 'La categoría debe ser: laptops, smartphone, audio o gaming'
        },
        lowercase: true,
        trim: true
    },
    fechaCreacion: {
        type: Date,
        default: Date.now
    },
    fechaActualizacion: {
        type: Date,
        default: Date.now
    }
}, {
    versionKey: false,
    timestamps: true
});

// Virtual para calcular precio con descuento
esquemaProducto.virtual('precioConDescuento').get(function() {
    if (this.descuento > 0) {
        return this.precioPesos * (1 - this.descuento / 100);
    }
    return this.precioPesos;
});

// Virtual para calcular ahorro por descuento
esquemaProducto.virtual('ahorroDescuento').get(function() {
    if (this.descuento > 0) {
        return this.precioPesos * (this.descuento / 100);
    }
    return 0;
});

// Virtual para verificar si está en stock
esquemaProducto.virtual('enStock').get(function() {
    return this.stock > 0;
});

// Middleware para actualizar fecha de modificación
esquemaProducto.pre('save', function(next) {
    this.fechaActualizacion = Date.now();
    next();
});


const Producto = mongoose.model('Producto', esquemaProducto);

module.exports = Producto;