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


## Motor (hecho)
- `server/engine.js`: logica pura (fases, pistas, interrogatorios, presentaciones, acusacion). `server/index.js`: HTTP + SSE sin dependencias.
- Arranque: `node server/index.js [puerto]`. Pantalla grande en `/`, movil en `/mando`.
- API: `GET /api/cases`, `POST /api/start {id,reset}`, `GET /api/case` (caso publico sin secretos), `GET /api/state`, `GET /api/events` (SSE), `POST /api/action {type,...}`.
- Acciones: `set_view, enter_room, examine, read_file, ask, present, open_piece, close_piece, accuse_answer, accuse_submit, dismiss_notification, dismiss_narration`.
- Prueba completa de un caso: `node tools/playtest.js cases/<id>/case.json`.
- Siguiente: pantallas reales en `web/screen` y `web/mando` (ver `docs/ROADMAP.md`).
