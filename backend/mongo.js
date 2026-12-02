require ("dotenv").config();
const mongoose = require("mongoose")

//1. configuracion de la conexion mongodb(local en compas)

//en desarrollo local (mongo compass) se sua 127.0.0.1:27017
//en produccion (mongo atlas/ render)toma la variable mongo_URI de .env
const MONGO_URI = process.env.MONGO_URI ||
    "mongodb://127.0.0.1:27017/tienda_nosql";
mongoose
    .connect(MONGO_URI)
    .then (() => {
        const modo = process.env.MONGO_URI ? "MongoDB Atlas" : "MongoDB Local";
        console.log(`conexion exitos a la bd de NoSQL: ${modo}`);
    })
    .catch((error) =>{
        console.error("Error al conectar con MongoDB", error.message);
    });

//2.definir el esquema y modelo NoSQL (coleccion: "resenas")
const resenaSchema = new mongoose.Schema({
    producto: {
        type: String,
        required: true,
        trim: true,
    },
    cliente: {
        type: String,
        required: true,
        trim: true,
    },
    calificacion: {
        type: Number,
        required: true,
        min: 1,
        max: 5,
    },
    comentario:{
        type: String,
        required: true,
        trim: true,
    },
    etiquetas: {
        type: [String],
        default: [],
    },
    detalles:{
        pros: {type: String,default: "",trim: true},
        contras: {type: String,default: "",trim: true},

    },
    fecha: {
        type: Date,
        default: Date.now,
    },
});

//crear el modelo "RESENA" que apuntara a la coleccion "resenas"
const Resena = mongoose.model("Resena", resenaSchema, "resena");
module.exports = Resena;
