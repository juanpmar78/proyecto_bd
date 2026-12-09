require("dotenv").config();
const express = require("express");
const cors = require("cors");
const conexion = require("./db"); // Importamos la conexión creada en db.js
const Resena = require("./mongo"); //Modelo MongoDB creado en mongo.js
const { SubirImagenCloudinary } = require("./cloudinary");

const app = express();

// Middlewares globales
app.use(cors()); // Permitir peticiones desde el frontend
app.use(express.json({limit: "10mb"})); 
  // Habilitar la lectura de datos en formato JSON en el cuerpo (req.body)

// Ruta de prueba
app.get("/", (req, res) => {
  res.send("Servidor funcionando correctamente");
});


// CORREGIDO: "resultado" -> "resultados" (coincide con el parámetro del callback)
conexion.query("SHOW COLUMNS FROM productos LIKE 'imagen_url'",
  (err, resultados) =>{
    if (!err && Array.isArray(resultados) && resultados.length === 0){
      conexion.query(
        "ALTER TABLE productos ADD COLUMN imagen_url VARCHAR(500) DEFAULT NULL",
        (errAlter)=>{
          if (!errAlter){
            console.log("columna 'imagen_url' verificada/agregada en la tabla 'productos'");
          }
        }
      );
    }
  }

);

// 1. Obtener todos los productos (READ)
app.get("/productos", (req, res) => {
  const sql = "SELECT * FROM productos";

  conexion.query(sql, (error, resultados) => {
    if (error) {
      console.error("Error al consultar:", error);
      return res.status(500).json({ mensaje: "Error al consultar los productos" });
    }
    // Retornamos el array de productos como JSON al cliente
    res.json(resultados);
  });
});

// 2. Crear un nuevo producto (CREATE)
app.post("/productos", async(req, res) => {
  try{
  const { nombre, precio, stock, imagenBase64, imagen_url } = req.body;
  let urlImagenFinal = imagen_url || null;

  // si el usuario escogio imagen la subimos a cloudinary
  if (imagenBase64){
    urlImagenFinal = await SubirImagenCloudinary(imagenBase64);
  }

  // Consulta parametrizada con '?' para prevenir inyección SQL
  const sql = "INSERT INTO productos (nombre, precio, stock, imagen_url) VALUES (?, ?, ?,?)";
  const valores = [nombre, precio, stock, urlImagenFinal];

  conexion.query(sql, valores, (error, resultado) => {
    if (error) {
      console.error("Error al insertar:", error);
      return res.status(500).json({ mensaje: "Error al crear el producto" });
    }

    res.status(201).json({
      mensaje: "Producto creado correctamente",
      id: resultado.insertId,
    });
  });

} catch (error) {
  console.error("error al subir imagen o crear producto", error.message);
  res.status(500).json({
    mensaje: error.message || "Error al subir la imagen a cloudinary",
  });
}
});

// 3. Actualizar un producto existente (UPDATE)
app.put("/productos/:id", async(req, res) => {
  try {
    const id = req.params.id;
    const { nombre, precio, stock, imagenBase64, imagen_url } = req.body;
    let urlImagenFinal= imagen_url || null;

    //si el usuario escogio una nueva imagen al editar, la subimos a cloudinary y remplazamos el enlace

    if (imagenBase64){
      // CORREGIDO: nombre de la función con S mayúscula
      urlImagenFinal = await SubirImagenCloudinary(imagenBase64)
    }


  const sql = "UPDATE productos SET nombre = ?, precio = ?, stock = ?, imagen_url = COALESCE(?, imagen_url) WHERE id = ?";
  const valores = [nombre, precio, stock, urlImagenFinal, id];

  conexion.query(sql, valores, (error, resultado) => {
    if (error) {
      console.error("Error al actualizar:", error);
      return res.status(500).json({ mensaje: "Error al actualizar el producto" });
    }
    res.json({ mensaje: "Producto actualizado correctamente",
      imagen_url: urlImagenFinal,
     });
  });
}catch (error){
  console.error("Error al actualizar producto o imagen", error.message);
  res.status(500).json({
    mensaje: error.message || "error al actualizar en cloudinary"
  });
}
});

// 4. Eliminar un producto (DELETE)
app.delete("/productos/:id", (req, res) => {
  const id = req.params.id;
  const sql = "DELETE FROM productos WHERE id = ?";

  conexion.query(sql, [id], (error, resultado) => {
    if (error) {
      console.error("Error al eliminar:", error);
      return res.status(500).json({ mensaje: "Error al eliminar el producto" });
    }
    res.json({ mensaje: "Producto eliminado correctamente" });
  });
});

// ==========================================
// RUTAS DE CONTACTO
// ==========================================

