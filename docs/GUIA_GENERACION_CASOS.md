# Misterio en casa: roadmap y estructura de datos (v2)

Este documento tiene tres partes:

1. **Roadmap** del proyecto.
2. **Estructura de datos de un caso** y reglas para que una IA lo genere sin divagar.
3. **Plantilla de prompt** y reglas del validador.

Un caso es **un solo archivo** `cases/<id>/case.json`. El motor solo sabe leer ese formato. Casos largos: **2 a 3 horas** de juego, se pueden dejar a medias y continuar otro dia (el estado se guarda en el servidor).

---

# PARTE 1. ROADMAP

## Arquitectura
- **Servidor** en el ordenador (Node). Guarda el estado de la partida y sirve las vistas.
- **Pantalla grande (ordenador):** Expediente, Plano, Sala, Tablon, Sospechosos (ficha, declaracion, chats, interrogatorio), Archivos de pruebas, Acusacion y Final.
- **Mandos (moviles):** eligen que se ve en la pantalla y ejecutan las acciones (examinar, preguntar, presentar prueba, acusar). Los dos moviles comparten estado.
- **Estilo:** papel antiguo, plano a linea, tablon de corcho. Solo CSS y SVG.
- **Hoy:** texto, plano dibujado desde la cuadricula, avatares con emoji. Retratos reales e imagenes, en una fase posterior.

## Fases
Cada fase se hace por separado. No se pasa a la siguiente hasta que la anterior funciona.

### FASE 1. Acotar a la IA  <- en curso
- 1.1 Estructura de datos v2 y reglas de generacion (este documento).
- 1.2 Validador `tools/validate.js` (v2).
- 1.3 Primer caso largo de prueba que pasa el validador.
### FASE 2. Motor y pantalla grande
- 2.1 Servidor local: carga el caso, guarda estado en disco (`state/`).
- 2.2 Vistas: Expediente, Plano, Sala, Tablon, Sospechosos, Archivos, Acusacion, Final.
### FASE 3. Moviles como mando
- 3.1 Conexion en directo, 3.2 pestañas del mando, 3.3 acciones, 3.4 dos moviles a la vez.
### FASE 4. Fases del caso y acusacion
- 4.1 Condiciones de avance, 4.2 desbloqueos, 4.3 reacciones a pruebas, 4.4 acusacion en 5 pasos.
### FASE 5. Caso personalizado y pulido
### FASE 6. Mas casos, selector, retratos e imagenes reales

## Flujo de un caso nuevo
1. Rellenar el BRIEF (Parte 2, apartado 2).
2. Pasar a la IA: esta guia (Parte 2) + el BRIEF.
3. La IA devuelve **un unico JSON**.
4. `node tools/validate.js cases/<id>/case.json`. Si falla, devolver los errores a la IA.
5. Jugar. **Quien juega no lee el JSON.**

---

# PARTE 2. ESTRUCTURA DE UN CASO Y REGLAS DE GENERACION

> Lo que sigue va dirigido a la IA que genera el caso.

## 1. Rol y reglas absolutas
Eres disenador de misterios de asesinato para dos jugadores en cooperativo. Produces **un caso completo** en un unico JSON.

1. Devuelve **solo el JSON**, en un unico bloque de codigo. Sin comentarios ni texto alrededor.
2. **No inventes campos** ni omitas campos obligatorios.
3. Textos en **español de España**. Los `id` en `snake_case` sin tildes ni espacios.
4. Sin violencia grafica, sin gore, sin contenido sexual.
5. Respeta cantidades y longitudes del apartado 3.
6. El caso se resuelve **por conocimiento y rastros, no por el reloj**: saber donde estaba cada uno a una hora no debe bastar.
7. Usa el BRIEF. Si un dato no encaja, ignoralo antes que forzar el caso.
8. Originalidad: no copies obras existentes (ni tramas, ni nombres, ni mecanismos).

