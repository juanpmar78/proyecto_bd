require("dotenv").config();
const cloudinary = require("cloudinary").v2;


const cloudName= (process.env.CLOUDINARY_CLOUD_NAME || "").trim();
const apiKey = (process.env.CLOUDINARY_API_KEY || "").trim();
const apiSecret= (process.env.CLOUDINARY_API_SECRET || "").trim();

cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
});



async function SubirImagenCloudinary(imagenBase64){
    if(!cloudName || !apiKey || !apiSecret){
        throw new Error(
            "faltan las credenciales de cloudinary en el archivo .env"
        );
    }

    if (apiSecret.includes("...")) {
        throw new Error(
            "Tu api secret en .env esta incompleta"
        );
    }

    const resultado = await cloudinary.uploader.upload(imagenBase64,{
        folder: "mi_tienda_productos",
        resource_type: "image",
    });


    return resultado.secure_url;
}

module.exports= {cloudinary, SubirImagenCloudinary};