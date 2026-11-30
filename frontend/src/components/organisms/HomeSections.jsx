import { Button, Eyebrow, Heading, Icon, Text } from '../atoms';
import { renderInline, renderMarkdown } from '../../lib/markdown.jsx';
import { CardGridSection, ListColumnsSection, StepsSection } from './ContentSections.jsx';
import { DEFAULT_HERO_IMAGE } from './Hero.jsx';
import { Section } from './Section.jsx';
import './HomeSections.css';

const lines = (text) =>
  String(text || '')
    .split('\n')
    .map((l) => l.replace(/^[-*]\s*/, '').trim())
    .filter(Boolean);

/** «¿Qué es?»: texto, puntos clave con check y la foto recortada en los frutos dañados. */
export function WhatIsSection({ text, points, image }) {
  const items = lines(points);
  return (
    <Section className="what-is">
      <div className="what-is__grid">
        <div className="what-is__body">
          <Eyebrow>¿Qué es?</Eyebrow>
          <Heading size="xl">
            Conoce la <em>antracnosis</em> del café
          </Heading>
          <div className="what-is__text">{renderMarkdown(text)}</div>
          {items.length > 0 && (
            <ul className="what-is__points">
              {items.map((p) => (
                <li key={p}>
                  <Icon name="check" size={16} /> {renderInline(p)}
                </li>
              ))}
            </ul>
          )}
          <div className="what-is__actions">
            <Button to="/blog">Leer las fichas</Button>
            <Button to="/nosotros" variant="outline">
              Sobre el proyecto
            </Button>
          </div>
        </div>
        <figure className="what-is__media">
          <img src={image || DEFAULT_HERO_IMAGE} alt="Frutos de café en distintos estados, con hojas manchadas y frutos secos dañados" loading="lazy" />
        </figure>
      </div>
    </Section>
  );
}

// Destellos que caen sobre los frutos (posiciones fijas: se calculan una vez, no en cada render).
// Más densos al centro, como una lluvia de luz sobre el «brindis».
const SPARKS = Array.from({ length: 70 }, (_, i) => {
  const r = (n) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1; // pseudoaleatorio estable
  const spread = (r(1) + r(2) + r(3)) / 3; // campana: más destellos al centro
  return {
    left: `${(spread * 100).toFixed(1)}%`,
    size: `${(1 + r(4) * 2.2).toFixed(1)}px`,
    duration: `${(4 + r(5) * 5).toFixed(1)}s`,
    delay: `-${(r(6) * 9).toFixed(1)}s`,
    opacity: (0.35 + r(7) * 0.6).toFixed(2),
  };
});

/**
 * Franja oscura con el «brindis» de dos frutos (inspirada en la animación de las dos copas de la plantilla):
 * un fruto sano y uno con antracnosis se acercan, chocan y se separan en bucle, bajo una lluvia de destellos.
 * Solo CSS; con «reducir movimiento» los frutos quedan quietos.
 */
export function DiagnosisBand() {
  return (
    <section className="dx-band">
      <div className="dx-band__sparks" aria-hidden="true">
        {SPARKS.map((p, i) => (
          <span
            key={i}
            style={{ left: p.left, width: p.size, height: p.size, animationDuration: p.duration, animationDelay: p.delay, opacity: p.opacity }}
          />
        ))}
      </div>
      <div className="container dx-band__inner">
        <Eyebrow tone="inverse">Diagnóstico con fotos</Eyebrow>
        <Heading size="xl" tone="inverse">
          ¿Sano <em>o</em> con antracnosis?
        </Heading>
        <Text tone="inverse-muted" className="dx-band__desc">
          Toma la foto de un solo fruto con luz de día. El modelo responde sano, revisar o antracnosis, te dice qué hacer y un especialista
          puede validar el caso.
        </Text>

        <div className="dx-toast" role="img" aria-label="Un fruto de café sano y uno con antracnosis que chocan como en un brindis">
          <figure className="dx-toast__fruit dx-toast__fruit--left">
            <img src="/img/fruto-sano.webp" alt="" width="208" height="289" />
            <figcaption>
              <span className="dx-toast__dot dx-toast__dot--sano" /> Sano
            </figcaption>
          </figure>
          <span className="dx-toast__clink" aria-hidden="true" />
          <figure className="dx-toast__fruit dx-toast__fruit--right">
            <img src="/img/fruto-antracnosis.webp" alt="" width="212" height="251" />
            <figcaption>
              <span className="dx-toast__dot dx-toast__dot--antracnosis" /> Antracnosis
            </figcaption>
          </figure>
        </div>

        <div className="dx-band__actions">
          <Button to="/diagnostico">
            <Icon name="camera" size={16} /> Diagnosticar un fruto
          </Button>
          <Button to="/ayuda" variant="outline-light">
            Cómo tomar la foto
          </Button>
        </div>
      </div>
    </section>
  );
}

// Las secciones de Inicio son las secciones genéricas con su título y estilo.
export const SymptomsSection = ({ items }) => <CardGridSection title="Síntomas en el fruto" tone="alt" id="sintomas" items={items} />;
export const CycleSection = ({ items }) => <StepsSection title="Ciclo de la enfermedad" id="ciclo" items={items} />;
export const ManagementSection = ({ items }) => <ListColumnsSection title="Manejo integrado" id="manejo" items={items} />;
