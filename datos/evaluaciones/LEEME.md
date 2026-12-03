# Evaluaciones de los modelos

Cada archivo es la salida de `ml/entrenamiento/evaluar.py` sobre `datos/fruto` (train, val y test).

| Archivo | Qué es |
|---|---|
| `linea_base_efficientnet_b0.json` | EfficientNet-B0 **sin entrenar** (versión `sin-entrenar`), 15/11/2026 |
| `linea_base_mobilenet_v2.json` | MobileNetV2 **sin entrenar** (versión `sin-entrenar`), 15/11/2026 |

Después de entrenar, evaluar cada modelo con el mismo comando y guardar como `<modelo>_<versión>.json` para compararlo con la línea base.

## Línea base (redes sin entrenar, umbrales 0,35 / 0,65)

| Modelo | Conjunto | AUC | Pérdida | Recall | Precisión | F1 | % revisar |
|---|---|---|---|---|---|---|---|
| EfficientNet-B0 | train | 0,312 | 0,795 | 0,040 | 0,090 | 0,055 | 89,3 |
| EfficientNet-B0 | val | 0,248 | 0,815 | 0,009 | 0,017 | 0,012 | 88,4 |
| EfficientNet-B0 | test | 0,232 | 0,808 | 0,019 | 0,037 | 0,025 | 89,3 |
| MobileNetV2 | train | 0,467 | 1,439 | 0,906 | 0,203 | 0,332 | 8,7 |
| MobileNetV2 | val | 0,451 | 1,492 | 0,917 | 0,188 | 0,312 | 7,2 |
| MobileNetV2 | test | 0,414 | 1,458 | 0,869 | 0,179 | 0,298 | 8,8 |

Cómo leerla:
- **Sin entrenar no sirven:** EfficientNet casi nunca dice «antracnosis» (recall ~0,02) y MobileNetV2 lo dice casi siempre
  (recall ~0,9 pero precisión ~0,18, que es solo la proporción de enfermos en el conjunto).
- **AUC lejos de 0,5:** la cabeza al azar apunta «al revés», pero los rasgos de ImageNet ya distinguen algo las clases
  (EfficientNet: 1 − 0,232 = 0,77 en test). Parte puede deberse a diferencias entre fuentes (fondo, cámara), no al síntoma.
  **El modelo entrenado debe superar 0,77 (EfficientNet) y 0,59 (MobileNetV2) de AUC en test para decir que aprendió.**
- **Memorización:** se mide con la brecha train − test del modelo entrenado; sin entrenar es pequeña (≤ 0,08 de AUC) porque no hubo nada que memorizar.

## Versión v0-preliminar (15/11/2026, GPU RTX 4060)

| Modelo | Conjunto | AUC | Recall | Precisión | F1 | % revisar | Umbrales |
|---|---|---|---|---|---|---|---|
| EfficientNet-B0 | train | 0,988 | 0,939 | 0,820 | 0,875 | 18,3 | 0,04 / 0,80 |
| EfficientNet-B0 | test | 0,960 | 0,822 | 0,733 | 0,775 | 22,0 | |
| MobileNetV2 | train | 0,979 | 0,929 | 0,768 | 0,841 | 18,0 | 0,07 / 0,74 |
| MobileNetV2 | test | 0,960 | 0,888 | 0,679 | 0,769 | 19,0 | |

- **Aprendieron:** AUC en test 0,96 frente a 0,23 / 0,41 sin entrenar.
- **No memorizaron:** brecha de AUC train − test de 0,03 y 0,02 (recall: 0,12 y 0,04; EfficientNet-B0 muestra algo de sobreajuste).
- **Pero se guían en parte por el fondo:** en test, ningún fruto sano sobre fondo claro sale como «sano»
  (Zenodo: 27–45 % antracnosis y el resto revisar; Coffee berry: 83 % antracnosis), mientras que los sanos del
  cafetal salen sanos en 82–83 %. `gradcam_v0-preliminar.jpg` muestra atención en el fondo (filas 2 y 3).
- Archivos: `efficientnet_b0_v0-preliminar.json`, `mobilenet_v2_v0-preliminar.json` (con desglose por fuente),
  `entrenamiento_v0*.log`.

## Versión v1-aumento (24/11/2026, GPU RTX 4060)

