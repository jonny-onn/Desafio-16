#!/usr/bin/env node
// Aplicación CLI para gestionar archivos de texto
// Requerimientos: crear, leer, modificar y eliminar archivos usando fs y process.argv

const fs = require('fs').promises;
const path = require('path');

function imprimirAyuda(codigoSalida = 0) {
  const ayuda = `\nGestor de archivos (CLI)\n\nUso:\n  node index.js <accion> <archivo> [contenido]\n\nAcciones:\n  crear     Crea un archivo de texto\n  leer      Lee el contenido de un archivo\n  modificar Modifica (sobrescribe) el contenido de un archivo\n  eliminar  Elimina un archivo\n\nParámetros:\n  <archivo>   Nombre del archivo. Puede incluir ruta.\n  [contenido] Contenido para crear/modificar. Si se omite, se leerá desde STDIN.\n\nEjemplos (PowerShell):\n  node index.js crear notas.txt "Mi primer contenido"\n  node index.js leer notas.txt\n  node index.js modificar notas.txt "Contenido actualizado"\n  node index.js eliminar notas.txt\n\nTambién puedes pasar contenido por STDIN (Windows: finaliza con Ctrl+Z y Enter):\n  node index.js crear notas.txt\n  Escribe el contenido aquí...\n  ^Z\n`;
  console.log(ayuda);
  process.exit(codigoSalida);
}

async function leerSTDIN() {
  return new Promise((resolve) => {
    let data = '';
    if (process.stdin.isTTY) return resolve('');
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (chunk) => (data += chunk));
    process.stdin.on('end', () => resolve(data));
  });
}

function normalizarRuta(archivo) {
  if (!archivo || typeof archivo !== 'string') return null;
  return path.resolve(process.cwd(), archivo);
}

async function crearArchivo(ruta, contenido) {
  try {
    await fs.writeFile(ruta, contenido ?? '', 'utf8');
    console.log(`Archivo creado correctamente: ${ruta}`);
  } catch (err) {
    console.error(`Error al crear el archivo: ${err.message}`);
    process.exit(1);
  }
}

async function leerArchivo(ruta) {
  try {
    const data = await fs.readFile(ruta, 'utf8');
    console.log(data);
    console.log(`\nLectura completada: ${ruta}`);
  } catch (err) {
    if (err.code === 'ENOENT') {
      console.error(`El archivo no existe: ${ruta}`);
    } else {
      console.error(`Error al leer el archivo: ${err.message}`);
    }
    process.exit(1);
  }
}

async function modificarArchivo(ruta, contenido) {
  try {
    await fs.access(ruta); // Verifica existencia
    await fs.writeFile(ruta, contenido ?? '', 'utf8');
    console.log(`Archivo modificado correctamente: ${ruta}`);
  } catch (err) {
    if (err.code === 'ENOENT') {
      console.error(`No se puede modificar, el archivo no existe: ${ruta}`);
    } else {
      console.error(`Error al modificar el archivo: ${err.message}`);
    }
    process.exit(1);
  }
}

async function eliminarArchivo(ruta) {
  try {
    await fs.unlink(ruta);
    console.log(`Archivo eliminado correctamente: ${ruta}`);
  } catch (err) {
    if (err.code === 'ENOENT') {
      console.error(`No se puede eliminar, el archivo no existe: ${ruta}`);
    } else {
      console.error(`Error al eliminar el archivo: ${err.message}`);
    }
    process.exit(1);
  }
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    imprimirAyuda(0);
    return;
  }

  const accion = (args[0] || '').toLowerCase();
  const archivo = args[1];
  let contenido = args.slice(2).join(' ');

  const ruta = normalizarRuta(archivo);
  if (!ruta) imprimirAyuda(1);

  // Si no hay contenido en args para crear/modificar, intenta leer de STDIN
  const requiereContenido = accion === 'crear' || accion === 'modificar';
  if (requiereContenido && !contenido) {
    const stdinData = await leerSTDIN();
    contenido = stdinData;
  }

  switch (accion) {
    case 'crear':
      await crearArchivo(ruta, contenido);
      break;
    case 'leer':
      await leerArchivo(ruta);
      break;
    case 'modificar':
      await modificarArchivo(ruta, contenido);
      break;
    case 'eliminar':
      await eliminarArchivo(ruta);
      break;
    default:
      console.error(`Acción no reconocida: ${accion}`);
      imprimirAyuda(1);
  }
}

main().catch((err) => {
  console.error('Error inesperado:', err);
  process.exit(1);
});
