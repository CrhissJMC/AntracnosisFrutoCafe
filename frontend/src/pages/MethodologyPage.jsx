import { Callout } from '../components/molecules';
import { CardGridSection, ListColumnsSection, PageHero, ShowcaseSection, StepsSection, TechGridSection } from '../components/organisms';
import { MainLayout } from '../components/templates';
import { useSite } from '../context/SiteContext.jsx';
import { useScreenJump } from '../hooks/useScreenJump.js';
import { HEALTH_COLORS } from '../lib/traceability.js';

const RECALL_GOAL = 85;

/** Tarjeta de una clase: foto de la ficha, color del semáforo, criterio visual y «qué hacer» (texto «criterio. Acción: …»). */
function classCard(item, i) {
  const kind = /sano/i.test(item.title) ? 'sano' : /revisar/i.test(item.title) ? 'revisar' : 'antracnosis';
  const look = {
    sano: { light: 'Semáforo verde', prob: 'Probabilidad baja', color: HEALTH_COLORS[0] },
    revisar: { light: 'Semáforo ámbar', prob: 'Probabilidad intermedia', color: HEALTH_COLORS[1] },
    antracnosis: { light: 'Semáforo rojo', prob: 'Probabilidad alta', color: HEALTH_COLORS[2] },
  }[kind];
  const [criterion, action] = item.body.split(/\s*Acción:\s*/i);
  return {
    media: { src: `/img/fichas/fruto-${kind}.jpg`, alt: item.title },
    title: item.title,
    meta: [
      { label: look.light, color: look.color ?? HEALTH_COLORS[i] },
      { icon: 'target', label: look.prob },
    ],
    text: criterion?.trim(),
    footer: action ? { label: 'Qué hacer:', text: action.trim() } : undefined,
  };
}

/** Separa «MobileNetV2 v1 · en uso» en arquitectura, versión y etiquetas. */
function parseResult(item) {
  const [name, ...tags] = item.title.split('·').map((t) => t.trim());
  const arch = name.replace(/\s+v\d.*$/i, '');
  const lines = item.body
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const rows = lines.filter((l) => l.includes(':')).map((l) => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]);
  return { arch, version: name.slice(arch.length).trim(), tags, rows };
}

/** Pestañas de resultados: todos los modelos y una por arquitectura. */
function resultTabs(items) {
  const archs = [...new Set(items.map((i) => parseResult(i).arch))];
  return [
    { id: 'todos', label: 'Todos', items },
    ...archs.map((a) => ({ id: a, label: a, items: items.filter((i) => parseResult(i).arch === a) })),
  ];
}

/** Tarjeta de una versión: el recall como cifra grande (verde si cumple la meta) y el resto de métricas. */
function resultCard(item) {
  const { arch, version, tags, rows } = parseResult(item);
  const recallRow = rows.find(([k]) => /^recall/i.test(k));
  const [, recallPct = '', detail = ''] = recallRow?.[1].match(/^([\d.,]+\s*%)\s*(?:\((.*)\))?/) ?? [];
  const recall = parseFloat(recallPct.replace(',', '.'));
  const meets = recall >= RECALL_GOAL;
  const pick = (re) => rows.find(([k]) => re.test(k))?.[1];
  const inUse = tags.some((t) => /en uso/i.test(t));
  return {
    media: recallPct
      ? {
          value: recallPct,
          caption: detail ? `${detail} frutos enfermos detectados` : 'Frutos enfermos detectados',
          note: `${meets ? 'Cumple' : 'No cumple'} la meta de ${RECALL_GOAL} %`,
          color: meets ? HEALTH_COLORS[0] : HEALTH_COLORS[1],
        }
      : undefined,
    title: `${arch} ${version}`.trim(),
    tag: inUse ? 'En uso' : undefined,
    meta: [
      pick(/^auc/i) && { icon: 'chart', label: `AUC ${pick(/^auc/i)}` },
      pick(/^f1/i) && { icon: 'target', label: `F1 ${pick(/^f1/i)}` },
    ].filter(Boolean),
    rows: rows.filter(([k]) => !/^(recall|auc|f1)/i.test(k)),
    highlight: inUse,
  };
}

/**
 * Metodología: problema → clases → arquitectura → evaluación → resultados → ciclo del conocimiento →
 * tecnologías → alcance → limitaciones.
 */
export function MethodologyPage() {
  const { settings: s, section } = useSite();
  useScreenJump();
  // En PC, cada bloque ocupa la ventana completa (styles/screens.css) y la rueda salta entre ellos.
  return (
    <MainLayout centered>
      <div className="full-screen">
        <PageHero image="/img/encabezados/metodologia.jpg" label="Metodología" title={s.metodo_title} description={s.metodo_desc} />

        <CardGridSection title="El problema" id="problema" items={section('problema')} min={240}>
          {s.metodo_propuesta && <Callout label="Propuesta">{s.metodo_propuesta}</Callout>}
        </CardGridSection>
      </div>

      <div className="full-screen">
        <ShowcaseSection
          id="clases"
          tone="alt"
          eyebrow="Lo que responde el modelo"
          title="*Estado* sanitario del fruto"
          subtitle="Cada foto termina en un color del semáforo, con lo que se observa en el fruto y qué hacer."
          tabs={[{ id: 'clases', label: 'Clases', items: section('clases') }]}
          renderCard={classCard}
        />
      </div>

      <div className="full-screen">
        <StepsSection title="Arquitectura experimental" id="arquitectura" items={section('flujo')}>
          {s.metodo_flujo_nota && <Callout label="Partición de los datos">{s.metodo_flujo_nota}</Callout>}
        </StepsSection>
      </div>

      <div className="full-screen">
        <CardGridSection title="Evaluación del desempeño" tone="alt" id="evaluacion" items={section('metricas')} marker={null}>
          {s.metodo_metricas_nota && <Callout label="Meta del proyecto">{s.metodo_metricas_nota}</Callout>}
        </CardGridSection>
      </div>

      {section('resultados').length > 0 && (
        <div className="full-screen">
          <ShowcaseSection
            id="resultados"
            eyebrow="Conjunto de prueba"
            title="*Resultados* obtenidos"
            subtitle="Cada versión de los modelos, medida con frutos que nunca vio al entrenar. La cifra grande es el recall: cuántos frutos enfermos detecta."
            tabs={resultTabs(section('resultados'))}
            renderCard={resultCard}
            min={340}
          >
            {s.metodo_resultados_nota && <Callout label="Cómo leerlos">{s.metodo_resultados_nota}</Callout>}
          </ShowcaseSection>
        </div>
      )}

      {section('conocimiento').length > 0 && (
        <div className="full-screen">
          <StepsSection title="Ciclo de gestión del conocimiento" tone="alt" id="conocimiento" items={section('conocimiento')}>
            {s.metodo_conocimiento_nota && <Callout label="Modelo SECI">{s.metodo_conocimiento_nota}</Callout>}
          </StepsSection>
        </div>
      )}

      <div className="full-screen">
        <TechGridSection title="Tecnologías y herramientas" id="tecnologias" items={section('tecnologias')} min={220} />
      </div>

      <div className="full-screen">
        <ListColumnsSection title="Alcance del proyecto" id="alcance" items={section('alcance')} min={320} />
      </div>

      {section('limitaciones').length > 0 && (
        <div className="full-screen">
          <CardGridSection title="Limitaciones" id="limitaciones" items={section('limitaciones')} marker="number" min={280} />
        </div>
      )}
    </MainLayout>
  );
}
