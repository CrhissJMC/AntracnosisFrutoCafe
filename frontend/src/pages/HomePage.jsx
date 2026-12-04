import { MainLayout } from '../components/templates';
import { CycleSection, DiagnosisBand, Hero, HeroStats, ManagementSection, SymptomsSection, WhatIsSection } from '../components/organisms';
import { useSite } from '../context/SiteContext.jsx';
import { useScreenJump } from '../hooks/useScreenJump.js';
import './HomePage.css';

export function HomePage() {
  const { settings: s, section } = useSite();
  // En PC, la portada, «¿Qué es?» y la banda del diagnóstico ocupan la ventana y la rueda salta de una a otra.
  useScreenJump();
  return (
    <MainLayout>
      <div className="home-screen home-screen--hero">
        <Hero label={s.hero_label} title={s.hero_title} description={s.hero_desc} image={s.hero_image} />
        <HeroStats text={s.inicio_cifras} />
      </div>
      <div className="home-screen">
        <WhatIsSection text={s.que_es} points={s.inicio_puntos} image={s.hero_image} />
      </div>
      {/* Síntomas y ciclo: un solo bloque con la foto del cafetal desenfocada de fondo */}
      <div className="home-screen home-screen--photo">
        <div className="home-screen__photo" style={{ backgroundImage: "url(/img/encabezados/sintomas.jpg)" }} aria-hidden="true" />
        <div className="home-screen__veil" aria-hidden="true" />
        <div className="home-screen__stack">
          <SymptomsSection items={section('sintomas')} />
          <CycleSection items={section('ciclo')} />
        </div>
      </div>
      <div className="home-screen">
        <DiagnosisBand />
      </div>
      <div className="home-screen home-screen--manejo">
        <ManagementSection items={section('manejo')} />
      </div>
    </MainLayout>
  );
}
