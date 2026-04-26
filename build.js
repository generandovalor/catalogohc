const fs = require('fs');
const path = require('path');
const https = require('https');

const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycby23mp1nZjCkX7jVckt_AIkPcALlpTnoCUGtjpIbvlmKWI-FyHwnp4HqQy78wC2yF5W/exec?action=all";
const SITE_DOMAIN = "https://catalogo.suplementoshc.com"; 

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode === 301 || res.statusCode === 302) {
        return resolve(fetchJson(res.headers.location));
      }
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) { reject("Error parseando JSON: " + e.message); }
      });
    }).on('error', reject);
  });
}

async function runBuild() {
  console.log("🚀 INICIANDO GENERACIÓN ESTÁTICA DEFINITIVA...");

  try {
    const data = await fetchJson(APPS_SCRIPT_URL);
    
    // Usamos process.cwd() para escribir exactamente donde Netlify está trabajando
    const baseDir = process.cwd(); 
    const productosDir = path.join(baseDir, 'producto');

    if (!fs.existsSync(productosDir)) {
        fs.mkdirSync(productosDir, { recursive: true });
    }

    // 1. Guardar data.json local para velocidad
    fs.writeFileSync(path.join(baseDir, 'data.json'), JSON.stringify(data));
    console.log("✅ data.json actualizado en: " + path.join(baseDir, 'data.json'));

    // 2. Preparar el Sitemap para Google
    let sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;
    sitemapXml += `  <url><loc>${SITE_DOMAIN}/</loc><changefreq>daily</changefreq><priority>1.0</priority></url>\n`;

    const productos = data.catData?.catalogo || [];
    console.log(`🏭 Fabricando ${productos.length} páginas estáticas para redes sociales...`);

    productos.forEach(prod => {
      // Forzamos minúsculas para evitar errores 404
      const slug = String(prod.SLUG || prod.id || '').toLowerCase().trim();
      if (!slug) return;

      const prodFolder = path.join(productosDir, slug);
      if (!fs.existsSync(prodFolder)) fs.mkdirSync(prodFolder, { recursive: true });

      const nombre = prod.NOMBRE || "Producto HC Fitness";
      const imagen = prod.IMAGEN_PRINCIPAL_URL || "";
      const descripcion = prod.DESCRIPCION_CORTA || "Calidad y rendimiento en suplementación.";

      // Plantilla optimizada para WhatsApp, Facebook y Google
      const htmlContent = `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${nombre} | HC Fitness</title>
    <meta name="description" content="${descripcion}">
    
    <!-- Meta Tags para Redes Sociales (Open Graph) -->
    <meta property="og:title" content="${nombre}">
    <meta property="og:description" content="${descripcion}">
    <meta property="og:image" content="${imagen}">
    <meta property="og:url" content="${SITE_DOMAIN}/producto/${slug}/">
    <meta property="og:type" content="product">
    
    <!-- Redirección inteligente al index.html con el parámetro -->
    <script>window.location.replace('/?p=${slug}');</script>
</head>
<body style="background:#000;color:#fff;text-align:center;padding-top:100px;font-family:sans-serif;">
    <img src="${imagen}" width="180" style="border-radius:15px;border:2px solid #E2FF00;"><br>
    <h1>${nombre}</h1>
    <p>Conectando con el catálogo...</p>
</body>
</html>`;

      fs.writeFileSync(path.join(prodFolder, 'index.html'), htmlContent);
      sitemapXml += `  <url><loc>${SITE_DOMAIN}/producto/${slug}/</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>\n`;
    });

    sitemapXml += `</urlset>`;
    fs.writeFileSync(path.join(baseDir, 'sitemap.xml'), sitemapXml);
    console.log("🗺️ sitemap.xml generado con éxito.");

  } catch (error) {
    console.error("❌ ERROR CRÍTICO EN EL BUILD:", error);
    process.exit(1);
  }
}

runBuild();
