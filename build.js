const fs = require('fs');
const path = require('path');
const https = require('https');

// 1. Configuración principal con tus datos reales
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycby23mp1nZjCkX7jVckt_AIkPcALlpTnoCUGtjpIbvlmKWI-FyHwnp4HqQy78wC2yF5W/exec?action=all";
const SITE_DOMAIN = "https://catalogo.suplementoshc.com"; 

// Función auxiliar para descargar los datos de Google con manejo de redirecciones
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
  console.log("🚀 Iniciando SSG Build (Fábrica de HTMLs y Sitemap)...");

  try {
    console.log("📡 Descargando catálogo desde Google...");
    const data = await fetchJson(APPS_SCRIPT_URL);

    // Asegurar que existan las carpetas necesarias
    const publicDir = path.join(__dirname); 
    const productosDir = path.join(publicDir, 'producto');
    if (!fs.existsSync(productosDir)) fs.mkdirSync(productosDir, { recursive: true });

    // 1. Guardar data.json para la funcionalidad de la App
    fs.writeFileSync(path.join(publicDir, 'data.json'), JSON.stringify(data));
    console.log("✅ data.json actualizado.");

    // 2. Iniciar Sitemap
    let sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;
    sitemapXml += `  <url><loc>${SITE_DOMAIN}/</loc><changefreq>daily</changefreq><priority>1.0</priority></url>\n`;

    const productos = data.catData?.catalogo || [];
    console.log(`🏭 Generando ${productos.length} páginas de producto...`);

    productos.forEach(prod => {
      const slug = prod.SLUG || prod.id;
      if (!slug) return;

      const prodFolder = path.join(productosDir, slug);
      if (!fs.existsSync(prodFolder)) fs.mkdirSync(prodFolder, { recursive: true });

      const nombre = prod.NOMBRE || "Producto HC Fitness";
      const descripcion = prod.DESCRIPCION_CORTA || `Consigue ${nombre} en HC Fitness al mejor precio.`;
      const imagen = prod.IMAGEN_PRINCIPAL_URL || "";
      const urlProducto = `${SITE_DOMAIN}/producto/${slug}/`;

      // Plantilla HTML para SEO y Previsualización
      const htmlContent = `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${nombre} | HC Fitness</title>
    <meta name="description" content="${descripcion}">
    <meta property="og:type" content="product">
    <meta property="og:title" content="${nombre}">
    <meta property="og:description" content="${descripcion}">
    <meta property="og:image" content="${imagen}">
    <meta property="og:url" content="${urlProducto}">
    <script>
      // Redirección a la App principal pasando el slug por URL
      window.location.replace('/?p=${slug}');
    </script>
    <style>
      body { background: #000; color: white; font-family: sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; text-align: center; }
    </style>
</head>
<body>
    <div>
        <img src="${imagen}" width="150" style="border-radius: 10px;">
        <h1>${nombre}</h1>
        <p>Cargando producto...</p>
    </div>
</body>
</html>`;

      fs.writeFileSync(path.join(prodFolder, 'index.html'), htmlContent);
      sitemapXml += `  <url><loc>${urlProducto}</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>\n`;
    });

    sitemapXml += `</urlset>`;
    fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), sitemapXml);
    console.log("🗺️ sitemap.xml generado.");
    console.log("🏁 Build SSG completado con éxito.");

  } catch (error) {
    console.error("❌ Error en el build:", error);
    process.exit(1);
  }
}

runBuild();
