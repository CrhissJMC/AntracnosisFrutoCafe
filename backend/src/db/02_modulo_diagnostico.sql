-- =============================================================================
--  Módulo de diagnóstico (informe, 4.2.3 y Anexo 4). Se ejecuta después de
--  schema.sql en cada arranque de la API y no duplica nada.
--
--  Cambios respecto al Anexo 4 (decisiones del equipo, 15/11/2026):
--   - La validación es de la captura (el fruto), no de cada diagnóstico: con «comparar
--     ambos» una foto tiene dos diagnósticos, pero el fruto tiene una sola clase real.
--   - Las validaciones son un historial: nunca se editan ni se reemplazan. Vale la
--     más reciente, y cada una guarda quién la hizo y con qué perfil (especialista o
--     administrador). Solo pueden validar esos dos perfiles: lo verifica la API y
--     además un disparador de la base de datos.
--   - Hay una versión activa por arquitectura (EfficientNet-B0 y MobileNetV2), porque
--     el sitio permite elegir el modelo o comparar ambos.
--   - No se registran parcelas: la captura guarda la foto, la fecha, el autor y, si se
--     autoriza, la ubicación; el tablero muestra la incidencia por periodo.
-- =============================================================================

-- Perfil del módulo (lo asigna solo el administrador) -----------------------
ALTER TABLE users ADD COLUMN IF NOT EXISTS perfil VARCHAR(12)
  CHECK (perfil IN ('productor', 'especialista'));
-- El perfil «propietario» se quitó: veía todas las capturas sin estar vinculado a ninguna finca.
UPDATE users SET perfil = 'productor' WHERE perfil = 'propietario';
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_perfil_check;
ALTER TABLE users ADD CONSTRAINT users_perfil_check CHECK (perfil IN ('productor', 'especialista'));
-- Toda cuenta es productor salvo que el administrador le asigne otro perfil (antes había «sin perfil»,
-- que hacía lo mismo que productor).
UPDATE users SET perfil = 'productor' WHERE perfil IS NULL;
ALTER TABLE users ALTER COLUMN perfil SET DEFAULT 'productor', ALTER COLUMN perfil SET NOT NULL;

-- Fichas de manejo del blog vinculadas a un resultado (RF07) -----------------
ALTER TABLE articles ADD COLUMN IF NOT EXISTS clase_relacionada VARCHAR(12)
  CHECK (clase_relacionada IN ('sano', 'revisar', 'antracnosis'));
CREATE INDEX IF NOT EXISTS articles_clase_idx ON articles (clase_relacionada)
  WHERE clase_relacionada IS NOT NULL;

