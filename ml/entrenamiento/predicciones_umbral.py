"""Probabilidad de antracnosis de cada foto de validación y de prueba, para estudiar los umbrales.

Escribe /out/predicciones.json con, por modelo y conjunto, las etiquetas (y) y las probabilidades (p).
Se usó el 03/12/2026 para mover el umbral inferior a 0,10 (datos/evaluaciones/umbral_inferior_10.json).

    docker run --rm -e CUDA_VISIBLE_DEVICES=-1 -v "${PWD}\\ml\\entrenamiento:/ent:ro" -v "${PWD}\\ml\\modelos:/modelos:ro" \\
      -v "${PWD}\\datos\\fruto:/datos:ro" -v "${PWD}\\salida:/out" -w /ent antracnosis-entrenamiento python predicciones_umbral.py
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, "/ent")
import keras  # noqa: E402
from entrenar import dataset, listar_imagenes, predecir  # noqa: E402

out = {}
for nombre in ("mobilenet_v2", "efficientnet_b0"):
    modelo = keras.saving.load_model(f"/modelos/{nombre}.keras", compile=False)
    out[nombre] = {}
    for s in ("val", "test"):
        items = listar_imagenes(Path("/datos") / s)
        y, p = predecir(modelo, dataset(items, 64))
        out[nombre][s] = {"y": y.tolist(), "p": [round(float(v), 6) for v in p]}
        print(nombre, s, len(y), flush=True)
Path("/out/predicciones.json").write_text(json.dumps(out))
