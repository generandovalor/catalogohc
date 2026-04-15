// Este es el guardián. Recibe la clave del cliente, va a Google a preguntar si es correcta, y devuelve la respuesta.
exports.handler = async function(event, context) {
  // Evitar que la función colapse si no envían datos por POST
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Método no permitido" };
  }

  // 1. TU URL DEL BACKEND DE GOOGLE (La que termina en /exec)
  const API_URL = "https://script.google.com/macros/s/AKfycby23mp1nZjCkX7jVckt_AIkPcALlpTnoCUGtjpIbvlmKWI-FyHwnp4HqQy78wC2yF5W/exec";

  try {
    // 2. Leemos la contraseña que escribió el usuario en la web
    const body = JSON.parse(event.body);
    
    // 3. Vamos a Google Apps Script a preguntar si la clave es correcta
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify({
        action: 'validateMayorista',
        mayoristaToken: body.mayoristaToken // Pasamos la clave
      })
    });

    const data = await response.json();

    // 4. Le devolvemos la respuesta de Google a tu página web
    return {
      statusCode: 200,
      body: JSON.stringify(data)
    };

  } catch (error) {
    console.error("Error en el proxy de mayoristas:", error);
    return {
      statusCode: 500,
      body: JSON.stringify({ valid: false, message: "Error de conexión con el servidor maestro." })
    };
  }
};
