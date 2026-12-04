import { Section } from '../organisms';
import { MainLayout } from './MainLayout.jsx';
import './TraceabilityLayout.css';

/**
 * Plantilla de la página de trazabilidad (sin datos), simétrica alrededor del anillo:
 * el objetivo general arriba, dos objetivos específicos a cada lado y el último debajo;
 * luego la bitácora en forma de libreta, la matriz de requisitos y la leyenda.
 * Tableta y móvil: objetivo general, anillo y los objetivos en orden. `children` muestra carga o error.
 */
export function TraceabilityLayout({ hero, general, ring, left, right, bottom, log, matrix, legend, children }) {
  return (
    <MainLayout>
      {hero}
      <Section tone="alt" className="traz-layout">
        {children}
        {ring && (
          <div className="traz-layout__grid">
            <div className="traz-layout__general">{general}</div>
            <div className="traz-layout__ring">{ring}</div>
            <div className="traz-layout__left">{left}</div>
            <div className="traz-layout__right">{right}</div>
            <div className="traz-layout__bottom">{bottom}</div>
          </div>
        )}
        {log && <div className="traz-layout__log">{log}</div>}
        {matrix && <div className="traz-layout__matrix">{matrix}</div>}
        {legend && <div className="traz-layout__legend">{legend}</div>}
      </Section>
    </MainLayout>
  );
}
