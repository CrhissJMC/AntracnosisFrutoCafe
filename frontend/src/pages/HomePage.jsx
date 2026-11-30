import { MainLayout } from '../components/templates';
import { CycleSection, DiagnosisBand, Hero, HeroStats, ManagementSection, SymptomsSection, WhatIsSection } from '../components/organisms';
import { useSite } from '../context/SiteContext.jsx';

export function HomePage() {
  const { settings: s, section } = useSite();
  return (
    <MainLayout>
      <Hero label={s.hero_label} title={s.hero_title} description={s.hero_desc} image={s.hero_image} />
      <HeroStats text={s.inicio_cifras} />
      <WhatIsSection text={s.que_es} points={s.inicio_puntos} image={s.hero_image} />
      <SymptomsSection items={section('sintomas')} />
      <CycleSection items={section('ciclo')} />
      <DiagnosisBand />
      <ManagementSection items={section('manejo')} />
    </MainLayout>
  );
}
