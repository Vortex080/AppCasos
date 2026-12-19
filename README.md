# Misterio en casa

Estado: Fase 1 completada (estructura v2 + validador + primer caso largo).
Caso actual: cases/balneario_las_nieves/case.json (2-3 horas). No lo abras si quieres jugarlo.

Validar un caso:  node tools/validate.js cases/<id>/case.json
Estructura de datos y reglas para la IA: docs/GUIA_GENERACION_CASOS.md
Siguiente: Fase 2, servidor y pantalla grande.


## Estado
Motor y servidor listos (fase 2). Siguen las pantallas reales. Ver `docs/ROADMAP.md`.

## Arrancar
```
node server/index.js 3000
```
Pantalla grande (proyector): `http://IP-del-ordenador:3000/`. Movil (mando): `http://IP-del-ordenador:3000/mando`.
