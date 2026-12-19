# Misterio en casa

Juego de misterio de asesinato para dos personas. El ordenador es la pantalla grande (servidor local) y los moviles son el mando.

## Reglas del proyecto
- Los casos son archivos `cases/<id>/case.json`. El motor solo lee ese formato; nunca se toca el motor para anadir un caso.
- El formato y los limites estan en `docs/GUIA_GENERACION_CASOS.md` (Parte 2, apartado 5). Es la fuente de verdad.
- Sin dependencias pesadas: Node, HTML, CSS y SVG. Estetica de papel antiguo, plano a linea, tablon de corcho.
- Hoy: solo texto, plano dibujado por el motor desde la cuadricula y avatares simples (emoji + color). Retratos e imagenes reales, en una fase posterior.
- Validar siempre: `node tools/validate.js cases/<id>/case.json`

## Fases (ver docs/GUIA_GENERACION_CASOS.md, Parte 1)
1. Acotar a la IA (guia + esquema + validador)  <- en curso
2. Motor y pantalla grande
3. Moviles como mando
4. Logica de actos y acusacion
5. Caso 1 personalizado
6. Pulido
7. Mas casos y selector

No avances de fase hasta que la anterior funcione.
