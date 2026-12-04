import { Section } from '../organisms';
import { MainLayout } from './MainLayout.jsx';
import './TraceabilityLayout.css';

/**
 * Plantilla de la página de trazabilidad (sin datos): cabecera + el anillo rodeado por los objetivos
 * (unos a la izquierda y otros a la derecha) + la bitácora en forma de libreta + matriz de requisitos + leyenda.
 * Escritorio: objetivos | anillo | objetivos · tableta y móvil: anillo arriba y los objetivos debajo.
 * `children` muestra estados de carga o error.
 */
export function TraceabilityLayout({ hero, ring, objectivesLeft, objectivesRight, log, matrix, legend, children }) {
  return (
    <MainLayout>
      {hero}
      <Section tone="alt" className="traz-layout">
        {children}
        {ring && (
          <div className="traz-layout__grid">
            <div className="traz-layout__ring">{ring}</div>
            <div className="traz-layout__left">{objectivesLeft}</div>
            <div className="traz-layout__right">{objectivesRight}</div>
          </div>
        )}
        {log && <div className="traz-layout__log">{log}</div>}
        {matrix && <div className="traz-layout__matrix">{matrix}</div>}
        {legend && <div className="traz-layout__legend">{legend}</div>}
      </Section>
    </MainLayout>
  );
}