Entrenada con `datos/fruto_aumentado`: 4 variantes de cada foto de entrenamiento (espejo, rotada, zoom y borrosa),
de 2 703 a 13 515 imágenes. Validación y prueba son las mismas fotos reales que en v0, así que la comparación es directa.

| Modelo | Versión | AUC | Recall | Precisión | F1 | Falsas alarmas | Antracnosis como «sano» | % revisar | Umbrales |
|---|---|---|---|---|---|---|---|---|---|
| MobileNetV2 | v0 | 0,960 | 0,888 | 0,679 | 0,769 | 45 | 1 | 19,0 | 0,07 / 0,74 |
| MobileNetV2 | **v1** | **0,972** | 0,878 | **0,783** | **0,828** | **26** | 2 | **15,5** | 0,01 / 0,69 |
| EfficientNet-B0 | v0 | 0,960 | **0,822** | 0,733 | 0,775 | 32 | 2 | 22,0 | 0,04 / 0,80 |
| EfficientNet-B0 | v1 | **0,969** | 0,785 | **0,778** | **0,781** | **24** | **1** | **13,7** | 0,05 / 0,70 |

Comparación pareada en las mismas 568 fotos de prueba (`comparacion_v0_v1.json`):
- **MobileNetV2:** AUC +0,012, IC 95 % 0,002–0,023; McNemar p = 0,012. La v1 es significativamente mejor y pasa a ser
  la versión activa; la v0 queda en `ml/modelos/v0-preliminar/`.
- **EfficientNet-B0:** AUC +0,009, IC 95 % 0,001–0,017; McNemar p = 0,58. Mejora la AUC y la precisión, pero el recall
  baja a 0,785, así que la versión activa sigue siendo la v0. La v1 no se versiona.
- **Sesgo de fondo:** con MobileNetV2 v1, los frutos sanos de Zenodo (fondo claro) clasificados como antracnosis bajan
  de 45 % a 13 %; la mayoría pasa a «revisar». Con EfficientNet-B0 v1, el 43 % sale «sano» (v0: 0 %).
- **Memorización:** la brecha de recall entre entrenamiento y prueba sube (MobileNetV2 0,11, EfficientNet-B0 0,16),
  porque el modelo ve muchas variantes de las mismas fotos. La brecha de AUC sigue siendo pequeña (0,03).
- **Entrenamiento:** el ajuste fino de MobileNetV2 falló dos veces con `CUDNN_STATUS_EXECUTION_FAILED` y funcionó sin el
  compilador XLA (`entrenar.py --sin-xla`).

## Prueba de iluminación simulada (RNF04), 30/11/2026

Sin acceso a una finca, el RNF04 se midió con `ml/entrenamiento/iluminacion.py`. Las 568 fotos del conjunto de prueba se transformaron para imitar cinco condiciones de luz, y se comparó el recall con el de las fotos originales. Criterio: el recall no cae más de 10 puntos.

| Archivo | Qué es |
|---|---|
| `iluminacion_mobilenet_v2.json` | MobileNetV2 v1-aumento (versión activa) en cada condición |
| `iluminacion_efficientnet_b0.json` | EfficientNet-B0 v0-preliminar (versión activa) en cada condición |
| `iluminacion_ejemplos/` | Un fruto con antracnosis en cada condición |

Recall de antracnosis (en paréntesis, frutos enfermos clasificados como sanos, de 107):

| Condición | MobileNetV2 v1 | EfficientNet-B0 v0 |
|---|---|---|
| Original | 87,9 % (2) | 82,2 % (2) |
| Sombra (brillo × 0,55) | 31,8 % (4) — no cumple | 48,6 % (2) — no cumple |
| Sombra parcial | 22,4 % (10) — no cumple | 35,5 % (2) — no cumple |
| Poca luz (brillo × 0,35 y ruido) | 2,8 % (32) — no cumple | 44,9 % (2) — no cumple |
| Sol directo (brillo × 1,5) | 78,5 % (2) — cumple | 75,7 % (1) — cumple |
| Luz cálida | 82,2 % (2) — cumple | 46,7 % (2) — no cumple |

