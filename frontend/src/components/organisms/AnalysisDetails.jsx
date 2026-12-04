import { useAuth } from '../../context/AuthContext.jsx';
import './AnalysisDetails.css';

/** ¿El usuario ve el detalle técnico abierto? El especialista y el administrador, sí; el productor, plegado. */
export function useExpertView() {
  const { user } = useAuth();
  return user?.role === 'admin' || user?.perfil === 'especialista';
}

/**
 * Resultado de cada modelo. Con el resultado combinado a la vista, al productor se le muestra plegado
 * en «Más detalles del análisis»; el especialista y el administrador lo ven siempre abierto.
 */
export function AnalysisDetails({ collapsed, children }) {
  if (!collapsed) return children;
  return (
    <details className="an-details">
      <summary className="an-details__summary">Más detalles del análisis</summary>
      <div className="an-details__body">
        <p className="an-details__hint">El resultado de arriba es el promedio de los dos modelos. Aquí está lo que dio cada uno por separado.</p>
        {children}
      </div>
    </details>
  );
}