## 2. BRIEF (lo rellena el usuario)
```
NOMBRES_JUGADORES: [..., ...]
AMBIENTACION: [lugar y epoca]
TONO: [clasico | humor | navideno | otro]
DETALLES_PERSONALES: [bromas internas, lugares, aficiones]
PROHIBIDO: [...]
DURACION_OBJETIVO_MIN: 150
PREMIO_FINAL: [...]
```

## 3. Cantidades y longitudes obligatorias

| Elemento | Regla |
|---|---|
| Sospechosos | exactamente **6** (1 culpable) |
| Hipotesis (modo de la muerte) | exactamente **3** (una es la verdadera) |
| Salas | exactamente **9**; hay salas con `unlock_phase` 1, 2 y 3 |
| Objetos por sala | **2-3**, salvo la sala de la escena del crimen: **2-6** |
| Objetos en total | **22-28** |
| Pistas (`clues`) | **28-34** |
| Pistas clave (`is_key`) | **10-12**; al menos **6** señalan al culpable |
| Pistas falsas (`is_red_herring`) | **6-8** |
| Archivos de pruebas (`files`) | exactamente **5**, de 2-3 secciones cada uno |
| Fases | exactamente **4** |
| Rondas de interrogatorio | exactamente **2** (`unlock_phase` 1 y 3) |
| Preguntas por sospechoso | exactamente **6**: 3 en la ronda 1 y 3 en la ronda 2 |
| Reacciones por sospechoso | **2-3** |
| Hilos de chat por sospechoso | exactamente **1**, de 3-5 mensajes |
| `dossier.synopsis` | 3-4 parrafos, max. 90 palabras cada uno |
| `dossier.background` | 2-3 bloques, max. 90 palabras cada uno |
| `intro.paragraphs` | 4 parrafos de 40-70 palabras |
| `statement.text` | 40-70 palabras; `statement.summary` max. 20 |
| Respuesta de interrogatorio | max. 45 palabras |
| Mensaje de chat | max. 28 palabras |
| Seccion de archivo | max. 90 palabras |
| `examine_text` de objeto | max. 40 palabras |
| `text` de pista | max. 40 palabras |
| `enter_narration` | max. 60 palabras |
| `final_scene_text` | 80-120 palabras |
| `solution.explanation` | max. 140 palabras |

## 4. Orden de trabajo obligatorio
1. **Solucion:** culpable, hipotesis verdadera, metodo, movil.
2. **Mecanismo y rastros:** que rastro fisico deja cada paso del metodo, y quien podia saber que.
3. **Resbalon de conocimiento:** un dato que solo el culpable puede conocer y que se le escapa en una respuesta de la ronda 2.
4. **Pasado oculto del culpable:** un dato de su historia que su ficha no menciona (`hidden_background`) y que explica que sabia hacerlo. Se descubre con una pista.
5. **Sospechosos:** cada uno con un secreto que **no es el asesinato** y explica su comportamiento raro.
6. **Linea temporal real** (`timeline`, 10-14 eventos).
7. **Plano** (9 salas en cuadricula 12x8) y objetos.
8. **Pistas** y de donde sale cada una (objeto, archivo, pregunta o reaccion).
9. **Archivos, chats y declaraciones.**
10. **Preguntas y reacciones.**
11. **Fases** y condiciones de avance.
12. **Acusacion** de 5 pasos.
13. **Expediente e introduccion**, al final, para que cuadren con todo.
14. **Autoverificacion** (apartado 6).

## 5. Esquema del JSON

