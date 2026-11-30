import { Router } from 'express';
import { z } from 'zod';
import { query, withTransaction } from '../db/pool.js';
import { asyncHandler, HttpError, notFound, parseId } from '../lib/http.js';
import { notifyApplicationDecision } from '../lib/notificaciones.js';
import { requireAdmin } from '../middleware/auth.js';
import { photoUrl } from '../lib/usuarios.js';

// Postulaciones a especialista (solo el administrador): revisarlas y ver quiénes validan hoy.
const router = Router();
router.use(requireAdmin);

const ESTADOS = ['pendiente', 'aprobada', 'rechazada', 'retirada'];

// GET /api/admin/postulaciones?estado=pendiente — postulaciones, conteo por estado y especialistas activos
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const estado = z.enum([...ESTADOS, 'todas']).catch('pendiente').parse(req.query.estado ?? 'pendiente');
    const [list, counts, especialistas] = await Promise.all([
      query(
        `SELECT p.id, p.profesion, p.institucion, p.especialidad, p.experiencia_anios, p.motivacion, p.enlace,
                p.estado, p.respuesta, p.created_at, p.revisada_en, r.name AS revisor,
                u.id AS usuario_id, u.name, u.email, u.perfil, u.ubicacion, u.bio, u.foto_en, u.created_at AS registrado,
                (SELECT count(*)::int FROM capturas c WHERE c.autor_id = u.id) AS capturas
           FROM postulaciones p
           JOIN users u ON u.id = p.usuario_id
           LEFT JOIN users r ON r.id = p.revisor_id
          WHERE $1 = 'todas' OR p.estado = $1
          ORDER BY (p.estado = 'pendiente') DESC, p.created_at DESC, p.id DESC
          LIMIT 200`,
        [estado],
      ),
      query('SELECT estado, count(*)::int AS n FROM postulaciones GROUP BY estado'),
      query(
        `SELECT u.id, u.name, u.email, u.ubicacion, u.bio, u.foto_en,
                count(v.id)::int AS validaciones, max(v.created_at) AS ultima_validacion,
                (SELECT p.profesion FROM postulaciones p WHERE p.usuario_id = u.id AND p.estado = 'aprobada'
                  ORDER BY p.revisada_en DESC LIMIT 1) AS profesion
           FROM users u
           LEFT JOIN validaciones v ON v.validador_id = u.id
          WHERE u.perfil = 'especialista'
          GROUP BY u.id
          ORDER BY validaciones DESC, u.name`,
      ),
    ]);
    const conteo = Object.fromEntries(ESTADOS.map((e) => [e, 0]));
    for (const r of counts.rows) conteo[r.estado] = r.n;
    const withPhoto = ({ foto_en, ...r }) => ({ ...r, foto: photoUrl({ id: r.usuario_id ?? r.id, foto_en }) });
    res.json({ postulaciones: list.rows.map(withPhoto), conteo, especialistas: especialistas.rows.map(withPhoto) });
  }),
);

// PATCH /api/admin/postulaciones/:id — { decision: 'aprobada' | 'rechazada', respuesta }
// Al aprobar, el perfil de la persona pasa a «especialista» en la misma transacción.
const decisionSchema = z
  .object({
    decision: z.enum(['aprobada', 'rechazada']),
    respuesta: z.string().trim().max(500, 'Máximo 500 caracteres').optional().default(''),
  })
  .strict()
  .refine((d) => d.decision === 'aprobada' || d.respuesta.length >= 10, {
    message: 'Explica brevemente el motivo del rechazo',
    path: ['respuesta'],
  });

router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'Postulación');
    const data = decisionSchema.parse(req.body);
    const usuarioId = await withTransaction(async (client) => {
      const { rows } = await client.query('SELECT usuario_id, estado FROM postulaciones WHERE id = $1 FOR UPDATE', [id]);
      if (!rows[0]) throw notFound('Postulación');
      if (rows[0].estado !== 'pendiente') throw new HttpError(409, `Esta postulación ya está ${rows[0].estado}.`);
      await client.query(
        'UPDATE postulaciones SET estado = $1, respuesta = $2, revisor_id = $3, revisada_en = now() WHERE id = $4',
        [data.decision, data.respuesta, req.user.id, id],
      );
      if (data.decision === 'aprobada') {
        await client.query("UPDATE users SET perfil = 'especialista' WHERE id = $1", [rows[0].usuario_id]);
      }
      return rows[0].usuario_id;
    });
    await notifyApplicationDecision(usuarioId, data.decision === 'aprobada');
    res.json({ ok: true, estado: data.decision });
  }),
);

export default router;
