import { Button } from '../components/atoms';
import { PageHero, Section } from '../components/organisms';
import { MainLayout } from '../components/templates';
import './HelpPage.css';

// Ayuda y preguntas frecuentes (H10 de la evaluación heurística): un solo lugar para las dudas comunes.
const FAQ = [
  {
    q: '¿Qué significan «sano», «revisar» y «antracnosis»?',
    a: [
      'El modelo calcula la probabilidad de que el fruto tenga antracnosis y la muestra como un semáforo: verde (sano), ámbar (revisar) o rojo (antracnosis).',
      '«Revisar» no es una enfermedad: quiere decir que el modelo no está seguro con esa foto. Toma otra foto siguiendo la guía; el caso queda para que lo revise un especialista.',
    ],
  },
  {
    q: '¿Cómo tomo una buena foto?',
    a: [
      'Fotografía un solo fruto, sobre un fondo uniforme, a 10–20 cm de distancia y con luz de día pareja, sin contraluz.',
      'Si la foto tiene varios frutos o no es un fruto de café, el sistema igual dará un resultado, pero no será confiable.',
    ],
  },
  {
    q: '¿Por qué me aparece «La foto está oscura»?',
    a: ['En las pruebas, con sombra o poca luz el modelo deja pasar muchos frutos enfermos. Si puedes, repite la foto con luz de día pareja.'],
  },
  {
    q: '¿Con qué modelo se analiza mi foto?',
    a: [
      'Como productor no tienes que elegir: la foto pasa por los dos modelos y el resultado es su promedio, que detecta más frutos enfermos que cada modelo solo. Si quieres ver lo que dio cada uno, abre «Más detalles del análisis» debajo del resultado.',
      'El especialista puede elegir: «Ambos modelos (promedio)», el recomendado; MobileNetV2, que responde más rápido, o EfficientNet-B0, que da menos falsas alarmas pero deja pasar más frutos enfermos. El administrador decide qué opciones tiene cada perfil.',
    ],
  },
  {
    q: '¿Quién revisa mi foto y cómo me entero?',
    a: ['Un especialista puede validar cada captura y confirmar si el fruto está sano, tiene antracnosis u otro daño. Cuando lo hace, te llega un aviso en la campana de notificaciones.'],
  },
  {
    q: '¿Puedo borrar una foto que tomé por error?',
    a: ['Sí. En Historial abre la captura y pulsa «Eliminar captura». Puedes hacerlo mientras no esté validada; después ya no, para no perder el criterio del especialista.'],
  },
  {
    q: '¿Qué puede hacer cada perfil?',
    a: [
      'Productor: diagnostica frutos y ve su propio historial.',
      'Especialista: ve todas las capturas, las valida y consulta el tablero de incidencia.',
      'Administrador: además, gestiona usuarios, contenido y el panel.',
    ],
  },
  {
    q: '¿El clima es el de donde estoy?',
    a: [
      'Solo si lo permites. En Nuevo diagnóstico pulsa «Usar mi ubicación» y acepta el permiso del navegador: verás el clima y el riesgo de antracnosis de tu zona. Si no das permiso, se muestra el clima de la finca configurada.',
      'En un teléfono la ubicación es precisa; en una computadora es aproximada. Los datos del clima son estimados para la zona, no medidos en tu parcela.',
    ],
  },
  {
    q: '¿Cómo me vuelvo especialista?',
    a: [
      'Inicia sesión, entra a «Mi perfil» (tu nombre en la barra superior) y completa «Ayuda como especialista» con tu profesión, tu experiencia y por qué quieres ayudar.',
      'El administrador revisa la postulación y te responde en la campana de avisos. Si la aprueba, podrás validar los casos en Validación.',
    ],
  },
  {
    q: '¿Cómo cambio mis datos o borro mi cuenta?',
    a: [
      'En «Mi perfil» puedes cambiar tu nombre, correo, foto, presentación y contraseña.',
      'En «Darse de baja» puedes eliminar tu cuenta con tu contraseña. Tus comentarios se borran; tus capturas quedan sin tu nombre, salvo que elijas borrar las que nadie validó.',
    ],
  },
  {
    q: '¿Funciona sin internet?',
    a: ['No. El modelo se ejecuta en el servidor del proyecto, así que el diagnóstico necesita conexión.'],
  },
  {
    q: '¿Qué pasa con mis fotos y mi ubicación?',
    a: [
      'Antes de enviarla, el navegador reduce la foto y le quita los metadatos (incluida la ubicación GPS guardada en el archivo). La ubicación de la captura solo se guarda si tú la compartes.',
      'Para el clima, si pulsas «Usar mi ubicación», se usa tu ubicación aproximada (unos 1 km) solo para consultar el pronóstico: no se guarda.',
    ],
  },
  {
    q: '¿El resultado reemplaza a un laboratorio o a un agrónomo?',
    a: ['No. Es una herramienta de apoyo a la decisión. Las recomendaciones de productos son generales: la dosis la fija la etiqueta del producto registrado y el plan, un ingeniero agrónomo.'],
  },
];

export function HelpPage() {
  return (
    <MainLayout>
      <PageHero label="Ayuda" title="Preguntas frecuentes" description="Respuestas cortas a las dudas más comunes sobre el diagnóstico, las fotos y tu cuenta." />
      <Section>
        <div className="help">
          {FAQ.map((f, i) => (
            <details key={f.q} className="help__item" open={i === 0}>
              <summary className="help__q">{f.q}</summary>
              <div className="help__a">
                {f.a.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
            </details>
          ))}
        </div>
        <div className="help__more">
          <p>¿No encontraste tu respuesta?</p>
          <Button to="/contacto" variant="outline">
            Escríbenos
          </Button>
        </div>
      </Section>
    </MainLayout>
  );
}