```json
{
  "meta": {
    "id": "snake_case", "title": "", "tagline": "(max. 15 palabras)",
    "setting": "", "tone": "clasico|humor|navideno|otro",
    "duration_min": 150, "version": 2, "players": ["", ""]
  },

  "dossier": {
    "case_number": "", 
    "victim": { "name": "", "age": 0, "profession": "", "description": "" },
    "date_of_death": "", "place": "", "cause_of_death": "",
    "lead_investigator": "", 
    "support": [ { "name": "", "role": "" } ],
    "status": "",
    "case_note": "(que se sabe y que no; sin revelar la solucion)",
    "synopsis": ["", "", ""],
    "background": [ { "title": "", "text": "" } ]
  },

  "intro": { "title": "", "paragraphs": ["", "", "", ""], "found_in_room": "room_id" },

  "hypotheses": [ { "id": "", "text": "" } ],

  "map": {
    "grid": { "cols": 12, "rows": 8 },
    "rooms": [ {
      "id": "", "name": "", "x": 0, "y": 0, "w": 4, "h": 3,
      "description": "(max. 30 palabras)", "unlock_phase": 1,
      "objects": [ { "id": "", "name": "", "icon": "emoji", "examine_text": "", "gives_clue": "clue_id|null",
        "furniture": { "type": "catalogo", "x": 0.1, "y": 0.1, "w": 0.3, "h": 0.2 } } ],
      "decor": [ { "type": "rug|chair|plant|body", "x": 0, "y": 0, "w": 0.2, "h": 0.2 } ]
    } ],
    "doors": [ { "from": "room_id", "to": "room_id" } ]
  },

  "suspects": [ {
    "id": "", "name": "", "role": "", "age": 0,
    "description": "(max. 45 palabras; NO incluye el hidden_background)",
    "personality": "3 adjetivos", "relation_to_victim": "", "apparent_motive": "",
    "secret": "(NO es el asesinato)",
    "hidden_background": "string|null (obligatorio solo en el culpable)",
    "is_culprit": false,
    "portrait": { "emoji": "", "color": "#hex" },
    "statement": { "summary": "", "text": "" },
    "chats": [ { "with": "", "messages": [ { "from": "", "when": "", "text": "" } ] } ],
    "questions": [ { "id": "", "round": 1, "text": "", "answer": "", "gives_clue": "clue_id|null" } ],
    "reactions": [ { "trigger_clue": "clue_id", "text": "", "unlocks_clue": "clue_id|null", "sets_flag": "string|null" } ]
  } ],

  "interrogation_rounds": [ { "id": 1, "name": "", "unlock_phase": 1 }, { "id": 2, "name": "", "unlock_phase": 3 } ],

  "clues": [ {
    "id": "", "title": "(max. 6 palabras)", "text": "",
    "type": "physical|document|testimony", "phase": 1,
    "points_to": ["suspect_id"], "is_key": false, "is_red_herring": false,
    "explained_by": "string|null"
  } ],

  "files": [ {
    "id": "", "icon": "emoji", "title": "", "subtitle": "", "unlock_phase": 1,
    "sections": [ { "heading": "", "text": "" } ],
    "gives_clue": "clue_id|null"
  } ],

  "timeline": [ { "time": "", "who": "suspect_id|victim", "event": "" } ],

  "phases": [ { "id": 1, "name": "", "enter_narration": "",
    "advance_when": { "min_clues_found": 0, "min_questions_asked": 0,
      "required_clues": ["clue_id"],
      "required_presentations": [ { "clue": "clue_id", "suspect": "suspect_id" } ] } } ],

  "solution": {
    "culprit": "suspect_id", "mode": "hypothesis_id",
    "method": "", "motive": "", "opportunity": "",
    "knowledge_slip": "clue_id",
    "key_clue_chain": ["clue_id"],
    "explanation": "", "final_scene_text": "", "prize_text": ""
  },

  "accusation": { "steps": [
    { "id": "modo", "prompt": "", "kind": "hypothesis" },
    { "id": "culpable", "prompt": "", "kind": "suspect" },
    { "id": "metodo", "prompt": "", "kind": "options", "options": ["", "", "", ""], "correct": "(texto exacto de una opcion)" },
    { "id": "motivo", "prompt": "", "kind": "options", "options": ["", "", "", ""], "correct": "" },
    { "id": "delata", "prompt": "(que dato delato al culpable)", "kind": "options", "options": ["", "", "", ""], "correct": "" }
  ] }
}
```

