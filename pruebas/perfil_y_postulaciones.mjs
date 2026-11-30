// Pruebas de la gestión del perfil y de las postulaciones a especialista (contra la API real).
// Se ejecuta dentro del contenedor de la API:
//   docker compose cp pruebas api:/tmp/pruebas
//   docker compose exec -u root api node /tmp/pruebas/perfil_y_postulaciones.mjs
// Crea sus propias cuentas de prueba (@example.test) y las borra al terminar. Nunca da de baja la cuenta real del administrador.
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const BASE = 'http://127.0.0.1:4000/api';
const { pool: db } = await import('/app/src/db/pool.js');
const FOTO = path.join(path.dirname(new URL(import.meta.url).pathname), 'imagenes', 'sano.jpg');
const results = [];
const check = (name, ok, detail = '') => {
  results.push(ok);
  console.log(`  ${ok ? 'OK   ' : 'FALLA'} ${name}${detail ? ` — ${detail}` : ''}`);
};

function client() {
  let cookie = '';
  return async (method, url, body) => {
    const res = await fetch(BASE + url, {
      method,
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const set = res.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    const type = res.headers.get('content-type') || '';
    const data = type.includes('json') ? await res.json().catch(() => ({})) : null;
    return { status: res.status, data, type };
  };
}

const stamp = Date.now();
const pass = `Prueba-${stamp}`;
const mailA = `perfil.a.${stamp}@example.test`;
const mailB = `perfil.b.${stamp}@example.test`;
const mailC = `perfil.c.${stamp}@example.test`;
const a = client();
const b = client();
const admin = client();

try {
  console.log('Perfil propio');
  let r = await a('POST', '/auth/register', { name: 'Persona Prueba', email: mailA, password: pass });
  check('registro de la cuenta de prueba', r.status === 201 && r.data.user.perfil === 'productor', `perfil ${r.data.user?.perfil}`);
  r = await a('GET', '/cuenta');
  check('ve sus datos y su actividad', r.status === 200 && r.data.perfil.email === mailA && r.data.actividad.capturas === 0 && r.data.postulacion === null);
  r = await a('PATCH', '/cuenta', { name: 'Persona Editada', email: mailA, bio: 'Productora de café en Bongará.', ubicacion: 'Shipasbamba' });
  check('edita nombre, presentación y lugar', r.status === 200 && r.data.perfil.name === 'Persona Editada' && r.data.perfil.ubicacion === 'Shipasbamba');
  r = await a('PATCH', '/cuenta', { name: 'Persona Editada', email: process.env.ADMIN_EMAIL });
  check('no puede usar el correo de otra cuenta (409)', r.status === 409, String(r.status));
  r = await a('PATCH', '/cuenta', { name: 'X', email: 'no-es-correo' });
  check('valida nombre y correo (400)', r.status === 400 && r.data.fields?.name && r.data.fields?.email);

  const tinyJpeg = `data:image/jpeg;base64,${(await readFile(FOTO)).toString('base64')}`;
  r = await a('PUT', '/cuenta/foto', { imagen: tinyJpeg });
  const fotoUrl = r.data?.perfil?.foto;
  check('sube su foto', r.status === 200 && /^\/api\/cuenta\/foto\/\d+\?v=\d+$/.test(fotoUrl ?? ''), fotoUrl);
  r = await a('GET', fotoUrl.replace('/api', ''));
  check('la foto se sirve como imagen JPEG', r.status === 200 && r.type.startsWith('image/jpeg'));
  r = await a('PUT', '/cuenta/foto', { imagen: 'data:image/png;base64,AAAA' });
  check('rechaza una foto que no es JPEG (400)', r.status === 400);
  r = await a('GET', '/auth/me');
  check('la sesión devuelve la foto', r.data.user.foto === fotoUrl);

  r = await a('PATCH', '/cuenta/clave', { actual: 'incorrecta', nueva: 'NuevaClave-123' });
  check('no cambia la contraseña si la actual es incorrecta (400)', r.status === 400 && r.data.fields?.actual);
  r = await a('PATCH', '/cuenta/clave', { actual: pass, nueva: `${pass}-2` });
  check('cambia la contraseña', r.status === 204);
  r = await client()('POST', '/auth/login', { email: mailA, password: `${pass}-2` });
  check('inicia sesión con la contraseña nueva', r.status === 200);

  console.log('Postulación a especialista');
  r = await a('POST', '/cuenta/postulacion', { profesion: 'Ing. agrónoma', experiencia_anios: 5, motivacion: 'corta' });
  check('valida la motivación (mínimo 30 caracteres)', r.status === 400 && r.data.fields?.motivacion);
  const solicitud = {
    profesion: 'Ingeniera agrónoma',
    institucion: 'Cooperativa de prueba',
    especialidad: 'Fitopatología del café',
    experiencia_anios: 6,
    motivacion: 'Trabajo con productores de café y reviso frutos con antracnosis en campo desde hace años.',
    enlace: 'https://example.test/cv',
  };
  r = await a('POST', '/cuenta/postulacion', solicitud);
  const postId = r.data?.postulacion?.id;
  globalThis.postId = postId;
  check('envía su postulación', r.status === 201 && r.data.postulacion.estado === 'pendiente', `N.º ${postId}`);
  r = await a('POST', '/cuenta/postulacion', solicitud);
  check('solo una postulación pendiente a la vez (409)', r.status === 409);
  const { rows: avisos } = await db.query(
    "SELECT count(*)::int AS n FROM notificaciones n JOIN users u ON u.id = n.usuario_id WHERE n.tipo = 'postulacion' AND u.role = 'admin' AND n.mensaje LIKE $1",
    [`%N.º ${postId})%`],
  );
  check('avisa a los administradores', avisos[0].n >= 1, `${avisos[0].n} aviso(s)`);
  r = await a('GET', '/admin/postulaciones');
  check('una persona sin rol de administrador no ve las postulaciones (403)', r.status === 403);

  r = await admin('POST', '/auth/login', { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD });
  check('inicia sesión el administrador', r.status === 200);
  r = await admin('GET', '/admin/postulaciones?estado=pendiente');
  const item = r.data?.postulaciones?.find((p) => p.id === postId);
  check('el administrador ve la postulación con la foto y los datos', r.status === 200 && item?.foto && item?.profesion === 'Ingeniera agrónoma');
  r = await admin('PATCH', `/admin/postulaciones/${postId}`, { decision: 'rechazada' });
  check('rechazar exige un motivo (400)', r.status === 400);
  r = await admin('PATCH', `/admin/postulaciones/${postId}`, { decision: 'aprobada', respuesta: 'Bienvenida al equipo.' });
  check('aprueba la postulación', r.status === 200);
  r = await a('GET', '/auth/me');
  check('la persona ahora tiene el perfil de especialista', r.data.user.perfil === 'especialista');
  r = await a('GET', '/notificaciones');
  check('recibe el aviso de la aprobación', r.data.notificaciones.some((n) => n.tipo === 'postulacion_resp'));
  r = await admin('PATCH', `/admin/postulaciones/${postId}`, { decision: 'rechazada', respuesta: 'Segundo intento de revisión.' });
  check('una postulación ya revisada no se puede cambiar (409)', r.status === 409);
  r = await admin('GET', '/admin/postulaciones');
  check('aparece en la lista de especialistas activos', r.data.especialistas.some((e) => e.email === mailA));

  console.log('Darse de baja');
  r = await b('POST', '/auth/register', { name: 'Otra Persona', email: mailB, password: pass });
  const img = `data:image/jpeg;base64,${(await readFile(FOTO)).toString('base64')}`;
  r = await b('POST', '/diagnostico/analizar', { image: img, model: 'mobilenet_v2' });
  const capId = r.data?.captura_id ?? r.data?.capture_id ?? r.data?.captura?.id;
  check('la segunda cuenta registra una captura', r.status === 200 || r.status === 201, `captura ${capId}`);
  r = await b('POST', '/cuenta/baja', { password: pass, confirmacion: 'eliminar' });
  check('exige escribir ELIMINAR (400)', r.status === 400);
  r = await b('POST', '/cuenta/baja', { password: 'incorrecta', confirmacion: 'ELIMINAR' });
  check('exige la contraseña correcta (400)', r.status === 400);
  r = await b('POST', '/cuenta/baja', { password: pass, confirmacion: 'ELIMINAR', borrarCapturas: true });
  check('se da de baja', r.status === 204);
  const gone = await db.query('SELECT (SELECT count(*)::int FROM users WHERE lower(email) = $1) AS u, (SELECT count(*)::int FROM capturas WHERE id = $2) AS c', [mailB, capId ?? 0]);
  check('la cuenta y sus capturas sin validar ya no existen', gone.rows[0].u === 0 && gone.rows[0].c === 0, JSON.stringify(gone.rows[0]));
  r = await b('GET', '/cuenta');
  check('la sesión quedó cerrada (401)', r.status === 401);

  // Nunca se prueba la baja con la cuenta real del administrador: se usa un administrador temporal de prueba.
  const c = client();
  await c('POST', '/auth/register', { name: 'Admin Temporal', email: mailC, password: pass });
  await db.query("UPDATE users SET role = 'admin' WHERE lower(email) = $1", [mailC]);
  r = await c('POST', '/cuenta/baja', { password: pass, confirmacion: 'ELIMINAR' });
  const sigue = (await db.query('SELECT count(*)::int AS n FROM users WHERE lower(email) = $1', [mailC])).rows[0].n;
  check('un administrador no puede darse de baja desde su perfil (409)', r.status === 409 && sigue === 1, `${r.status}`);

  r = await a('POST', '/cuenta/baja', { password: `${pass}-2`, confirmacion: 'ELIMINAR' });
  const postGone = (await db.query('SELECT count(*)::int AS n FROM postulaciones WHERE id = $1', [postId ?? 0])).rows[0].n;
  check('la especialista de prueba se da de baja y su postulación se borra', r.status === 204 && postGone === 0);
} finally {
  // Limpieza: solo las cuentas de prueba de esta corrida
  await db.query('DELETE FROM users WHERE lower(email) = ANY($1)', [[mailA, mailB, mailC]]);
  // Los avisos al administrador de esta postulación (no tienen captura ni otra referencia)
  await db.query("DELETE FROM notificaciones WHERE tipo = 'postulacion' AND mensaje LIKE $1", [`%(postulación N.º ${globalThis.postId ?? -1})%`]);
  await db.end();
}
const ok = results.filter(Boolean).length;
console.log(`Resumen: ${ok} de ${results.length} comprobaciones correctas`);
process.exit(ok === results.length ? 0 : 1);
