import { unlink } from 'node:fs/promises';
import path from 'node:path';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { query, withTransaction } from '../db/pool.js';
import { asyncHandler, HttpError, parseId } from '../lib/http.js';
import { email } from '../lib/schemas.js';
import { notifyNewApplication } from '../lib/notificaciones.js';
import { clearSessionCookie, requireAuth } from '../middleware/auth.js';
import { CAPTURES_DIR } from './diagnosis.js';

// Gestión del perfil propio: ver, editar, foto, contraseña, darse de baja y postular como especialista.
const router = Router();
router.use(requireAuth);

// Cambios sensibles (contraseña, baja): pocos intentos para frenar a quien adivine la contraseña
const sensitiveLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Demasiados intentos. Vuelve a intentarlo en unos minutos.' },
});

const PROFILE_COLS = 'id, name, email, role, perfil, bio, ubicacion, created_at, foto_en';


import { photoUrl } from '../lib/usuarios.js';

const profileOut = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  role: u.role,
  perfil: u.perfil,
  bio: u.bio ?? '',
  ubicacion: u.ubicacion ?? '',
  foto: photoUrl(u),
  created_at: u.created_at,
});

async function verifyPassword(userId, password) {
  const { rows } = await query('SELECT password_hash FROM users WHERE id = $1', [userId]);
  if (!rows[0] || !(await bcrypt.compare(password, rows[0].password_hash))) {
    throw new HttpError(400, 'La contraseña no es correcta', { password: 'La contraseña no es correcta' });
  }
}

// GET /api/cuenta — mis datos, mi actividad y mi última postulación
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const id = req.user.id;
    const [me, stats, post] = await Promise.all([
      query(`SELECT ${PROFILE_COLS} FROM users WHERE id = $1`, [id]),
      query(
        `SELECT (SELECT count(*)::int FROM capturas WHERE autor_id = $1) AS capturas,
                (SELECT count(*)::int FROM capturas c WHERE c.autor_id = $1
                    AND EXISTS (SELECT 1 FROM validaciones v WHERE v.captura_id = c.id)) AS capturas_validadas,
                (SELECT count(*)::int FROM validaciones WHERE validador_id = $1) AS validaciones,
                (SELECT count(*)::int FROM comments WHERE user_id = $1) AS comentarios`,
        [id],
      ),
      query(
        `SELECT id, profesion, institucion, especialidad, experiencia_anios, motivacion, enlace, estado, respuesta, created_at, revisada_en
           FROM postulaciones WHERE usuario_id = $1 ORDER BY created_at DESC, id DESC LIMIT 1`,
        [id],
      ),
    ]);
    res.json({ perfil: profileOut(me.rows[0]), actividad: stats.rows[0], postulacion: post.rows[0] ?? null });
  }),
);

// PATCH /api/cuenta — nombre, correo, presentación y lugar
const profileSchema = z
  .object({
    name: z.string().trim().min(2, 'Mínimo 2 caracteres').max(100),
    email,
    bio: z.string().trim().max(280, 'Máximo 280 caracteres').optional().default(''),
    ubicacion: z.string().trim().max(120, 'Máximo 120 caracteres').optional().default(''),
  })
  .strict();

router.patch(
  '/',
  asyncHandler(async (req, res) => {
    const data = profileSchema.parse(req.body);
    try {
      const { rows } = await query(
        `UPDATE users SET name = $1, email = $2, bio = NULLIF($3, ''), ubicacion = NULLIF($4, '')
          WHERE id = $5 RETURNING ${PROFILE_COLS}`,
        [data.name, data.email, data.bio, data.ubicacion, req.user.id],
      );
      res.json({ perfil: profileOut(rows[0]) });
    } catch (err) {
      if (err.code === '23505') throw new HttpError(409, 'Ya existe una cuenta con ese correo', { email: 'Este correo ya está registrado' });
      throw err;
    }
  }),
);

// PUT /api/cuenta/foto — { imagen: data URL JPEG } o { imagen: null } para quitarla
const photoSchema = z
  .object({
    imagen: z
      .string()
      .regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/, 'La foto debe ser JPEG')
      .max(400000, 'La foto es muy grande')
      .nullable(),
  })
  .strict();

router.put(
  '/foto',
  asyncHandler(async (req, res) => {
    const { imagen } = photoSchema.parse(req.body);
    const { rows } = await query(
      `UPDATE users SET foto = $1, foto_en = CASE WHEN $1::text IS NULL THEN NULL ELSE now() END
        WHERE id = $2 RETURNING ${PROFILE_COLS}`,
      [imagen, req.user.id],
    );
    res.json({ perfil: profileOut(rows[0]) });
  }),
);

// GET /api/cuenta/foto/:id — la foto de un usuario (solo con sesión)
router.get(
  '/foto/:id',
  asyncHandler(async (req, res) => {
    const { rows } = await query('SELECT foto FROM users WHERE id = $1', [parseId(req.params.id, 'Usuario')]);
    const foto = rows[0]?.foto;
    if (!foto) throw new HttpError(404, 'Este usuario no tiene foto.');
    res.set('Content-Type', 'image/jpeg');
    res.set('Cache-Control', 'private, max-age=86400'); // la URL cambia (?v=) cuando cambia la foto
    res.send(Buffer.from(foto.slice(foto.indexOf(',') + 1), 'base64'));
  }),
);

// PATCH /api/cuenta/clave — { actual, nueva }
const passwordSchema = z
  .object({
    actual: z.string().min(1, 'Requerido').max(72),
    nueva: z.string().min(8, 'Mínimo 8 caracteres').max(72, 'Máximo 72 caracteres'),
  })
  .strict();