### Reglas del esquema
- **Origen de cada pista.** Cada pista sale de **al menos una** fuente: un objeto (`gives_clue`), un archivo (`gives_clue`), una pregunta (`gives_clue`) o una reaccion (`unlocks_clue`). Su `phase` debe ser **igual o posterior** a la fase en que se desbloquea esa fuente (sala, archivo o ronda).
- **Pistas falsas:** `is_red_herring: true` y `explained_by` con la explicacion inocente. Nunca señalan al culpable.
- **Reacciones:** lo que pasa al presentar una pista a un sospechoso. Las pistas presentadas sin reaccion definida tienen una negativa generica del motor.
- **Fases:** la fase 4 termina en la acusacion y lleva `advance_when: {}`. Las fases 2 y 3 deben exigir al menos una presentacion de prueba, y esa presentacion debe tener su reaccion definida en el sospechoso.
- **Rondas:** ronda 1 en fase 1, ronda 2 en fase 3. `min_questions_asked` cuenta preguntas hechas en total.
- **Plano:** solo rectangulos en la cuadricula 12x8 y puertas. No generes SVG ni imagenes. Salas sin solaparse; todas alcanzables por puertas.
- **Acusacion:** el paso `modo` usa las `hypotheses`; `culpable` usa los sospechosos; los otros tres tienen 4 opciones de longitud parecida, con una correcta y tres plausibles. `correct` debe ser **identico** a una opcion.
- **Resbalon de conocimiento:** `solution.knowledge_slip` es una pista que sale de una pregunta del culpable (ronda 2) y contiene un dato que solo el culpable podia conocer.

## 6. Autoverificacion (antes de responder)

**Estructura**
- [ ] Cantidades del apartado 3. Ids unicos y en `snake_case`. Todas las referencias existen.
- [ ] Un solo culpable, coincidente con `solution.culprit`.
- [ ] Salas sin solapes, dentro de 12x8 y conectadas por puertas.

**Jugabilidad**
- [ ] Toda pista es alcanzable y su fase es coherente con su fuente.
- [ ] En la fase 1 hay bastantes pistas y preguntas para llegar a la condicion de avance.
- [ ] Las condiciones de avance se pueden cumplir con lo disponible en esa fase.
- [ ] No hay bucles entre reacciones.

**Logica**
- [ ] **Solo se resuelve por rastros y conocimiento, no por coartadas horarias.**
- [ ] Las 3 hipotesis son plausibles al principio; al menos dos se descartan con pistas concretas.
- [ ] Hay **3 vias independientes** hacia el culpable: un rastro fisico, un documento y un testimonio o resbalon.
- [ ] El culpable tiene un `hidden_background` que explica como sabia hacerlo y su ficha no lo menciona.
- [ ] Ninguna pista falsa señala al culpable. Cada una tiene explicacion.
- [ ] Cada sospechoso inocente tiene un secreto que explica su comportamiento y se puede descubrir.
- [ ] El culpable no es el mas obvio por defecto.
- [ ] `key_clue_chain` basta para reconstruir `explanation`.

**Texto**
- [ ] Las respuestas no revelan la solucion; el culpable no confiesa antes del final.
- [ ] Expediente e intro no contradicen la `timeline` ni revelan nada que no se sepa al empezar.
- [ ] Nada de referencias a "el jugador" o "la IA" dentro de los textos.

## 7. Formato de entrega
Solo un bloque de codigo `json` con el caso completo.

---

# PARTE 3. PLANTILLA DE PROMPT
```
Eres disenador de misterios. Sigue al pie de la letra la GUIA que te pego
y devuelveme un unico JSON valido.

<GUIA>[pegar la Parte 2 completa]</GUIA>
<BRIEF>[rellenado]</BRIEF>

Responde solo con el JSON.
```

