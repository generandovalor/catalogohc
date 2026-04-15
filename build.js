const fs = require('fs');

// Tu URL exacta de Google Apps Script pidiendo TODOS los datos
const API_URL = 'https://script.google.com/macros/s/AKfycby23mp1nZjCkX7jVckt_AIkPcALlpTnoCUGtjpIbvlmKWI-FyHwnp4HqQy78wC2yF5W/exec?action=all';

async function generarDatos() {
  console.log('🤖 Conectando con Google Sheets de HC Fitness...');
  try {
    const response = await fetch(API_URL);
    const data = await response.json();
    
    // Guarda los datos en el disco duro de Netlify
    fs.writeFileSync('data.json', JSON.stringify(data));
    console.log('✅ data.json generado con éxito. ¡La tienda está actualizada y ultrarrápida!');
    
  } catch (error) {
    console.error('❌ Error descargando datos de Google:', error);
    process.exit(1); // Falla a propósito si Google no responde
  }
}

generarDatos();
