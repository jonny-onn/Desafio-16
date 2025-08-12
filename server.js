// Servidor HTTP para exponer las operaciones vía navegador
const express = require('express');
const fs = require('fs').promises;
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

function normalizarRuta(archivo) {
  if (!archivo || typeof archivo !== 'string') return null;
  return path.resolve(process.cwd(), archivo);
}

app.get('/', (_req, res) => {
  res.type('html').send(`<!doctype html>
  <html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Gestor de Archivos</title>
    <style>
      :root{
        --bg:#f6f7fb;--panel:#fff;--border:#e4e6ee;--text:#1f2937;--muted:#6b7280;
        --primary:#2563eb;--primary-600:#1d4ed8;--ok:#059669;--err:#dc2626;--code:#0f172a;
      }
      *{box-sizing:border-box}
      body{margin:0;background:var(--bg);color:var(--text);font:16px/1.5 system-ui,Segoe UI,Roboto,Arial,sans-serif}
      .container{max-width:820px;margin:32px auto;padding:0 16px}
      h1{font-size:clamp(22px,2.5vw,28px);margin:0 0 16px}
      .muted{color:var(--muted)}
      .panel{background:var(--panel);border:1px solid var(--border);border-radius:12px;padding:16px 18px;box-shadow:0 1px 2px rgba(0,0,0,.04)}
      form{display:grid;gap:14px}
      .row{display:flex;gap:12px;flex-wrap:wrap}
      .row>*{flex:1 1 260px}
      label{display:grid;gap:6px;font-weight:600}
      input,textarea,select{font:inherit;padding:.6rem .7rem;border:1px solid var(--border);border-radius:10px;background:#fff;color:var(--text)}
      textarea{min-height:160px;resize:vertical}
      input:focus,textarea:focus,select:focus{outline:2px solid rgba(37,99,235,.25);border-color:var(--primary)}
      .actions{display:flex;gap:12px;align-items:center}
      button{cursor:pointer;border:0;background:var(--primary);color:#fff;padding:.7rem 1rem;border-radius:10px;font-weight:600}
      button:hover{background:var(--primary-600)}
      .result{margin-top:16px}
      .alert{padding:.65rem .8rem;border-radius:10px;border:1px solid}
      .alert.ok{background:rgba(5,150,105,.06);border-color:rgba(5,150,105,.35);color:var(--ok)}
      .alert.err{background:rgba(220,38,38,.06);border-color:rgba(220,38,38,.35);color:var(--err)}
      pre{background:#0b1020;color:#e6edf3;border-radius:10px;padding:12px 14px;overflow:auto;border:1px solid #11172a}
      footer{margin-top:10px;font-size:13px}
    </style>
  </head>
  <body>
    <main class="container">
      <h1>Gestor de Archivos</h1>
      <section class="panel">
        <form id="form">
          <div class="row">
            <label>
              Acción
              <select name="accion" required>
                <option value="crear">crear</option>
                <option value="leer">leer</option>
                <option value="modificar">modificar</option>
                <option value="eliminar">eliminar</option>
              </select>
            </label>
            <label>
              Archivo
              <input name="archivo" placeholder="notas.txt" required />
            </label>
          </div>
          <label>
            Contenido (si aplica)
            <textarea name="contenido" placeholder="Texto...\n"></textarea>
          </label>
          <div class="actions">
            <button type="submit">Ejecutar</button>
            <span class="muted">Crear/Modificar escribe el contenido. Leer muestra debajo.</span>
          </div>
        </form>
      </section>

      <section id="salida" class="result"></section>
      <footer class="muted">Servidor local en http://localhost:${PORT}</footer>
    </main>

    <script>
    const form = document.getElementById('form');
    const salida = document.getElementById('salida');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const data = Object.fromEntries(fd.entries());
      const res = await fetch('/api', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      const json = await res.json();
      const content = json.content ? '<pre>' + String(json.content).replace(/</g,'&lt;').replace(/>/g,'&gt;') + '</pre>' : '';
      const alert = '<div class="alert ' + (json.ok ? 'ok' : 'err') + '">' + json.message + '</div>';
      salida.innerHTML = alert + content;
    });
    </script>
  </body>
  </html>`);
});

app.post('/api', async (req, res) => {
  const accion = String(req.body.accion || '').toLowerCase();
  const archivo = req.body.archivo;
  const contenido = req.body.contenido ?? '';

  const ruta = normalizarRuta(archivo);
  if (!ruta) return res.status(400).json({ ok: false, message: 'Archivo inválido' });

  try {
    if (accion === 'crear') {
      await fs.writeFile(ruta, contenido, 'utf8');
      return res.json({ ok: true, message: `Archivo creado: ${ruta}` });
    }
    if (accion === 'leer') {
      const data = await fs.readFile(ruta, 'utf8');
      return res.json({ ok: true, message: `Lectura completada: ${ruta}` , content: data});
    }
    if (accion === 'modificar') {
      await fs.access(ruta);
      await fs.writeFile(ruta, contenido, 'utf8');
      return res.json({ ok: true, message: `Archivo modificado: ${ruta}` });
    }
    if (accion === 'eliminar') {
      await fs.unlink(ruta);
      return res.json({ ok: true, message: `Archivo eliminado: ${ruta}` });
    }
    return res.status(400).json({ ok: false, message: `Acción no reconocida: ${accion}` });
  } catch (err) {
    if (err.code === 'ENOENT') {
      return res.status(404).json({ ok: false, message: `No existe: ${ruta}` });
    }
    return res.status(500).json({ ok: false, message: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Servidor web en http://localhost:${PORT}`);
});
