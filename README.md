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

## Arrancar (push and play)

    node server/index.js 3000

- Proyector / PC: abrir `http://localhost:3000/` (pantalla completa, no se toca).
- Moviles: abrir `http://<IP-del-PC>:3000/mando` (ambos controlan la misma partida).
- Casos: `balneario_las_nieves` (el caso real) y `demo_tarta` (demo de 15 min para probar).
- El progreso se guarda en `state/` y se puede continuar otro dia.

## Comprobaciones

    node tools/validate.js cases/<id>/case.json   # estructura, muebles sin solapes
    node tools/layout.js cases/<id>/case.json     # recoloca muebles sin solapes
    node tools/playtest.js cases/<id>/case.json   # partida automatica completa
    node tools/e2e.js                             # navegador: pantalla + movil (requiere playwright y Chrome)
