import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { query } from '../db/pool.js';
import { asyncHandler, notFound, parseId } from '../lib/http.js';
import { SUS_ITEMS, susGrade, susScore } from '../lib/sus.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30, // varias personas pueden responder desde la misma red (p. ej., el wifi de la universidad)
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Ya enviaste varias respuestas seguidas. Inténtalo más tarde.' },
});

const answerSchema = z
  .object({
    participante: z.enum(['estudiante', 'docente', 'otro']),
    respuestas: z.array(z.number().int().min(1).max(5)).length(10),
    usoElSistema: z.literal(true, { errorMap: () => ({ message: 'Responde después de usar el sistema' }) }),
    comentario: z.string().trim().max(1000).optional().default(''),
    website: z.string().optional(), // campo trampa para bots
  })
  .strict();

// GET /api/encuesta/preguntas — las diez afirmaciones (público)
router.get('/preguntas', (req, res) => res.json({ preguntas: SUS_ITEMS }));

// POST /api/encuesta — una respuesta (pública; con sesión, guarda quién respondió)
router.post(
  '/',
  limiter,
  asyncHandler(async (req, res) => {
    const data = answerSchema.parse(req.body);
    if (data.website) return res.status(201).json({ ok: true });
    const puntaje = susScore(data.respuestas);
    await query('INSERT INTO encuesta_sus (participante, respuestas, puntaje, comentario, usuario_id) VALUES ($1, $2, $3, $4, $5)', [
      data.participante,
      data.respuestas,
      puntaje,
      data.comentario,
      req.user?.id ?? null,
    ]);
    res.status(201).json({ ok: true });
  }),
);

const round = (n, d = 1) => (n === null || n === undefined ? null : Math.round(Number(n) * 10 ** d) / 10 ** d);

// GET /api/encuesta/resultados — resumen y respuestas (administrador)
router.get(
  '/resultados',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { rows } = await query(
      `SELECT e.id, e.participante, e.respuestas, e.puntaje::float AS puntaje, e.comentario, e.created_at, u.name AS usuario
         FROM encuesta_sus e LEFT JOIN users u ON u.id = e.usuario_id
        ORDER BY e.created_at DESC, e.id DESC`,
    );
    const scores = rows.map((r) => r.puntaje);
    const n = scores.length;
    const mean = n ? scores.reduce((a, b) => a + b, 0) / n : null;
    const sd = n > 1 ? Math.sqrt(scores.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1)) : null;
    const byGroup = {};
    for (const r of rows) (byGroup[r.participante] ??= []).push(r.puntaje);
    res.json({
      resumen: {
        n,
        promedio: round(mean),
        desviacion: round(sd),
        minimo: n ? Math.min(...scores) : null,
        maximo: n ? Math.max(...scores) : null,
        sobre_68: scores.filter((s) => s >= 68).length,
        interpretacion: mean === null ? null : susGrade(mean),
        por_grupo: Object.fromEntries(Object.entries(byGroup).map(([g, s]) => [g, { n: s.length, promedio: round(s.reduce((a, b) => a + b, 0) / s.length) }])),
        por_item: SUS_ITEMS.map((texto, i) => ({ item: i + 1, texto, promedio: n ? round(rows.reduce((a, r) => a + r.respuestas[i], 0) / n, 2) : null })),
      },
      respuestas: rows.map((r) => ({ ...r, interpretacion: susGrade(r.puntaje) })),
    });
  }),
);

// DELETE /api/encuesta/:id — quitar una respuesta (p. ej., una de prueba)
router.delete(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { rowCount } = await query('DELETE FROM encuesta_sus WHERE id = $1', [parseId(req.params.id, 'Respuesta')]);
    if (!rowCount) throw notFound('Respuesta');
    res.status(204).end();
  }),
);

export default router;