router.patch(
  '/clave',
  sensitiveLimiter,
  asyncHandler(async (req, res) => {
    const data = passwordSchema.parse(req.body);
    try {
      await verifyPassword(req.user.id, data.actual);
    } catch {
      throw new HttpError(400, 'La contraseña actual no es correcta', { actual: 'La contraseña actual no es correcta' });
    }
    if (data.actual === data.nueva) throw new HttpError(400, 'La nueva contraseña debe ser distinta', { nueva: 'Debe ser distinta de la actual' });
    await query('UPDATE users SET password_hash = $1 WHERE id = $2', [await bcrypt.hash(data.nueva, 10), req.user.id]);
    res.status(204).end();
  }),
);

// POST /api/cuenta/baja — { password, confirmacion: "ELIMINAR", borrarCapturas }
// Se borran la cuenta, los comentarios, los avisos y las postulaciones. Las capturas quedan sin autor
// (anónimas) para no perder el registro; con borrarCapturas se borran las que nadie validó todavía.
// Las validadas se conservan siempre: son el conocimiento del especialista.
const deleteSchema = z
  .object({
    password: z.string().min(1, 'Requerido').max(72),
    confirmacion: z.literal('ELIMINAR', { errorMap: () => ({ message: 'Escribe ELIMINAR para confirmar' }) }),
    borrarCapturas: z.boolean().optional().default(false),
  })
  .strict();

router.post(
  '/baja',
  sensitiveLimiter,
  asyncHandler(async (req, res) => {
    // Un administrador no se borra a sí mismo: otro administrador debe quitarle el rol primero
    // (así nunca se pierde por error la cuenta que gestiona el sitio).
    if (req.user.role === 'admin') {
      throw new HttpError(409, 'Un administrador no puede darse de baja: pide a otro administrador que te quite el rol primero.');
    }
    const data = deleteSchema.parse(req.body);
    await verifyPassword(req.user.id, data.password);
    const imagenes = await withTransaction(async (client) => {
      let removed = [];
      if (data.borrarCapturas) {
        const { rows } = await client.query(
          `DELETE FROM capturas c WHERE c.autor_id = $1
              AND NOT EXISTS (SELECT 1 FROM validaciones v WHERE v.captura_id = c.id)
           RETURNING c.imagen`,
          [req.user.id],
        );
        removed = rows.map((r) => r.imagen).filter(Boolean);
      }
      await client.query('DELETE FROM users WHERE id = $1', [req.user.id]);
      return removed;
    });
    // Las fotos se borran después de confirmar (si algo falla, queda un archivo huérfano, no un registro sin foto)
    await Promise.all(imagenes.map((f) => unlink(path.join(CAPTURES_DIR, f)).catch(() => {})));
    console.log(JSON.stringify({ level: 'info', msg: 'cuenta_eliminada', userId: req.user.id, capturasBorradas: imagenes.length }));
    clearSessionCookie(res);
    res.status(204).end();
  }),
);

// ── Postular como especialista ─────────────────────────────────────────────
const applicationSchema = z
  .object({
    profesion: z.string().trim().min(2, 'Indica tu profesión').max(120),
    institucion: z.string().trim().max(160).optional().default(''),
    especialidad: z.string().trim().max(160).optional().default(''),
    experiencia_anios: z.coerce.number({ invalid_type_error: 'Indica los años' }).int('Solo años enteros').min(0, 'Indica los años (0 si recién empiezas)').max(60, 'Máximo 60 años'),
    motivacion: z.string().trim().min(30, 'Cuéntanos un poco más (mínimo 30 caracteres)').max(1000, 'Máximo 1000 caracteres'),
    enlace: z
      .string()
      .trim()
      .max(300)
      .regex(/^https?:\/\/\S+$/, 'Debe empezar con https://')
      .optional()
      .or(z.literal('').transform(() => undefined)),
  })
  .strict();

// POST /api/cuenta/postulacion — nueva postulación (una pendiente a la vez)
router.post(
  '/postulacion',
  asyncHandler(async (req, res) => {
    if (req.user.perfil === 'especialista') throw new HttpError(409, 'Ya tienes el perfil de especialista.');
    const data = applicationSchema.parse(req.body);
    let row;
    try {
      const { rows } = await query(
        `INSERT INTO postulaciones (usuario_id, profesion, institucion, especialidad, experiencia_anios, motivacion, enlace)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id, profesion, institucion, especialidad, experiencia_anios, motivacion, enlace, estado, respuesta, created_at, revisada_en`,
        [req.user.id, data.profesion, data.institucion, data.especialidad, data.experiencia_anios, data.motivacion, data.enlace ?? null],
      );
      row = rows[0];
    } catch (err) {
      if (err.code === '23505') throw new HttpError(409, 'Ya tienes una postulación pendiente de revisión.');
      throw err;
    }
    await notifyNewApplication(row.id, req.user);
    res.status(201).json({ postulacion: row });
  }),
);

// DELETE /api/cuenta/postulacion — retirar la postulación pendiente
router.delete(
  '/postulacion',
  asyncHandler(async (req, res) => {
    const { rowCount } = await query(
      "UPDATE postulaciones SET estado = 'retirada', revisada_en = now() WHERE usuario_id = $1 AND estado = 'pendiente'",
      [req.user.id],
    );
    if (!rowCount) throw new HttpError(404, 'No tienes una postulación pendiente.');
    res.status(204).end();
  }),
);

export default router;
