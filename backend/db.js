require("dotenv").config();
const mysql = require("mysql2");

// Configuración de la conexión de la BD
const host = process.env.DB_HOST || "localhost";
const port = Number(process.env.DB_PORT) || 3306;
const user = process.env.DB_USER || "root";
const password = process.env.DB_PASSWORD || "";
const database = process.env.DB_NAME || "tienda";

const configuracion = {
  host,
  port,
  user,
  password,
  database,
  waitForConnections: true,
  connectionLimit: 5,
  connectTimeout: 15000,
};

// Si el host es remoto (TiDB Cloud), habilitar SSL automáticamente
if (host !== "localhost" && host !== "127.0.0.1") {
  configuracion.ssl = {
    minVersion: "TLSv1.2",
    rejectUnauthorized: true,
  };
}

console.log("Intentando conectar con:", {
  host,
  port,
  user,
  database,
  passwordLength: password.length,
  ssl: !!configuracion.ssl,
});

// Pool de conexiones: se reconecta solo si TiDB/MySQL cierra la conexión
const conexion = mysql.createPool(configuracion);

// Prueba al arrancar: siempre imprime un mensaje
conexion.getConnection((error, con) => {
  if (error) {
    console.error(
      "Error al conectar con la Base de datos:",
      error.code,
      "-",
      error.message
    );
    return;
  }
  console.log(`Conexión exitosa con la base de datos (${host}:${port})`);
  con.release();
});

module.exports = conexion;