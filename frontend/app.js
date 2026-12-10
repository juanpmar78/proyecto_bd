// En local usa tu servidor (puerto 3000); publicado usa Render
const API_URL =
  location.hostname === "127.0.0.1" || location.hostname === "localhost"
    ? "http://localhost:3000"
    : "https://proyecto-bd-9c79.onrender.com";

// Elementos del DOM
const listaProductos = document.getElementById("listaProductos");
const formulario = document.getElementById("formularioProducto");
const productoId = document.getElementById("productoId");
const imagenUrlActualInput = document.getElementById("imagenUrlActual");
const nombreInput = document.getElementById("nombre");
const precioInput = document.getElementById("precio");
const stockInput = document.getElementById("stock");
const imagenArchivoInput = document.getElementById("imagenArchivo");
const contenedorVistaPrevia = document.getElementById("contenedorVistaPrevia");
const vistaPrevia = document.getElementById("vistaPrevia");
const textoVistaPrevia = document.getElementById("textoVistaPrevia");
const btnGuardar = document.getElementById("btnGuardar");
const btnCancelar = document.getElementById("btnCancelar");
const tituloFormulario = document.getElementById("tituloFormulario");
const formContacto = document.getElementById("formularioContacto");
const heroProductos = document.getElementById("heroProductos");
const heroUnidades = document.getElementById("heroUnidades");
const heroValor = document.getElementById("heroValor");

// Guardar productos en memoria
let productosMemoria = [];

const IMAGEN_POR_DEFECTO =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(`
    

<svg xmlns="http://www.w3.org/2000/svg"
     width="400" height="220"
     viewBox="0 0 400 220">

  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="100%" stop-color="#1e3a8a"/>
    </linearGradient>
  </defs>

  <rect width="400" height="220" fill="url(#bg)"/>

  <rect x="155" y="45" width="90" height="65"
        rx="8" fill="none" stroke="#60a5fa" stroke-width="2"/>

  <line x1="180" y1="125" x2="220" y2="125"
        stroke="#60a5fa" stroke-width="4"
        stroke-linecap="round"/>

  <line x1="200" y1="110" x2="200" y2="125"
        stroke="#60a5fa" stroke-width="4"/>

  <text x="200" y="175"
        font-family="Arial, sans-serif"
        font-size="15"
        fill="#93c5fd"
        text-anchor="middle">
    MiTienda Tech - sin imagen
  </text>

</svg>


  `);

// Convertir archivo seleccionado a Base64
function convertirArchivoABase64(archivo) {
  return new Promise((resolve, reject) => {
    const lector = new FileReader();

    lector.onload = () => resolve(lector.result);
    lector.onerror = () => reject(lector.error);

    lector.readAsDataURL(archivo);
  });
}

// Vista previa de imagen
if (imagenArchivoInput) {
  imagenArchivoInput.addEventListener("change", async (e) => {
    const archivo = e.target.files[0];

    if (!archivo) return;

    try {
      const base64 = await convertirArchivoABase64(archivo);

      vistaPrevia.src = base64;

      if (textoVistaPrevia) {
        textoVistaPrevia.textContent = "Vista previa de la nueva imagen";
      }

      contenedorVistaPrevia.style.display = "flex";
    } catch (error) {
      console.error("Error al cargar la imagen:", error);
    }
  });
}

// Resumen del inventario
function actualizarResumen(productos) {
  if (!heroProductos) return;

  const unidades = productos.reduce(
    (t, p) => t + Number(p.stock || 0), 0
  );

  const valor = productos.reduce(
    (t, p) => t + Number(p.precio || 0) * Number(p.stock || 0), 0
  );

  heroProductos.textContent = productos.length;

  if (heroUnidades) {
    heroUnidades.textContent = unidades;
  }

  if (heroValor) {
    heroValor.textContent = valor.toLocaleString("es-CO", {
      style: "currency",
      currency: "COP",
      maximumFractionDigits: 0,
    });
  }
}

// Evitar problemas con caracteres especiales
function escapar(texto) {
  const div = document.createElement("div");
  div.textContent = texto ?? "";
  return div.innerHTML;
}

