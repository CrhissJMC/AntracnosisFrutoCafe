import { Eyebrow, Heading, Text } from '../atoms';
import './PageHero.css';

/** Cabecera de las páginas internas. Con `image`, el fondo es esa foto desenfocada en lugar del color liso. */
export function PageHero({ label, title, description, image, children }) {
  return (
    <section className={`page-hero${image ? ' page-hero--image' : ''}`}>
      {image && (
        <>
          <div className="page-hero__photo" style={{ backgroundImage: `url(${image})` }} aria-hidden="true" />
          <div className="page-hero__veil" aria-hidden="true" />
        </>
      )}
      <div className="container">
        {label && <Eyebrow>{label}</Eyebrow>}
        <Heading as="h1" size="xl">
          {title}
        </Heading>
        {description && <Text className="page-hero__desc">{description}</Text>}
        {children}
      </div>
    </section>
  );
}
