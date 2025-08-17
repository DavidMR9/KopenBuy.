const mongoose = require('../config/connection');

const esquemaUsuario = mongoose.Schema({
    nombreCompleto: {
        type: String,
        required: true,
        trim: true
    },
     documento: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    edad: {
        type: Number,
        min: 0,
        max: 120
    },
   
    email: {
        type: String,
        required: true,
    },
    direccion: {
        type: String,
        required: true,
        trim: true
    },
    numeroTelefonico: {
        type: String,
        required: true,
    },
    ciudad: {
        type: String,
        required: true,
        trim: true
    },
    municipio: {
        type: String,
        required: true,
        trim: true
    },
    fechaCreacion: {
        type: Date,
        default: Date.now
    },
    
}, {
    versionKey: false,
    timestamps: true // Esto maneja automáticamente createdAt y updatedAt
});



const Usuario = mongoose.model('Usuario', esquemaUsuario);

module.exports = Usuario;