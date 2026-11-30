"""Prueba de tolerancia a la iluminación (RNF04) con condiciones simuladas sobre el conjunto de prueba.

El proyecto no pudo tomar fotos en campo, así que el RNF04 se mide de otra forma: a cada foto del
conjunto de prueba (que el modelo nunca vio) se le aplican cambios de luz que imitan la toma en el
cafetal, y se compara el recall con el de las fotos originales. Criterio del RNF04: el recall no debe
caer más de 10 puntos porcentuales en ninguna condición.

Condiciones (con Pillow; se aplican a la foto antes de que el modelo la redimensione):
  sombra          toda la foto más oscura (brillo × 0,55), como bajo la copa de un árbol
  sombra_parcial  la mitad de la foto oscurecida (× 0,45) con un borde suave, como la sombra de una hoja
  poca_luz        brillo × 0,35 y un poco de ruido, como al atardecer o con nubes densas
  sol_directo     brillo × 1,5 y contraste × 0,8: zonas quemadas, como al mediodía
  luz_calida      tono anaranjado (rojo × 1,12, azul × 0,85), como la luz de la mañana o de la tarde

Uso (en el contenedor de entrenamiento, sin GPU):
  python iluminacion.py --datos /ruta/fruto --modelo /ruta/modelos/mobilenet_v2.keras --salida iluminacion_mobilenet_v2.json
"""

import argparse
import json
import shutil
import tempfile
from datetime import datetime
from pathlib import Path

import keras
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter

from entrenar import CLASES, dataset, listar_imagenes, metricas, predecir

CAIDA_MAXIMA = 0.10  # RNF04: el recall no cae más de 10 puntos


def sombra(img, f=0.55):
    return ImageEnhance.Brightness(img).enhance(f)


def sombra_parcial(img):
    w, h = img.size
    oscura = ImageEnhance.Brightness(img).enhance(0.45)
    # Máscara: la mitad izquierda en sombra, con una transición suave de 1/5 del ancho
    x = np.linspace(0, 1, w)
    alfa = np.clip((0.6 - x) / 0.2, 0, 1)  # 1 = sombra, 0 = luz
    mascara = Image.fromarray((np.tile(alfa, (h, 1)) * 255).astype("uint8"), "L").filter(ImageFilter.GaussianBlur(2))
    return Image.composite(oscura, img, mascara)


def poca_luz(img, semilla):
    oscura = np.asarray(ImageEnhance.Brightness(img).enhance(0.35), dtype="float32")
    ruido = np.random.default_rng(semilla).normal(0, 6, oscura.shape)
    return Image.fromarray(np.clip(oscura + ruido, 0, 255).astype("uint8"))


def sol_directo(img):
    return ImageEnhance.Contrast(ImageEnhance.Brightness(img).enhance(1.5)).enhance(0.8)


def luz_calida(img):
    a = np.asarray(img, dtype="float32") * np.array([1.12, 1.0, 0.85])
    return Image.fromarray(np.clip(a, 0, 255).astype("uint8"))


CONDICIONES = {
    "sombra": lambda img, i: sombra(img),
    "sombra_parcial": lambda img, i: sombra_parcial(img),
    "poca_luz": lambda img, i: poca_luz(img, i),
    "sol_directo": lambda img, i: sol_directo(img),
    "luz_calida": lambda img, i: luz_calida(img),
}


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--datos", type=Path, required=True, help="carpeta de preparar_datos.py (con test/)")
    p.add_argument("--modelo", type=Path, required=True, help="archivo .keras")
    p.add_argument("--salida", type=Path, required=True, help="JSON con el resultado")
    p.add_argument("--ejemplos", type=Path, help="carpeta donde guardar un ejemplo de cada condición (opcional)")
    p.add_argument("--lote", type=int, default=64)
    a = p.parse_args()

    cfg = json.loads(a.modelo.with_suffix(".json").read_text(encoding="utf-8"))
    inferior, superior = float(cfg["umbral_inferior"]), float(cfg["umbral_superior"])
    modelo = keras.saving.load_model(a.modelo, compile=False)

    test = a.datos.resolve() / "test"
    items = listar_imagenes(test)
    resultado = {
        "modelo": a.modelo.stem,
        "version": cfg.get("version"),
        "fecha": datetime.now().isoformat(timespec="seconds"),
        "umbrales": {"inferior": inferior, "superior": superior},
        "criterio": "RNF04: el recall de antracnosis no cae más de 10 puntos respecto de las fotos originales",
        "condiciones": {},
    }

    y, prob = predecir(modelo, dataset(items, a.lote))
    base = metricas(y, prob, inferior, superior)
    resultado["condiciones"]["original"] = base
    print(f"{'original':15s} recall={base['recall_antracnosis']:.3f}  AUC={base['auc']:.3f}  revisar={base['porcentaje_revisar']:.1f} %")

    with tempfile.TemporaryDirectory() as tmp:
        for nombre, transformar in CONDICIONES.items():
            raiz = Path(tmp) / nombre
            for i, (ruta, _, _) in enumerate(items):
                destino = raiz / ruta.relative_to(test)
                destino.parent.mkdir(parents=True, exist_ok=True)
                with Image.open(ruta) as img:
                    transformar(img.convert("RGB"), i).save(destino.with_suffix(".png"))
            items_c = listar_imagenes(raiz)
            y_c, prob_c = predecir(modelo, dataset(items_c, a.lote))
            assert (y_c == y).all(), "las etiquetas deben coincidir con las originales"
            m = metricas(y_c, prob_c, inferior, superior)
            m["caida_recall_puntos"] = round((base["recall_antracnosis"] - m["recall_antracnosis"]) * 100, 1)
            m["cumple_RNF04"] = base["recall_antracnosis"] - m["recall_antracnosis"] <= CAIDA_MAXIMA
            resultado["condiciones"][nombre] = m
            print(f"{nombre:15s} recall={m['recall_antracnosis']:.3f}  caída={m['caida_recall_puntos']:+.1f} pts  "
                  f"AUC={m['auc']:.3f}  revisar={m['porcentaje_revisar']:.1f} %  {'cumple' if m['cumple_RNF04'] else 'NO cumple'}")
            if a.ejemplos:
                a.ejemplos.mkdir(parents=True, exist_ok=True)
                # Un fruto con antracnosis como ejemplo visual de la condición
                ejemplo = next(r for r, e, _ in items_c if e == 1)
                shutil.copy(ejemplo, a.ejemplos / f"{nombre}.png")

    caidas = [v["caida_recall_puntos"] for k, v in resultado["condiciones"].items() if k != "original"]
    resultado["peor_caida_puntos"] = max(caidas)
    resultado["cumple_RNF04"] = all(v.get("cumple_RNF04", True) for v in resultado["condiciones"].values())
    a.salida.write_text(json.dumps(resultado, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Peor caída: {resultado['peor_caida_puntos']} puntos · RNF04 {'cumple' if resultado['cumple_RNF04'] else 'NO cumple'}")
    print("Guardado en", a.salida)


if __name__ == "__main__":
    main()