# PARTE 4. REGLAS DEL VALIDADOR
Ver `tools/validate.js`. Comprueba: cantidades, ids y referencias, culpable unico, 6 o mas pistas clave hacia el culpable, pistas falsas explicadas, plano sin solapes y conexo, origen y fase coherentes de cada pista, condiciones de avance alcanzables, presentaciones con reaccion, resbalon de conocimiento en una pregunta del culpable, acusacion con opciones correctas y limites de palabras.

Lo que un script no puede comprobar (que el caso sea bueno y deducible) se comprueba jugando una vez, o pidiendo a otra IA que intente resolverlo solo con el JSON.


## Mobiliario del plano (datos, no diseño)

El diseño dibuja el mueble; el caso decide cuál y dónde. Cada objeto de cada sala lleva `furniture`:
- `type`: uno de `bed, table, round, sofa, armchair, wardrobe, desk, shelf, fire, rug, tub, counter, piano, clock, chair, generic`.
- `x, y, w, h`: posición y tamaño **dentro de la sala**, como fracción de 0 a 1 (0,0 = esquina superior izquierda de la sala). Deben caber: `x+w <= 1` e `y+h <= 1`.
- Los muebles de una sala no deben solaparse; deja libre el paso delante de las puertas.
- `decor` (opcional, por sala): adornos no examinables (alfombras, plantas, sillas sueltas).
- Un objeto pequeño (una carta, una copa) va como `generic` o apoyado sobre un mueble, con un `w`/`h` pequeño.

## Iconos e imágenes (sin emojis)

La interfaz usa iconos de trazo propios, nunca emojis. En los datos:
- Objetos: `icon` es el **nombre** de un icono del catálogo del diseño (por ejemplo `cabinet, book, clock, sofa, glass, door, folder`), no un emoji.
- Sospechosos: `portrait.image` (ruta opcional a una imagen). Si no hay imagen se muestra una silueta con `portrait.color`; `portrait.emoji` queda obsoleto.

## Piezas del tablón (clues)

Una pista no es solo una nota. Cada `clue` lleva `kind`: `note` (post-it corto), `document` (informe, telegrama, libro de visitas), `letter`, `clipping` (recorte de prensa), `photo` (foto de evidencia), `evidence` (bolsa de pruebas con un objeto).
- En el tablón se ve una miniatura pequeña; al pulsarla en el móvil se abre **a pantalla completa** en el proyector.
- `document`, `letter` y `clipping` llevan `body` (el texto completo; puede ser largo y repartirse en `pages`) además del `text` breve de la miniatura.
- `photo` y `evidence` llevan `image` (ruta, opcional) o `icon` (nombre del catalogo) y `caption`.

Nota de esquema: `clues[].kind` (note|document|letter|clipping|photo|evidence) y, para documentos, `body` (texto completo) y `pages` opcional. Los `icon` de objetos y archivos son nombres de icono, no emojis.

## Cronologia para los jugadores (opcional, `timeline_entry`)

La pantalla "Cronologia" se rellena sola con lo que los jugadores descubren. Cualquier pista, archivo,
objeto o pregunta puede llevar `"timeline_entry": {"time": "22:30", "text": "Frase corta del hecho"}`.
Si no lo lleva, el motor toma las frases del texto descubierto que mencionen una hora ("22:30", "a las diez y media").
Recomendacion: pon `timeline_entry` en las pistas clave para que la cronologia quede limpia. Nunca reveles la solucion en `text`.
La `timeline` del caso (secreta, con los movimientos reales) NO se muestra a los jugadores.

## REGLA: cuando se abre cada cosa (archivos, salas, rondas) y por que

Nada puede abrirse sin que la historia lo haya justificado ya ante los jugadores.

