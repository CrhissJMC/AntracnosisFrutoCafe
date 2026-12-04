import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { asyncHandler, HttpError } from '../lib/http.js';
import { currentClimate, weatherNow } from '../lib/clima.js';

// Clima y riesgo de antracnosis (público: son datos meteorológicos de la zona, no de los usuarios).
const router = Router();

// GET /api/clima — finca: últimos 7 días, pronóstico de 7 días y nivel de riesgo (tablero y detalle de capturas)
router.get(
  '/',
  asyncHandler(async (req, res) => {
    res.json(await currentClimate());
  }),
);

// GET /api/clima/ahora?lat=&lon= — clima actual, 7 días y riesgo donde está el usuario (con su permiso);
// sin coordenadas, los de la finca. Las coordenadas se redondean a unos 1 km y no se guardan.
const nowLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Demasiadas consultas del clima seguidas. Espera un minuto.' },
});
const coordsSchema = z
  .object({
    lat: z.coerce.number().min(-90).max(90).optional(),
    lon: z.coerce.number().min(-180).max(180).optional(),
  })
  .refine((q) => (q.lat === undefined) === (q.lon === undefined), { message: 'Ubicación incompleta' });

router.get(
  '/ahora',
  nowLimiter,
  asyncHandler(async (req, res) => {
    const q = coordsSchema.parse(req.query);
    try {
      res.json(await weatherNow(q.lat === undefined ? null : { lat: q.lat, lon: q.lon }));
    } catch (err) {
      console.log(JSON.stringify({ level: 'info', msg: 'clima_ahora_sin_conexion', error: err.message }));
      throw new HttpError(503, 'No se pudo consultar el clima en este momento. Inténtalo más tarde.');
    }
  }),
);

export default router;
