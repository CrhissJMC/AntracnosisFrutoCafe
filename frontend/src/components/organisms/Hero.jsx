import { useId } from 'react';
import { Button, Heading, Icon, Text } from '../atoms';
import { renderInline } from '../../lib/markdown.jsx';
import './Hero.css';

export const DEFAULT_HERO_IMAGE = '/img/frutos-cafe.webp';
// Fondo de la portada: foto desenfocada en lugar del color liso, como en las cabeceras de las páginas.
const HERO_BACKGROUND = '/img/encabezados/inicio.webp';

/**
 * Collage de la portada: la foto se ve a través de franjas redondeadas en diagonal
 * (un solo <image> recortado con un clipPath SVG), con detalles de color de acento.
 */
function HeroCollage({ image }) {
  const id = useId().replace(/:/g, '');
  const strips = [
    // x, y, ancho, alto de cada franja antes de girarla
    [70, 40, 150, 420],
    [235, -30, 150, 560],
    [400, 60, 150, 470],
  ];
  return (
    <svg className="hero__collage" viewBox="0 0 600 560" role="img" aria-label="Frutos de café sanos, maduros y con daños">
      <defs>
        <clipPath id={`strips-${id}`}>
          {strips.map(([x, y, w, h]) => (
            <rect key={x} x={x} y={y} width={w} height={h} rx={w / 2} transform={`rotate(38 ${x + w / 2} ${y + h / 2})`} />
          ))}
        </clipPath>
      </defs>
      <rect className="hero__shape" x="420" y="-120" width="130" height="330" rx="65" transform="rotate(38 485 45)" />
      <rect className="hero__shape" x="-80" y="300" width="120" height="300" rx="60" transform="rotate(38 -20 450)" />
      <image href={image} x="0" y="0" width="600" height="560" preserveAspectRatio="xMaxYMid slice" clipPath={`url(#strips-${id})`} />
      <circle className="hero__shape hero__shape--soft" cx="58" cy="96" r="18" />
      <circle className="hero__shape" cx="560" cy="440" r="14" />
      <circle className="hero__shape hero__shape--soft" cx="330" cy="545" r="10" />
    </svg>
  );
}

export function Hero({ label, title, description, image }) {
  const tags = String(label || '')
    .split('·')
    .map((t) => t.trim())
    .filter(Boolean);
  return (
    <section className="hero">
      <div className="hero__photo" style={{ backgroundImage: `url(${HERO_BACKGROUND})` }} aria-hidden="true" />
      <div className="hero__veil" aria-hidden="true" />
      <div className="container hero__grid">
        <HeroCollage image={image || DEFAULT_HERO_IMAGE} />
        <div className="hero__content">
          {tags.length > 0 && (
            <ul className="hero__tags" aria-label="Temas">
              {tags.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          )}
          <Heading as="h1" size="display">
            {renderInline(title, 'hero')}
          </Heading>
          <Text size="lg" className="hero__desc">
            {renderInline(description)}
          </Text>
          <div className="hero__actions">
            <Button to="/diagnostico">
              <Icon name="camera" size={16} /> Diagnosticar un fruto
            </Button>
            <Button to="/metodologia" variant="outline">
              Ver metodología <span aria-hidden="true">→</span>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Franja de cifras bajo la portada: una por línea «valor | texto» (editable en Ajustes). */
export function HeroStats({ text }) {
  const stats = String(text || '')
    .split('\n')
    .map((l) => l.split('|').map((p) => p.trim()))
    .filter(([v, t]) => v && t);
  if (!stats.length) return null;
  return (
    <section className="hero-stats" aria-label="El proyecto en cifras">
      <ul className="container hero-stats__list">
        {stats.map(([value, label]) => {
          const [, num = value, unit = ''] = value.match(/^([\d.,]+)\s*(.*)$/) || [];
          return (
            <li key={label} className="hero-stats__item">
              <span className="hero-stats__value">
                {num}
                {unit && <span className="hero-stats__unit">{unit}</span>}
              </span>
              <span className="hero-stats__label">{label}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
