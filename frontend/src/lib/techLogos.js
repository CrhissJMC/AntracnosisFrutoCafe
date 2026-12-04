import {
  siCloudflare, siDocker, siExpress, siFastapi, siGit, siGithub, siKeras, siNginx, siNodedotjs,
  siNumpy, siNvidia, siPostgresql, siPython, siReact, siTensorflow, siVite,
} from 'simple-icons';

/**
 * Logos de las tecnologías (Simple Icons, licencia CC0) según cada nombre del título («React · Vite»).
 * Pillow no tiene logo oficial y Open-Meteo usa el ícono del clima del sitio.
 */
const LOGOS = {
  python: siPython,
  tensorflow: siTensorflow,
  keras: siKeras,
  docker: siDocker,
  cuda: siNvidia,
  numpy: siNumpy,
  pillow: 'image',
  fastapi: siFastapi,
  react: siReact,
  vite: siVite,
  'node.js': siNodedotjs,
  express: siExpress,
  postgresql: siPostgresql,
  nginx: siNginx,
  'cloudflare tunnel': siCloudflare,
  cloudflare: siCloudflare,
  git: siGit,
  github: siGithub,
  'open-meteo': 'weather',
};

/** En qué se usó cada herramienta, en pocas palabras (según el título de la tarjeta). */
const USES = {
  python: 'Lenguaje del modelo',
  'tensorflow · keras': 'Red neuronal (CNN)',
  'docker · cuda': 'Entrenamiento con GPU',
  numpy: 'Métricas y depuración',
  pillow: 'Procesamiento de fotos',
  fastapi: 'Servicio del modelo',
  'react · vite': 'Interfaz web',
  'node.js · express': 'API del sitio',
  postgresql: 'Base de datos',
  docker: 'Despliegue en contenedores',
  nginx: 'Servidor web',
  'cloudflare tunnel': 'Acceso público HTTPS',
  'git · github': 'Control de versiones',
  'open-meteo': 'Datos del clima',
};

const norm = (s) => String(s ?? '').trim().toLowerCase().replace(/\s*·\s*/g, ' · ');

/** Logos de un título: uno por cada nombre separado por «·» (los que no se reconocen se omiten). */
export function techLogos(title) {
  return norm(title)
    .split(' · ')
    .map((name) => ({ name, logo: LOGOS[name] }))
    .filter((l) => l.logo);
}

export const techUse = (title) => USES[norm(title)];