La AUC baja poco (MobileNetV2: de 0,972 a entre 0,883 y 0,968): el modelo sigue ordenando bien los frutos, pero con poca luz sus probabilidades bajan y no llegan al umbral de 0,69. Por eso, con sombra, la mayoría de los frutos enfermos pasan a «revisar». Como mitigación, el sistema avisa cuando la foto está oscura (brillo medio menor que 60 de 255). Reentrenar con más variación de luz queda como mejora.

## Umbral inferior en 10 % (03/12/2026)

Para mandar menos fotos a «revisar», el umbral inferior de ambos modelos pasa a **0,10**; el superior no cambia.
Una foto sale «sano» si la probabilidad de antracnosis es menor que 10 %, «antracnosis» si es igual o mayor que el
umbral superior (69 % en MobileNetV2 y 80 % en EfficientNet-B0) y «revisar» en medio. Como el umbral superior es el
mismo, el recall, la precisión, el F1 y las falsas alarmas no cambian.

Se registran como versiones nuevas que usan el mismo archivo entrenado (`v1-aumento-u10` y `v0-preliminar-u10`), para
que los diagnósticos anteriores conserven los umbrales con que se decidieron (RNF08).

| Modelo | Umbrales | Fotos a «revisar» (prueba) | Antracnosis dadas por sanas (prueba) | Ídem (validación) |
|---|---|---|---|---|
| MobileNetV2 v1 | antes 0,01 / 0,69 | 15,5 % (88) | 2 de 107 | 3 de 108 |
| MobileNetV2 v1 | **ahora 0,10 / 0,69** | **7,2 % (41)** | **4 de 107** | **7 de 108** |
| EfficientNet-B0 v0 | antes 0,04 / 0,80 | 22,0 % (125) | 2 de 107 | 2 de 108 |
| EfficientNet-B0 v0 | **ahora 0,10 / 0,80** | **17,8 % (101)** | **2 de 107** | **3 de 108** |

El costo está en MobileNetV2: 2 frutos con antracnosis más (de 107) salen como sanos en lugar de ir al especialista.
El barrido completo de umbrales está en `umbral_inferior_10.json`; las probabilidades se obtienen con
`ml/entrenamiento/predicciones_umbral.py`.

## Sensibilidad: resultado combinado en «Comparar ambos» (03/12/2026)

Sin datos nuevos para reentrenar, se probaron dos formas de detectar más frutos con antracnosis usando las
probabilidades de los modelos ya entrenados (`sensibilidad_superior_y_combinado.json`):

1. **Umbral superior de EfficientNet-B0 en 0,75** (en lugar de 0,80), elegido con validación y un margen de 2 puntos
   sobre la meta: en prueba, el recall sube de 82,2 % a 91,6 % (falsas alarmas: de 32 a 40). **No se aplicó:** el
   equipo decidió mantener el umbral en 0,80.
2. **Resultado combinado (aplicado):** al elegir «Comparar ambos», el sistema promedia las probabilidades de los dos
   modelos y decide con los umbrales **0,10** y **0,70**, elegidos con validación (recall 86,1 %). Es el resultado
   vigente de la captura mientras no haya validación, y se guarda con sus umbrales (`capturas.prob_combinada`,
   `resultado_combinado` y `umbrales_combinado`). Las capturas anteriores no cambian.

| Conjunto de prueba (568 fotos, 107 con antracnosis) | Recall | Precisión | F1 | Falsas alarmas | Antracnosis dadas por sanas | Fotos a «revisar» |
|---|---|---|---|---|---|---|
| MobileNetV2 v1 (0,10 / 0,69) | 87,9 % | 78,3 % | 0,828 | 26 | 4 | 7,2 % |
| EfficientNet-B0 v0 (0,10 / 0,80) | 82,2 % | 73,3 % | 0,775 | 32 | 2 | 17,8 % |
| **Combinado: promedio (0,10 / 0,70)** | **90,7 %** | **79,5 %** | **0,847** | **25** | **2** | 13,4 % |

El promedio detecta más frutos enfermos, con menos falsas alarmas y menos enfermos dados por sanos que cada modelo
solo (AUC del promedio: 0,974). El costo: tarda lo que los dos modelos juntos y manda más fotos a «revisar» que
MobileNetV2 solo. Si los modelos no coinciden, además se avisa al especialista, como antes.