// 5. Registrar un nuevo mensaje de contacto (POST)
app.post("/contactos", (req, res) => {
  const { nombre, correo, asunto, mensaje } = req.body;

  // Validación básica de campos requeridos
  if (!nombre || !correo || !asunto || !mensaje) {
    return res.status(400).json({ mensaje: "Todos los campos son obligatorios" });
  }

  // CAMBIO: la tabla se llama "contacto" (antes: mensajes_contacto)
  const sql = "INSERT INTO contactos (nombre, correo, asunto, mensaje) VALUES (?, ?, ?, ?)";
  const valores = [nombre, correo, asunto, mensaje];

  conexion.query(sql, valores, (error, resultado) => {
    if (error) {
      console.error("Error al guardar mensaje de contacto:", error);
      return res.status(500).json({ mensaje: "Error al registrar el mensaje de contacto" });
    }

    res.status(201).json({
      mensaje: "Mensaje de contacto enviado con éxito",
      id: resultado.insertId,
    });
  });
});

// 6. Consultar todos los mensajes de contacto (GET)
app.get("/contactos", (req, res) => {
  // CAMBIO: tabla "contacto" y columna "fecha" (antes: mensajes_contacto / fecha_registro)
  const sql = "SELECT * FROM contactos ORDER BY fecha DESC";

  conexion.query(sql, (error, resultados) => {
    if (error) {
      console.error("Error al consultar mensajes de contacto:", error);
      return res.status(500).json({ mensaje: "Error al consultar los mensajes de contacto" });
    }
    res.json(resultados);
  });
});

// 7. Eliminar un mensaje de contacto (DELETE)
app.delete("/contactos/:id", (req, res) => {
  const id = req.params.id;
  // CAMBIO: tabla "contacto" (antes: mensajes_contacto)
  const sql = "DELETE FROM contactos WHERE id = ?";

  conexion.query(sql, [id], (error, resultado) => {
    if (error) {
      console.error("Error al eliminar mensaje de contacto:", error);
      return res.status(500).json({ mensaje: "Error al eliminar el mensaje de contacto" });
    }
    res.json({ mensaje: "Mensaje eliminado correctamente" });
  });
});
//==============================================================
//RUTAS DE RESEÑAS DE PRODUCTOS HECHO EN MONGODB NOSQL
//==============================================================

//8. Obtener todas las reseñas(read)
app.get("/resenas", async (req,res)=>{
  try{
    const resenas = await Resena.find().sort({fecha: -1});
    res.json(resenas);
  }catch (error){
    console.error("error al consultar reseñas",error);
    res.status(500).json({mensaje:"error al consultar reseñas"});
  }
});

//9. crear reseña (CREATE)
app.post("/resenas",async (req,res)=> {
  try{
    const{producto,cliente,calificacion,comentario,etiquetas,detalles} = req.body;

    if (!producto || !cliente || !calificacion || !comentario){
      return res
        .status(400)
        .json({mensaje: "producto,cliente,calificacion y comentario son obligatorios"})
    }
    const nuevaResena = new Resena({
      producto,
      cliente,
      calificacion: Number(calificacion),
      comentario,
      etiquetas: Array.isArray(etiquetas) ? etiquetas : [],
      detalles: {
        pros: detalles?.pros || "",
        contras: detalles?.contras || "",
      },
    });
    const resenaGuardada = await nuevaResena.save();

    res.status(201).json({
      mensaje:"Reseña guardada correctamente",
      id: resenaGuardada._id,
      documento: resenaGuardada,
    });
  }catch (error){
    console.error("Error al crear reseña",error);
    res.status(500).json({mensaje:"error al guardar reseña"});
  }
});

//10. ACTUALIZAR UNA RESEÑA EXISTENTE POR SU ID (UPDATE)
app.put("/resenas/:id", async (req,res)=>{
  try{
    const id = req.params.id;
    const {producto,cliente,calificacion,comentario,etiquetas,detalles} = req.body;

    const resenaActualizada = await Resena.findByIdAndUpdate(
      id,
      {
        producto,
        cliente,
        calificacion: Number(calificacion),
        comentario,
        etiquetas: Array.isArray(etiquetas) ? etiquetas: [],
        detalles: {
          pros: detalles?.pros || "",
          contras: detalles?.contras || "",
        },
      },
      {new: true, runValidators: true}
    );
    if(!resenaActualizada){
      return res.status(404).json({mensaje: "Reseña no encontrada"});
    }
    res.json({
      mensaje: "Reseña actualizada correctamente",
      documento: resenaActualizada,
    });
  }catch (error) {
    console.error("Error al actualizar reseña:",error);
    res.status(500).json({mensaje: "error al actualizar reseña"});
  }
});

//11.Eliminar reseña por su id (DELETE)
app.delete("/resenas/:id", async(req,res) => {
  try{
    const id= req.params.id;
    const resenaEliminada = await Resena.findByIdAndDelete(id);
    
    if (!resenaEliminada){
      return res.status(404).json({mensaje:"reseña no encontrada"});
    }
    res.json({mensaje:"reseña eliminada correctamente"});
  }catch(error){
    console.error("Error al eliminar reseña",error);
    res.status(500).json({mensaje:"error al eliminar reseña"});
  }
});

// Iniciar servidor en el puerto 3000
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
});