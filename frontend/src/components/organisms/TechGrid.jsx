import { Heading, Icon, Text, WeatherIcon } from '../atoms';
import { techLogos, techUse } from '../../lib/techLogos.js';
import { Grid, Section } from './Section.jsx';
import './TechGrid.css';

function Logo({ name, logo }) {
  if (logo === 'image') return <Icon name="image" size={26} label={name} />;
  if (logo === 'weather') return <WeatherIcon code={2} size={32} title={name} />;
  return (
    <svg viewBox="0 0 24 24" width="28" height="28" role="img" aria-label={logo.title}>
      <path d={logo.path} fill={`#${logo.hex}`} />
    </svg>
  );
}

/** Tecnologías y herramientas: el logo de cada una, su nombre, en qué se usó y el detalle. */
export function TechGridSection({ title, items, id, tone = 'default', min = 200 }) {
  return (
    <Section title={title} tone={tone} id={id}>
      <Grid min={min}>
        {items.map((i) => {
          const logos = techLogos(i.title);
          const use = techUse(i.title);
          return (
            <article key={i.id} className="tech-card">
              <div className="tech-card__logos">
                {logos.length > 0 ? (
                  logos.map((l) => (
                    <span key={l.name} className="tech-card__logo">
                      <Logo {...l} />
                    </span>
                  ))
                ) : (
                  <span className="tech-card__logo tech-card__logo--initial" aria-hidden="true">
                    {i.title.trim().charAt(0)}
                  </span>
                )}
              </div>
              <Heading as="h3" size="sm">
                {i.title}
              </Heading>
              {use && <p className="tech-card__use">{use}</p>}
              {i.body && (
                <Text size="sm" tone="muted">
                  {i.body}
                </Text>
              )}
            </article>
          );
        })}
      </Grid>
    </Section>
  );
}