-- Clima diario de la finca (Open-Meteo, sin sensores) -------------------------
--   Caché de datos meteorológicos estimados para la ubicación configurada en el panel. Si cambia la
--   ubicación, se vacía. «pronostico» marca los días futuros (se reemplazan al actualizar).
CREATE TABLE IF NOT EXISTS clima_diario (
  fecha          DATE         PRIMARY KEY,
  temp_media     NUMERIC(4,1),
  hr_media       NUMERIC(4,1) CHECK (hr_media BETWEEN 0 AND 100),
  lluvia_mm      NUMERIC(6,1) CHECK (lluvia_mm >= 0),
  pronostico     BOOLEAN      NOT NULL DEFAULT FALSE,
  ubicacion      VARCHAR(40)  NOT NULL,
  actualizado_en TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Notificaciones dentro del sitio --------------------------------------------
--   caso_revisar     : al especialista, cuando una captura queda en «revisar» o los modelos no coinciden
--   caso_en_revision : al autor de esa captura, para que sepa que un especialista la revisará
--   validacion       : al autor, cuando un especialista o el administrador valida su captura
CREATE TABLE IF NOT EXISTS notificaciones (
  id         SERIAL       PRIMARY KEY,
  usuario_id INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tipo       VARCHAR(20)  NOT NULL CHECK (tipo IN ('caso_revisar', 'caso_en_revision', 'validacion')),
  captura_id INTEGER      REFERENCES capturas(id) ON DELETE CASCADE,
  mensaje    VARCHAR(300) NOT NULL,
  leida      BOOLEAN      NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS notificaciones_usuario_idx ON notificaciones (usuario_id, leida, created_at DESC);

-- Cargas de contenido que se aplican una sola vez (p. ej. las fichas de manejo):
-- si el administrador borra o edita lo cargado, no vuelve a aparecer al reiniciar.
CREATE TABLE IF NOT EXISTS migraciones_aplicadas (
  nombre      VARCHAR(80) PRIMARY KEY,
  aplicada_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Versiones del modelo (RF09, RNF08) -----------------------------------------
--   p < umbral_inferior -> 'sano'; p >= umbral_superior -> 'antracnosis'; entre ambos -> 'revisar'
CREATE TABLE IF NOT EXISTS modelo_versiones (
  id                    SERIAL PRIMARY KEY,
  modelo                VARCHAR(20)  NOT NULL CHECK (modelo IN ('efficientnet_b0', 'mobilenet_v2')),
  version               VARCHAR(40)  NOT NULL CHECK (length(trim(version)) > 0),
  archivo               VARCHAR(255) NOT NULL,              -- p. ej. ml/modelos/efficientnet_b0.keras
  umbral_inferior       NUMERIC(4,3) NOT NULL,
  umbral_superior       NUMERIC(4,3) NOT NULL,
  auc                   NUMERIC(5,4) CHECK (auc BETWEEN 0 AND 1),
  recall_antracnosis    NUMERIC(5,4) CHECK (recall_antracnosis BETWEEN 0 AND 1),
  precision_antracnosis NUMERIC(5,4) CHECK (precision_antracnosis BETWEEN 0 AND 1),
  f1_antracnosis        NUMERIC(5,4) CHECK (f1_antracnosis BETWEEN 0 AND 1),
  num_imagenes          INTEGER      CHECK (num_imagenes > 0),  -- imágenes de entrenamiento
  entrenado_en          TIMESTAMPTZ,
  notas                 VARCHAR(1000) NOT NULL DEFAULT '',
  activo                BOOLEAN      NOT NULL DEFAULT FALSE,
  created_at            TIMESTAMPTZ  NOT NULL DEFAULT now(),
  UNIQUE (modelo, version),
  CHECK (umbral_inferior > 0 AND umbral_inferior < umbral_superior AND umbral_superior < 1)
);
-- Una sola versión activa por arquitectura
CREATE UNIQUE INDEX IF NOT EXISTS modelo_versiones_activo_uq ON modelo_versiones (modelo) WHERE activo;

-- Capturas y diagnósticos (RF05) ---------------------------------------------
CREATE TABLE IF NOT EXISTS capturas (
  id         SERIAL PRIMARY KEY,
  autor_id   INTEGER      REFERENCES users(id) ON DELETE SET NULL,
  imagen     VARCHAR(255) NOT NULL UNIQUE,                  -- nombre del archivo en el volumen de capturas
  latitud    NUMERIC(9,6) CHECK (latitud BETWEEN -90 AND 90),
  longitud   NUMERIC(9,6) CHECK (longitud BETWEEN -180 AND 180),
  tomada_en  TIMESTAMPTZ  NOT NULL DEFAULT now(),
  CHECK ((latitud IS NULL) = (longitud IS NULL))
);
CREATE INDEX IF NOT EXISTS capturas_tomada_idx ON capturas (tomada_en DESC);
CREATE INDEX IF NOT EXISTS capturas_autor_idx  ON capturas (autor_id);

-- Condiciones del lugar que indica el productor al tomar la foto (variables de influencia), todas opcionales:
-- no todos las conocen con exactitud. No entran al modelo de la foto; quedan registradas para el análisis.
ALTER TABLE capturas ADD COLUMN IF NOT EXISTS altitud_m        INTEGER      CHECK (altitud_m BETWEEN 0 AND 5000);
ALTER TABLE capturas ADD COLUMN IF NOT EXISTS humedad_pct      NUMERIC(4,1) CHECK (humedad_pct BETWEEN 0 AND 100);
ALTER TABLE capturas ADD COLUMN IF NOT EXISTS temperatura_c    NUMERIC(4,1) CHECK (temperatura_c BETWEEN -5 AND 45);
ALTER TABLE capturas ADD COLUMN IF NOT EXISTS precipitacion_mm NUMERIC(6,1) CHECK (precipitacion_mm BETWEEN 0 AND 500);
-- Resultado combinado (03/12/2026): al comparar ambos modelos, promedio de sus probabilidades con umbrales 0,10 y 0,70.
-- Se guarda con la captura (con sus umbrales) y es el resultado vigente mientras no haya validación. Vacío si se usó un solo modelo.
ALTER TABLE capturas ADD COLUMN IF NOT EXISTS prob_combinada      NUMERIC(5,4) CHECK (prob_combinada BETWEEN 0 AND 1);
ALTER TABLE capturas ADD COLUMN IF NOT EXISTS resultado_combinado VARCHAR(12)  CHECK (resultado_combinado IN ('sano', 'revisar', 'antracnosis'));
ALTER TABLE capturas ADD COLUMN IF NOT EXISTS umbrales_combinado  NUMERIC(3,2)[] CHECK (umbrales_combinado IS NULL OR array_length(umbrales_combinado, 1) = 2);

-- Bases creadas cuando había parcelas: se quitan (primero las vistas que las usan).
DROP VIEW IF EXISTS v_dataset_reentrenamiento, v_incidencia_mensual, v_diagnostico_final, v_validacion_vigente CASCADE;
ALTER TABLE capturas DROP COLUMN IF EXISTS parcela_id;
DROP TABLE IF EXISTS parcelas;

CREATE TABLE IF NOT EXISTS diagnosticos (
  id               SERIAL PRIMARY KEY,
  captura_id       INTEGER      NOT NULL REFERENCES capturas(id) ON DELETE CASCADE,
  modelo_id        INTEGER      NOT NULL REFERENCES modelo_versiones(id),
  prob_antracnosis NUMERIC(5,4) NOT NULL CHECK (prob_antracnosis BETWEEN 0 AND 1),
  resultado        VARCHAR(12)  NOT NULL CHECK (resultado IN ('sano', 'revisar', 'antracnosis')),
  tiempo_ms        INTEGER      NOT NULL CHECK (tiempo_ms >= 0),
  created_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
  UNIQUE (captura_id, modelo_id)
);
CREATE INDEX IF NOT EXISTS diagnosticos_modelo_idx    ON diagnosticos (modelo_id);
CREATE INDEX IF NOT EXISTS diagnosticos_resultado_idx ON diagnosticos (resultado);

-- Validaciones (RF06): historial; vale la más reciente ----------------------
-- 'otro_dano' permite registrar daños que no son antracnosis (p. ej., broca)
CREATE TABLE IF NOT EXISTS validaciones (
  id               SERIAL PRIMARY KEY,
  captura_id       INTEGER       NOT NULL REFERENCES capturas(id) ON DELETE CASCADE,
  validador_id     INTEGER       REFERENCES users(id) ON DELETE SET NULL,
  validador_nombre VARCHAR(100)  NOT NULL,                  -- se conserva si el usuario se borra
  perfil_validador VARCHAR(12)   NOT NULL CHECK (perfil_validador IN ('especialista', 'admin')),
  clase_confirmada VARCHAR(12)   NOT NULL CHECK (clase_confirmada IN ('sano', 'antracnosis', 'otro_dano')),
  comentario       VARCHAR(2000) NOT NULL DEFAULT '',
  created_at       TIMESTAMPTZ   NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS validaciones_captura_idx ON validaciones (captura_id, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS validaciones_validador_idx ON validaciones (validador_id);

-- Solo un especialista o un administrador puede validar, y con su perfil real.
CREATE OR REPLACE FUNCTION validaciones_verificar_perfil() RETURNS trigger AS $$
DECLARE
  u RECORD;
BEGIN
  SELECT role, perfil, name INTO u FROM users WHERE id = NEW.validador_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'El validador no existe' USING ERRCODE = 'check_violation';
  END IF;
  -- COALESCE: con perfil NULL la comparación daría NULL y el IF no rechazaría.
  IF NOT COALESCE((NEW.perfil_validador = 'admin' AND u.role = 'admin')
               OR (NEW.perfil_validador = 'especialista' AND u.perfil = 'especialista'), FALSE) THEN
    RAISE EXCEPTION 'Solo un especialista o un administrador puede validar un diagnóstico' USING ERRCODE = 'check_violation';
  END IF;
  NEW.validador_nombre := u.name;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS validaciones_verificar_perfil ON validaciones;
CREATE TRIGGER validaciones_verificar_perfil BEFORE INSERT ON validaciones
  FOR EACH ROW EXECUTE FUNCTION validaciones_verificar_perfil();

-- Las validaciones no se editan: una corrección es una validación nueva.
-- Única excepción: al borrar la cuenta del validador, la base de datos deja validador_id en NULL
-- (el nombre se conserva en validador_nombre).
CREATE OR REPLACE FUNCTION validaciones_sin_cambios() RETURNS trigger AS $$
BEGIN
  IF NEW.validador_id IS NULL AND OLD.validador_id IS NOT NULL
     AND (to_jsonb(NEW) - 'validador_id') = (to_jsonb(OLD) - 'validador_id') THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'Las validaciones no se modifican: registra una nueva' USING ERRCODE = 'check_violation';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS validaciones_sin_cambios ON validaciones;
CREATE TRIGGER validaciones_sin_cambios BEFORE UPDATE ON validaciones
  FOR EACH ROW EXECUTE FUNCTION validaciones_sin_cambios();

-- Vistas (se recrean en cada arranque; ya se quitaron arriba) -----------------

-- Validación vigente de cada captura: la más reciente.
CREATE VIEW v_validacion_vigente AS
SELECT DISTINCT ON (captura_id)
       captura_id, id AS validacion_id, clase_confirmada, perfil_validador, validador_id, validador_nombre,
       comentario, created_at AS validada_en
FROM validaciones
ORDER BY captura_id, created_at DESC, id DESC;

-- Estado de cada captura: la clase validada prevalece sobre el resultado del modelo.
-- Si se compararon ambos modelos, se toma el primer diagnóstico registrado.
CREATE VIEW v_diagnostico_final AS
SELECT DISTINCT ON (c.id)
       c.id AS captura_id, c.autor_id, c.tomada_en,
       d.id AS diagnostico_id, d.modelo_id,
       COALESCE(c.prob_combinada, d.prob_antracnosis) AS prob_antracnosis,
       COALESCE(c.resultado_combinado, d.resultado) AS resultado,
       v.clase_confirmada, v.perfil_validador, v.validador_nombre, v.validada_en,
       COALESCE(v.clase_confirmada, c.resultado_combinado, d.resultado) AS clase_final,
       (v.validacion_id IS NOT NULL) AS validado
FROM capturas c
JOIN diagnosticos d ON d.captura_id = c.id
LEFT JOIN v_validacion_vigente v ON v.captura_id = c.id
ORDER BY c.id, d.id;

-- Tablero de incidencia por mes (RF08)
CREATE VIEW v_incidencia_mensual AS
SELECT date_trunc('month', f.tomada_en)::date AS mes,
       COUNT(*) AS total_capturas,
       COUNT(*) FILTER (WHERE f.clase_final = 'antracnosis') AS antracnosis,
       COUNT(*) FILTER (WHERE f.clase_final = 'revisar')     AS por_revisar,
       COUNT(*) FILTER (WHERE f.validado)                    AS validadas,
       ROUND(100.0 * COUNT(*) FILTER (WHERE f.clase_final = 'antracnosis') / COUNT(*), 1) AS incidencia_pct
FROM v_diagnostico_final f
GROUP BY date_trunc('month', f.tomada_en);

-- Imágenes validadas para reentrenar (RF09): solo sano y antracnosis.
CREATE VIEW v_dataset_reentrenamiento AS
SELECT c.id AS captura_id, c.imagen, v.clase_confirmada AS clase, v.perfil_validador, v.validador_nombre, v.validada_en
FROM capturas c
JOIN v_validacion_vigente v ON v.captura_id = c.id
WHERE v.clase_confirmada IN ('sano', 'antracnosis');

-- Encuesta de usabilidad SUS (objetivo 5, Anexo 4) -----------------------------
-- Diez respuestas de 1 a 5; el puntaje (0 a 100) lo calcula la API con la fórmula de Brooke (1996).
CREATE TABLE IF NOT EXISTS encuesta_sus (
  id            SERIAL PRIMARY KEY,
  participante  VARCHAR(12)   NOT NULL CHECK (participante IN ('estudiante', 'docente', 'otro')),
  respuestas    SMALLINT[]    NOT NULL CHECK (array_length(respuestas, 1) = 10 AND 1 <= ALL (respuestas) AND 5 >= ALL (respuestas)),
  puntaje       NUMERIC(5,1)  NOT NULL CHECK (puntaje BETWEEN 0 AND 100),
  comentario    VARCHAR(1000) NOT NULL DEFAULT '',
  usuario_id    INTEGER       REFERENCES users(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ   NOT NULL DEFAULT now()
);

-- Gestión del perfil propio -----------------------------------------------------
-- Cada usuario ve y edita sus datos, cambia su foto y su contraseña, y puede darse de baja.
-- La foto se guarda como data URL JPEG (el navegador la reduce a 400 px) y se sirve aparte,
-- para no cargarla en cada petición.
ALTER TABLE users ADD COLUMN IF NOT EXISTS bio        VARCHAR(280);
ALTER TABLE users ADD COLUMN IF NOT EXISTS ubicacion  VARCHAR(120);
ALTER TABLE users ADD COLUMN IF NOT EXISTS foto       TEXT CHECK (foto IS NULL OR (foto LIKE 'data:image/jpeg;base64,%' AND length(foto) <= 400000));
ALTER TABLE users ADD COLUMN IF NOT EXISTS foto_en    TIMESTAMPTZ;

-- Postulaciones para ser especialista ----------------------------------------------
-- Una persona registrada postula con su formación y experiencia; el administrador la revisa
-- y, si la aprueba, su perfil pasa a «especialista» (puede validar las capturas).
CREATE TABLE IF NOT EXISTS postulaciones (
  id                SERIAL        PRIMARY KEY,
  usuario_id        INTEGER       NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  profesion         VARCHAR(120)  NOT NULL CHECK (length(trim(profesion)) > 1),
  institucion       VARCHAR(160)  NOT NULL DEFAULT '',
  especialidad      VARCHAR(160)  NOT NULL DEFAULT '',
  experiencia_anios SMALLINT      NOT NULL CHECK (experiencia_anios BETWEEN 0 AND 60),
  motivacion        VARCHAR(1000) NOT NULL CHECK (length(trim(motivacion)) >= 30),
  enlace            VARCHAR(300)  CHECK (enlace IS NULL OR enlace ~ '^https?://'),
  estado            VARCHAR(10)   NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'aprobada', 'rechazada', 'retirada')),
  respuesta         VARCHAR(500)  NOT NULL DEFAULT '',
  revisor_id        INTEGER       REFERENCES users(id) ON DELETE SET NULL,
  created_at        TIMESTAMPTZ   NOT NULL DEFAULT now(),
  revisada_en       TIMESTAMPTZ
);
-- Una sola postulación pendiente por persona
CREATE UNIQUE INDEX IF NOT EXISTS postulaciones_pendiente_uq ON postulaciones (usuario_id) WHERE estado = 'pendiente';
CREATE INDEX IF NOT EXISTS postulaciones_estado_idx ON postulaciones (estado, created_at DESC);

-- Avisos de las postulaciones: al administrador cuando llega una y al postulante con la respuesta
ALTER TABLE notificaciones DROP CONSTRAINT IF EXISTS notificaciones_tipo_check;
ALTER TABLE notificaciones ADD CONSTRAINT notificaciones_tipo_check
  CHECK (tipo IN ('caso_revisar', 'caso_en_revision', 'validacion', 'postulacion', 'postulacion_resp'));