// Consultar productos (READ)
async function cargarProductos() {
  if (!listaProductos && !heroProductos) return;

  try {
    const respuesta = await fetch(`${API_URL}/productos`);

    if (!respuesta.ok) {
      throw new Error("Error al consultar los productos");
    }

    const productos = await respuesta.json();

    productosMemoria = Array.isArray(productos) ? productos : [];

    actualizarResumen(productosMemoria);

    if (!listaProductos) return;

    listaProductos.innerHTML = "";

    if (productosMemoria.length === 0) {
      listaProductos.innerHTML =
        "<p style='color: #64748b;'>No hay productos registrados.</p>";
      return;
    }

    productosMemoria.forEach((producto) => {
      const elemento = document.createElement("div");
      elemento.classList.add("producto");

      const urlFoto = producto.imagen_url || IMAGEN_POR_DEFECTO;

      elemento.innerHTML = `
        <div class="producto-imagen-box">
          <img src="${urlFoto}"
            alt="${escapar(producto.nombre)}"
            class="producto-img"/>
        </div>

        <h3>${escapar(producto.nombre)}</h3>

        <p class="producto-precio">
          Precio: $${escapar(producto.precio)}
        </p>

        <p>Stock: ${escapar(producto.stock)} unidades</p>

        <div class="acciones">
          <button class="btn-editar" data-id="${producto.id}">
            Editar
          </button>

          <button class="btn-eliminar" data-id="${producto.id}">
            Eliminar
          </button>
        </div>
      `;

      listaProductos.appendChild(elemento);
    });

  } catch (error) {
    console.error("Error al cargar productos:", error);
  }
}

// Botones Editar y Eliminar
if (listaProductos) {
  listaProductos.addEventListener("click", (event) => {
    const boton = event.target.closest("button[data-id]");

    if (!boton) return;

    const id = Number(boton.dataset.id);

    if (boton.classList.contains("btn-editar")) {
      const producto = productosMemoria.find((p) => p.id === id);

      if (producto) {
        cargarEnFormulario(producto.id);
      }

    } else if (boton.classList.contains("btn-eliminar")) {
      eliminarProducto(id);
    }
  });
}

// Cargar producto en formulario (UPDATE)
function cargarEnFormulario(id) {
  const producto = productosMemoria.find((p) => p.id === id);

  if (!producto) return;

  productoId.value = producto.id;
  nombreInput.value = producto.nombre;
  precioInput.value = producto.precio;
  stockInput.value = producto.stock;

  imagenUrlActualInput.value = producto.imagen_url || "";

  if (imagenArchivoInput) {
    imagenArchivoInput.value = "";
  }

  if (producto.imagen_url && contenedorVistaPrevia) {
    vistaPrevia.src = producto.imagen_url;

    if (textoVistaPrevia) {
      textoVistaPrevia.textContent =
        "Imagen actual en Cloudinary (elige otra si deseas cambiar)";
    }

    contenedorVistaPrevia.style.display = "flex";

  } else if (contenedorVistaPrevia) {
    contenedorVistaPrevia.style.display = "none";
  }

  tituloFormulario.textContent = "Editar Producto";
  btnGuardar.textContent = "Actualizar Producto";
  btnCancelar.style.display = "block";

  nombreInput.focus();
}

// Cancelar edición
function cancelarEdicion() {
  if (!formulario) return;

  formulario.reset();
  productoId.value = "";

  if (imagenUrlActualInput) {
    imagenUrlActualInput.value = "";
  }

  if (contenedorVistaPrevia) {
    contenedorVistaPrevia.style.display = "none";
  }

  tituloFormulario.textContent = "Registrar Producto";
  btnGuardar.textContent = "Guardar Producto";
  btnCancelar.style.display = "none";
}

if (btnCancelar) {
  btnCancelar.addEventListener("click", cancelarEdicion);
}