1. **Coherencia con lo narrado.** Si un texto (acta, narracion, declaracion) dice que algo ocurrira
   "cuando se pueda" (llega el forense, se abre el camino, vuelve el telefono), el archivo o la sala
   asociados NO pueden abrirse antes de ese momento, y el momento debe estar narrado.
2. **`unlock_text` obligatorio.** Todo archivo con `unlock_phase` mayor que 1 lleva `unlock_text`:
   una frase corta que cuenta por que llega o aparece ahora ("Se despeja el camino y llega el forense: su informe ya esta en los archivos.").
   El motor la anade a la narracion de la fase y avisa con un aviso "NUEVO ARCHIVO". El validador lo exige.
3. **No filtrar nada antes de tiempo.** Ninguna pista, archivo ni objeto puede nombrar a un personaje, un hecho o un
   resultado (forense, analisis, cuentas) que los jugadores aun no saben que existe.
4. **Rondas de interrogatorio y salas:** la narracion de la fase que las abre debe decirlo explicitamente
   ("empieza la segunda ronda", "la glorieta ya puede registrarse"). Nunca se abren "por sorpresa".
5. **Cronologia:** solo muestra lo ya descubierto; las pistas clave llevan `timeline_entry` y nunca desvelan la solucion.

## NIVELES DE DIFICULTAD (`meta.difficulty`: facil | medio | dificil)

Obligatorio. Se muestra como etiqueta en los selectores. `duration_min` debe ser realista: un caso facil marcado en 150 min se resolvio en ~70 min, asi que calibra a la baja.

- facil: 1-2 sospechosos plausibles desde la fase 2. Pocas pruebas en la acusacion.
- medio: 3 sospechosos viables hasta la fase 3. Coartadas con agujeros.
- dificil: 3 sospechosos viables HASTA LA ULTIMA FASE. Solo un detalle pequeno, escondido en una pista o en una respuesta de interrogatorio, senala al culpable real. Ninguna pista de fase 1-2 puede senalarlo de forma obvia. Todos los sospechosos tienen motivo, oportunidad y una pista que los incrimina que luego se explica. Mas pasos `pruebas_*` en la acusacion, con `valid` amplio y distractores creibles.

## REGLA: reacciones y preguntas cerradas

Si una pregunta de un interrogatorio esta cerrada hasta la ronda N, cualquier `reaction` que diga lo mismo debe llevar `min_phase: N`. Si no, presentar una pista a un sospechoso responde la pregunta cerrada por la puerta de atras. El validador lo comprueba (similitud >= 0.3).

## Pasos de acusacion por pruebas

`kind: "evidence"` con `pick` (cuantas pruebas hay que elegir) y `valid` (ids de pistas aceptadas). Solo se pueden elegir pistas ya descubiertas. Pon al menos 3 pasos `pruebas_*` (culpable, metodo, motivo) en casos medio y dificil.

## DENSIDAD DE OBJETOS POR NIVEL

Cuantos sitios hay donde mirar depende de `meta.difficulty`:
- facil: muy guiado. 2-3 objetos por sala (escena 2-6), 22-28 en total.
- medio: 4-6 por sala (escena 6-8), 36-50 en total; al menos la mitad sin pista.
- dificil: el jugador se pierde. 6-9 por sala (escena 9-12), 52-75 en total; al menos la mitad sin pista.
Los objetos de relleno (`gives_clue: null`) son creibles, con `examine_text` normal, a veces tentador. Las pistas verdaderas no se distinguen por nombre ni icono.

## Reglas añadidas (variedad y plano)
- Variedad entre casos: no repetir mecanismo de muerte, ambientación ni móvil (nada de brasero/gas ni fraude otra vez). Casos usados: balneario (veneno/gas), almazara (asfixia, archivado), teatro (puñalada, autoría).
- Plano asimétrico: salas de al menos 4 tamaños distintos, un pasillo (`corridor:true`, 2-4 objetos), ventanas (`windows:[{side,at}]`) en la mitad de las salas, y la escena del crimen NO en la sala central.
- Decorado: al menos 3 `decor` por sala (alfombra, reloj, planta, sillas...) en medio/difícil.
- Preguntas por sospechoso: entre 3 y 10, distintas por persona; ronda 1 con al menos 2.
- Archivos bloqueados no se muestran. `dossier.victim` es un objeto y `dossier.background` tiene 2-3 entradas.
- `explained_by` es un texto, no un id. No ejecutar `tools/layout.js` sobre casos generados.