// Guardar o actualizar producto
if (formulario) {
  formulario.addEventListener("submit", async (event) => {
    event.preventDefault();

    const id = productoId.value;
    const nombre = nombreInput.value.trim();
    const precio = precioInput.value;
    const stock = stockInput.value;

    const textoOriginalBoton = btnGuardar.textContent;

    try {
      btnGuardar.disabled = true;
      btnGuardar.textContent = "Guardando...";

      // Si el usuario eligió una imagen, la enviamos en base64 al servidor
      const datos = { nombre, precio, stock };
      const archivo = imagenArchivoInput && imagenArchivoInput.files[0];
      if (archivo) {
        datos.imagenBase64 = await convertirArchivoABase64(archivo);
      }

      let respuesta;

      if (id) {
        // ACTUALIZAR (PUT)
        respuesta = await fetch(`${API_URL}/productos/${id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(datos),
        });

      } else {
        // CREAR (POST)
        respuesta = await fetch(`${API_URL}/productos`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(datos),
        });
      }

      if (!respuesta.ok) {
        throw new Error("No se pudo guardar el producto");
      }

      alert(id
        ? "Producto actualizado correctamente"
        : "Producto registrado correctamente"
      );

      cancelarEdicion();

      await cargarProductos();

    } catch (error) {
      console.error("Error al guardar el producto:", error);
      alert("Ocurrió un error al guardar el producto.");

    } finally {
      btnGuardar.disabled = false;
      btnGuardar.textContent = textoOriginalBoton;
    }
  });
}

// Eliminar producto (DELETE)
async function eliminarProducto(id) {
  const confirmar = confirm(
    "¿Deseas eliminar este producto de la base de datos?"
  );

  if (!confirmar) return;

  try {
    const respuesta = await fetch(`${API_URL}/productos/${id}`, {
      method: "DELETE",
    });

    if (!respuesta.ok) {
      throw new Error("No se pudo eliminar el producto");
    }

    if (productoId && productoId.value == id) {
      cancelarEdicion();
    }

    alert("Producto eliminado correctamente");

    await cargarProductos();

  } catch (error) {
    console.error("Error al eliminar producto:", error);
    alert("Ocurrió un error al eliminar el producto.");
  }
}

// Formulario de contacto
if (formContacto) {
  formContacto.addEventListener("submit", (e) => {
    e.preventDefault();

    alert("¡Mensaje de contacto enviado con éxito!");

    formContacto.reset();
  });
}

// MÓDULO DE RESEÑAS DE PRODUCTOS (CRUD)

const listaResenas = document.getElementById("listaResenas");
const formularioResena = document.getElementById("formularioResena");
const resenaIDInput = document.getElementById("resenaId");
const resenaProductoInput = document.getElementById("resenaProducto");
const resenaClienteInput = document.getElementById("resenaCliente");
const resenaCalificacionInput = document.getElementById("resenaCalificacion");
const resenaEtiquetasInput = document.getElementById("resenaEtiquetas");
const resenaProsInput = document.getElementById("resenaPros");
const resenaContrasInput = document.getElementById("resenaContras");
const resenaComentarioInput = document.getElementById("resenaComentario");
const btnGuardarResena = document.getElementById("btnGuardarResena");
const btnCancelarResena = document.getElementById("btnCancelarResena");
const tituloFormularioResena = document.getElementById("tituloFormularioResena");

let resenasMemoria = [];

//8. Consultar las reseñas y mostrarlas en el DOM (READ - GET /resenas)

async function cargarResenas() {
  if (!listaResenas) return;

  try {
    const respuesta = await fetch(`${API_URL}/resenas`);
    const resenas = await respuesta.json();
    resenasMemoria = Array.isArray(resenas) ? resenas : [];

    listaResenas.innerHTML = "";
    if (resenasMemoria.length === 0) {
      listaResenas.innerHTML = 
       "<p style= 'color: #64748b;'> No hay reseñas registradas todavía. </p>"
      return;
    }

    resenasMemoria.
    forEach((resena)=>{
      const estrellasLlenas = "★".repeat(Number(resena.calificacion) || 5);
      const estrellasVacias = "☆".repeat(5 - (Number(resena.calificacion) || 5));

      const fechaFormated = resena.fecha
        ? new Date(resena.fecha).toLocaleString("es-Es", {
          dateStyle: "short",
          timeStyle: "short",
        })
        : "Reciente";

      const etiquetasHTML = 
        Array.isArray(resena.etiquetas) && resena.etiquetas.length > 0
          ? `<div class="resena-etiquetas">
            ${resena.etiquetas.map((tag) => `<span class="resena-etiqueta">${escapar(tag)}</span>`).join("")}
            </div>`
          : "";
      
      const pros = resena.detalles?.pros || "";
      const contras = resena.detalles?.contras || "";
      const detallesHTML = 
          pros || contras
            ? `<div class="resena-detalles">
              ${pros ? `<div class="detalle-item detalle-pros"><strong>Pros:</strong> ${escapar(pros)}</div>` : ""}
              ${contras ? `<div class="detalle-item detalle-contras"><strong>Contras:</strong> ${escapar(contras)}</div>` : ""}
              </div>`
            : "";

      const tarjeta = document.createElement("div");
      tarjeta.classList.add("tarjeta-resena");

      tarjeta.innerHTML = `
        <div class="resena-encabezado">
          <div> 
            <div class="resena-autor">${escapar(resena.producto)}</div>
            <div class="resena-cliente">Por: <strong>${escapar(resena.cliente)}</strong></div> 
          </div>
          <div class="resena-estrellas" title="Calificación: ${resena.calificacion} de 5">
            ${estrellasLlenas}${estrellasVacias}
          </div>
        </div>

        <div class="resena-comentario">${escapar(resena.comentario)}</div>

        ${detallesHTML}
        ${etiquetasHTML}

        <div class="resena-footer">
          <span class="resena-meta">Publicado: ${fechaFormated}</span>
          <div class="acciones">
            <button class="btn-editar" onclick="cargarResenaEnFormulario('${resena._id}')">Editar</button>  
            <button class="btn-eliminar" onclick="eliminarResena('${resena._id}')">Eliminar</button>  
          </div>
        </div>
      `;

      listaResenas.appendChild(tarjeta);
    });
  } catch (error) {
    console.error("Error al cargar las reseñas:", error);
    listaResenas.innerHTML =
      `<p style='color: #dc2626;'>Error al conectar con el servidor para obtener las reseñas</p>`;
  }
}

//9. Cargar los datos de una reseña en el formulario para editarla
function cargarResenaEnFormulario(id){
  const resena = resenasMemoria.find((r) => r._id === id);
  if (!resena) return;
  
  resenaIDInput.value = resena._id;
  resenaProductoInput.value = resena.producto;
  resenaClienteInput.value = resena.cliente;
  resenaCalificacionInput.value = resena.calificacion;
  resenaEtiquetasInput.value = Array.isArray(resena.etiquetas) ? resena.etiquetas.join(", ") : "";
  resenaProsInput.value = resena.detalles?.pros || "";
  resenaContrasInput.value = resena.detalles?.contras || "";
  resenaComentarioInput.value = resena.comentario;

  tituloFormularioResena.textContent = "Editar Reseña";
  btnGuardarResena.textContent = "Actualizar Reseña";
  btnCancelarResena.style.display = "block";
  resenaProductoInput.focus();
}
//Cancelar edición de reseña y limpiar el formulario
function cancelarEdicionResena() {
  if (!formularioResena) return;
  formularioResena.reset();
  resenaIDInput.value = "";
  tituloFormularioResena.textContent = "Registrar Reseña";
  btnGuardarResena.textContent = "Guardar Reseña";
  btnCancelarResena.style.display = "none";
}

if (btnCancelarResena) {
  btnCancelarResena.addEventListener("click", cancelarEdicionResena);
}

//10. Crear o Actualizar una reseña (POST /resenas o PUT /resenas/:id)
if(formularioResena){
  formularioResena.addEventListener("submit", async (event) => {
    event.preventDefault();

    const id = resenaIDInput.value;
    const producto = resenaProductoInput.value.trim();
    const cliente = resenaClienteInput.value.trim();
    const calificacion = Number(resenaCalificacionInput.value);
    const comentario = resenaComentarioInput.value.trim();

    const etiquetas = resenaEtiquetasInput.value
      .split(",")
      .map((tag) => tag.trim())
      .filter((tag) => tag !== "");

    const detalles = {
      pros: resenaProsInput.value.trim(),
      contras: resenaContrasInput.value.trim(),
    };

    const datosResena = {
      producto,
      cliente,
      calificacion,
      comentario,
      etiquetas,
      detalles,
    };

try {
      if(id) {
        await fetch(`${API_URL}/resenas/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(datosResena),
        });
      } else {
        await fetch(`${API_URL}/resenas`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(datosResena),
        });
      }

      cancelarEdicionResena();
      cargarResenas();
    }catch {
      console.error("Error al guardar la reseña");
      alert("No se pudo conectar con el servidor. Verifica que el backend esté encendido.");
    }
  })
}

//11. Eliminar una reseña (DELETE /resenas/:id)
async function eliminarResena(id) {
  const confirmar = confirm("¿Deseas eliminar esta reseña?");
  if (!confirmar) return;

  try {
    await fetch(`${API_URL}/resenas/${id}`, {
      method: "DELETE",
    });
    if(resenaIDInput && resenaIDInput.value === id) {
      cancelarEdicionResena();
    }
    cargarResenas();
  }catch(error) {
    console.error("Error al eliminar la reseña:", error);
  }
}


// Llamado inicial
cargarProductos();
cargarResenas();