## Proceso de generación por fases (obligatorio desde ahora)
Se genera en este orden y no se pasa a la siguiente fase sin cerrar la anterior:
1. **Historia**: lugar, víctima, culpable, móvil, método, sospechosos. Sin plano todavía.
2. **Plano**: nº de salas aleatorio según nivel (de 1 hasta 20; fácil pocas, difícil muchas). Se deduce de la historia qué salas hacen falta y cómo se conectan.
   - Debe haber una **entrada real** del lugar (puerta de calle / acceso exterior dibujado) y todas las salas deben ser alcanzables desde ella.
   - Coherencia espacial: lo que la historia dice (ventana del despacho, pasillo, patio) aparece en el plano. Nada de salas sueltas con puertas solo entre sí.
3. **Contenido de cada sala**, diseñado desde la historia: el mobiliario ha de ser el de ese lugar real. Un patio de butacas se ve como muchas filas de butacas (una cantidad grande, no las 400 literales); un teatro no lleva «2 sofás, un sillón, 3 sillas y una mesa». Prohibido rellenar con muebles genéricos que no encajen con la sala.
4. **Personajes y pistas**: se colocan una vez el plano está cerrado, usando las salas ya diseñadas.
5. Validar, jugar de prueba y revisar capturas del plano y de las salas antes de entregar.

Pendiente de implementar en el motor: mueble `butacas` (filas repetidas) y entrada exterior en el plano. El caso `ultimo_ensayo` incumple esto (patio de butacas con sofás y mesa, sin entrada real) y debe rehacerse con este proceso.

### Coherencia espacial del plano (regla)
- La disposición debe parecerse a un lugar real: si hay patio de butacas, está **frente al escenario** y comparte pared con él; el escenario no queda de lado.
- Los pasillos **conectan de verdad** lo que dice la historia (p. ej. entrada con patio): el pasillo está entre esas salas y ambas puertas dan a él. Prohibido un pasillo suelto en medio sin conectar lo que enlaza.
- Cada puerta debe tener sentido arquitectónico: la entrada da al vestíbulo, el vestíbulo reparte a las zonas públicas, y las zonas de servicio (camerinos, utilería, despacho) cuelgan de pasillos o del escenario.
- Antes de entregar, revisar el plano con una captura y comprobar que se lee como un edificio real.

## Requisitos nuevos (20-dic)
- **Nº de sospechosos aleatorio** por nivel: fácil 2-6, medio 2-10, difícil 2-15. Se sortea antes de escribir la historia y la historia se adapta (con pocos, cada uno pesa más; con muchos, hay más ruido). Cada sospechoso con nº de preguntas distinto.
- **Nº de salas aleatorio** por nivel (de 1 a 20), tras la historia.
- **Todo lo que dice el texto se ve dibujado**: si el texto habla de un sombrero de copa sobre un contrabajo, el plano muestra un contrabajo y un sombrero encima; si hay tiza roja o sangre, se dibuja en el sitio exacto donde dice la historia. Cada objeto con `examine_text` debe tener su dibujo propio (tipo de mueble/atrezo específico, no un cuadro genérico) y las marcas (`marks`: sangre, tiza, sombrero, copa, papel...) en su posición.
- **Acusación**: en el proyector NO se muestran sus preguntas hasta la fase 4 (igual que en el móvil). La acusación es más compleja: más opciones por pregunta (6-8, todas verosímiles), distractores que encajan con pistas falsas, y más pasos.
