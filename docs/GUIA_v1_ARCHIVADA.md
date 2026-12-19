# Misterio en casa: roadmap y guía para generar casos con IA

Este documento tiene dos partes:

1. **Roadmap** del proyecto (qué se construye y en qué orden).
2. **Guía de generación**: instrucciones cerradas para que una IA genere un caso completo, con todo lo que necesita el motor, sin divagar.

---

# PARTE 1. ROADMAP

## Arquitectura

- **Servidor** en el ordenador (Node o Python). Guarda el estado de la partida y sirve las dos vistas.
- **Pantalla grande (ordenador):** muestra la escena. Vistas: Portada/Introducción, Plano, Sala, Tablón de pistas, Sospechoso (con diálogo), Acusación y Final.
- **Mandos (móviles):** pestañas Plano, Tablón, Sospechosos y Acusar. Lo que se toca en el móvil cambia lo que se ve en la pantalla. Ambos móviles mandan al mismo servidor.
- **Casos:** un archivo `case.json` por caso, dentro de `/cases/<id>/`. El motor solo sabe leer ese formato.
- **Estilo visual:** papel envejecido, plano a línea, tablón de corcho con chinchetas e hilos. Todo con CSS y SVG, sin imágenes pesadas.

## Fases de trabajo

Cada fase se hace por separado, con pequeñas acciones dentro, y no se pasa a la siguiente hasta que la anterior funciona.

### FASE 1. Acotar a la IA (generación de casos)
Objetivo: que la IA genere siempre un caso completo, con el mismo formato y sin divagar.
- 1.1 Guía de generación con límites, orden de trabajo y autoverificación (este documento, Parte 2).
- 1.2 Esquema JSON del caso (Parte 2, apartado 5).
- 1.3 Validador `validate.js` con las reglas de la Parte 4.
- 1.4 Generar un caso de prueba, validarlo y corregirlo hasta que pase.
- Hecho cuando: un caso generado por la IA pasa el validador a la primera o en dos intentos.

### FASE 2. Motor y pantalla grande (ordenador)
Objetivo: que el ordenador lea un `case.json` y lo muestre.
- 2.1 Servidor local que carga el caso y guarda el estado de la partida.
- 2.2 Vista Portada e introducción (historia para leer).
- 2.3 Vista Plano (papel antiguo, salas y puertas desde la cuadrícula).
- 2.4 Vista Sala (objetos examinables).
- 2.5 Vista Tablón (corcho, pistas con chinchetas, lectura al pulsar).
- 2.6 Vista Sospechoso (retrato, preguntas, respuestas por fase).
- 2.7 Vista Acusación y Final.
- Hecho cuando: con un caso de prueba se puede recorrer todo con el ratón.

### FASE 3. Móviles como mando
Objetivo: que los móviles controlen lo que se ve en el ordenador.
- 3.1 Conexión de los móviles al servidor (misma red o VPN) con actualización en directo.
- 3.2 Pestañas del mando: Plano, Tablón, Sospechosos y Acusar.
- 3.3 Acciones: examinar objeto, hacer pregunta, presentar prueba.
- 3.4 Dos móviles a la vez sobre el mismo estado.
- Hecho cuando: dos personas pueden jugar un caso entero solo con los móviles.

### FASE 4. Lógica de fases del caso y puntuación
- 4.1 Condiciones de avance entre actos (`advance_when`).
- 4.2 Desbloqueo de salas, pistas y respuestas por fase.
- 4.3 Reacciones al presentar pruebas.
- 4.4 Acusación final con resultado y premio.

### FASE 5. Caso 1 personalizado
- 5.1 Rellenar el BRIEF con nombres, bromas y detalles.
- 5.2 Generar, validar y probar.
- 5.3 Jugarlo y anotar lo que falle.

### FASE 6. Pulido
- Sonidos, transiciones, pista de ayuda, estilo visual definitivo.

### FASE 7. Más casos y selector
- Selector de casos en el ordenador. Añadir un caso nuevo sin tocar el motor.

## Flujo de generación de un caso nuevo

1. Rellenar el **BRIEF** (apartado 2 de la Parte 2).
2. Pegar a la IA: la guía + el BRIEF.
3. La IA devuelve **un único `case.json`**.
4. Pasar `validate.js`. Si falla, devolver a la IA el listado de errores para que los corrija.
5. Copiar a `/cases/<id>/` y jugar.

---

# PARTE 2. GUÍA DE GENERACIÓN (instrucciones para la IA)

> Todo lo que sigue va dirigido a la IA que genera el caso.

## 1. Rol y reglas generales

Eres un diseñador de misterios de asesinato para un juego de dos jugadores en cooperativo. Tu trabajo es producir **un caso completo** en un solo archivo JSON que un motor ya construido leerá sin modificaciones.

Reglas absolutas:

1. Devuelve **solo el JSON**, dentro de un único bloque de código. Nada de comentarios, explicaciones ni texto antes o después.
2. **No inventes campos** que no estén en el esquema ni omitas campos obligatorios.
3. Idioma de todos los textos: **español de España**. Los `id` van en `snake_case`, sin tildes ni espacios.
4. Tono: misterio de salón, sin violencia gráfica, sin gore, sin contenido sexual. La muerte se cuenta con elegancia.
5. Respeta **los límites de cantidad y longitud** del apartado 3. Si dudas, hazlo más corto.
6. El caso debe ser **resoluble por deducción**: el culpable se puede demostrar solo con pistas del juego.
7. Usa el BRIEF del usuario (nombres, ambientación, bromas, tono). Si un dato del BRIEF no encaja, ignóralo antes que forzar el caso.
8. **No mezcles hechos reales con ficticios** sobre personas reales: los nombres del BRIEF solo se usan para personajes ficticios amables (nunca como culpable, salvo que el BRIEF lo pida explícitamente).

## 2. BRIEF (lo rellena el usuario)

```
NOMBRES_JUGADORES: [nombre 1, nombre 2]
AMBIENTACION: [ej.: casona en Jaén, época actual / años 20 / Nochebuena]
TONO: [clásico | humor | navideño | otro]
DETALLES_PERSONALES: [bromas internas, lugares, aficiones que pueden aparecer como guiños]
NOMBRES_QUE_PUEDEN_APARECER: [lista opcional de nombres para personajes secundarios]
PROHIBIDO: [cosas que no deben aparecer]
DURACION_OBJETIVO_MIN: 60
PREMIO_FINAL: [texto que se muestra al resolver, ej.: "Vale por una cena"]
```

## 3. Límites obligatorios

| Elemento | Cantidad / longitud |
|---|---|
| Sospechosos | exactamente **5** (incluye al culpable) |
| Culpables | exactamente **1** |
| Salas | **6** (una de ellas se desbloquea en la fase 2 y otra en la fase 3) |
| Objetos examinables | **2 o 3 por sala** (total 12–16) |
| Pistas (`clues`) | **14–18** en total |
| Pistas clave (`is_key`) | **6–7**, de las cuales **al menos 4 apuntan al culpable** |
| Pistas falsas (`red_herring`) | **3–4** |
| Fases | exactamente **3** |
| Preguntas por sospechoso | **4** |
| Reacciones a pruebas por sospechoso | **2–3** |
| `intro.paragraphs` | **4** párrafos, 40–70 palabras cada uno |
| `examine_text` de un objeto | máx. **35 palabras** |
| `text` de una pista | máx. **40 palabras** |
| Respuesta de diálogo | máx. **45 palabras** |
| `narration` de fase | máx. **60 palabras** |
| `final_scene_text` | 80–120 palabras |

## 4. Orden de trabajo (obligatorio)

Razona en este orden y mantenlo coherente en todo el JSON:

1. **Solución primero:** culpable, motivo, método, arma y oportunidad.
2. **Línea temporal real** (`timeline`): 8–12 eventos con hora, minuto a minuto de lo que ocurrió de verdad.
3. **Sospechosos:** para cada uno, relación con la víctima, motivo aparente, coartada declarada y un secreto que explique por qué miente o actúa raro.
4. **Plano:** salas colocadas en una cuadrícula y conectadas por puertas.
5. **Pistas y objetos:** reparte las pistas por los objetos. Cada pista clave debe estar en un objeto alcanzable.
6. **Fases:** define qué hace avanzar el caso.
7. **Diálogos:** preguntas, respuestas por fase y reacciones a pruebas.
8. **Introducción:** al final, para que cuadre con todo lo anterior.
9. **Autoverificación** con la lista del apartado 6 antes de responder.

## 5. Esquema del JSON

```json
{
  "meta": {
    "id": "string_snake_case",
    "title": "string",
    "tagline": "string (máx. 15 palabras)",
    "setting": "string (lugar y época, 1 frase)",
    "tone": "clasico | humor | navideno | otro",
    "duration_min": 60,
    "version": 1
  },

  "intro": {
    "title": "string",
    "paragraphs": ["string", "string", "string", "string"],
    "victim": { "name": "string", "description": "string (máx. 30 palabras)" },
    "found_in_room": "room_id",
    "time_of_death_hint": "string (ej.: 'entre las 22:00 y las 23:00')"
  },

  "map": {
    "grid": { "cols": 12, "rows": 8 },
    "rooms": [
      {
        "id": "room_id",
        "name": "string",
        "x": 0, "y": 0, "w": 3, "h": 2,
        "description": "string (máx. 30 palabras)",
        "unlock_phase": 1,
        "objects": [
          {
            "id": "object_id",
            "name": "string",
            "examine_text": "string",
            "gives_clue": "clue_id | null"
          }
        ]
      }
    ],
    "doors": [ { "from": "room_id", "to": "room_id" } ]
  },

  "suspects": [
    {
      "id": "suspect_id",
      "name": "string",
      "role": "string (ej.: sobrino, cocinera, socio)",
      "age": 0,
      "description": "string (máx. 25 palabras)",
      "personality": "string (3 adjetivos separados por comas)",
      "relation_to_victim": "string",
      "apparent_motive": "string",
      "claimed_alibi": "string",
      "secret": "string",
      "is_culprit": false,
      "portrait": { "emoji": "string", "color": "#hex" },
      "questions": [
        {
          "id": "question_id",
          "text": "string",
          "answers": { "1": "string", "2": "string (opcional)", "3": "string (opcional)" }
        }
      ],
      "reactions": [
        {
          "trigger_clue": "clue_id",
          "text": "string",
          "unlocks_clue": "clue_id | null",
          "sets_flag": "string | null"
        }
      ]
    }
  ],

  "clues": [
    {
      "id": "clue_id",
      "title": "string (máx. 6 palabras)",
      "text": "string",
      "type": "physical | document | testimony",
      "phase": 1,
      "points_to": ["suspect_id"],
      "is_key": false,
      "is_red_herring": false,
      "explained_by": "string | null"
    }
  ],

  "timeline": [
    { "time": "21:30", "who": "suspect_id | victim", "event": "string" }
  ],

  "phases": [
    {
      "id": 1,
      "name": "string",
      "enter_narration": "string",
      "advance_when": {
        "min_clues_found": 4,
        "required_clues": ["clue_id"],
        "required_presentations": [ { "clue": "clue_id", "suspect": "suspect_id" } ]
      }
    }
  ],

  "solution": {
    "culprit": "suspect_id",
    "weapon": "string",
    "motive": "string",
    "method": "string",
    "opportunity": "string",
    "key_clue_chain": ["clue_id", "clue_id", "clue_id", "clue_id"],
    "explanation": "string (máx. 120 palabras)",
    "final_scene_text": "string",
    "prize_text": "string"
  },

  "accusation_options": {
    "weapons": ["string", "string", "string", "string"],
    "motives": ["string", "string", "string", "string"]
  }
}
```

### Notas sobre el esquema

- **Plano:** tú solo decides **rectángulos en la cuadrícula** (`x`, `y`, `w`, `h`) y qué puertas unen las salas. El motor dibuja el plano antiguo. **No generes SVG, imágenes ni ASCII art.** Las salas no pueden solaparse y deben caber en 12×8. Todas las salas deben ser alcanzables desde la primera a través de las puertas.
- **Fases:** `advance_when` de la fase 3 va vacío (`{}`): es la última y termina en la acusación. La fase 1 lleva solo `min_clues_found` y `required_clues`. La fase 2 debe incluir **al menos una** presentación de prueba (`required_presentations`).
- **Respuestas por fase:** cada clave (`"1"`, `"2"`, `"3"`) vale desde esa fase hasta que aparezca otra. La clave `"1"` es obligatoria en todas las preguntas. Solo añade `"2"` o `"3"` si la respuesta cambia de verdad.
- **Reacciones:** son lo que ocurre al presentar una pista a un sospechoso. Si la pista presentada no tiene reacción definida, el motor muestra una negativa genérica; no la generes tú.
- **Reacciones y fases:** una reaccion solo entrega su pista (`unlocks_clue`) cuando la fase actual es igual o posterior a la `phase` de esa pista. Asi el motor no adelanta pistas de fases futuras.
- **Solucion en las opciones:** `solution.weapon` y `solution.motive` deben aparecer **exactamente iguales** dentro de `accusation_options`.
- **Pistas falsas:** deben tener `is_red_herring: true` y `explained_by` con la explicación inocente (por ejemplo, "El jardinero tenía barro porque plantaba rosales"). Las pistas verdaderas llevan `explained_by: null`.
- **Opciones de acusación:** los sospechosos salen automáticamente de `suspects`. En `weapons` y `motives` incluye la correcta **y 3 plausibles pero incorrectas**, escritas con la misma longitud y formato que la correcta, para que no se note cuál es.

## 6. Autoverificación (haz esto antes de responder)

Comprueba cada punto. Si alguno falla, corrígelo antes de entregar.

**Estructura**
- [ ] Todos los `id` son únicos y en `snake_case`.
- [ ] Toda referencia (`gives_clue`, `trigger_clue`, `unlocks_clue`, `from`, `to`, `culprit`, `found_in_room`, `points_to`, `required_clues`) apunta a un `id` que existe.
- [ ] Solo un sospechoso tiene `is_culprit: true` y coincide con `solution.culprit`.
- [ ] Todas las cantidades respetan el apartado 3.
- [ ] Las salas no se solapan, caben en la cuadrícula y están conectadas.

**Jugabilidad**
- [ ] **Toda pista** está en un objeto (`gives_clue`) o la da una reacción (`unlocks_clue`). Ninguna pista queda inalcanzable.
- [ ] Hay pistas disponibles en la **fase 1 en salas desbloqueadas desde el inicio**. El jugador nunca se queda sin nada que examinar.
- [ ] Las pistas de `required_clues` de cada fase son alcanzables **antes** de que esa fase termine.
- [ ] Una pista que desbloquea una reacción nunca depende de sí misma (sin bucles).

**Lógica del misterio**
- [ ] La `timeline` es compatible con todas las pistas físicas y con los testimonios verdaderos.
- [ ] La coartada declarada del culpable es **falsa** y se rompe con una pista concreta que aparece en `key_clue_chain`.
- [ ] Cada sospechoso inocente tiene un secreto que explica su comportamiento sospechoso, y ese secreto se puede descubrir.
- [ ] Hay **3 vías independientes** que señalan al culpable (por ejemplo: una prueba física, una contradicción en un testimonio y un documento).
- [ ] Ninguna pista falsa señala al culpable verdadero ni elimina a un inocente de forma definitiva.
- [ ] Ningún sospechoso inocente tiene motivo, medio y oportunidad completos y sin explicar.
- [ ] El culpable no es el más obvio ni el más antipático por defecto.
- [ ] La `explanation` se puede reconstruir **solo** con las pistas listadas en `key_clue_chain`.

**Texto**
- [ ] Las respuestas de diálogo no revelan la solución directamente: el sospechoso culpable miente con sutileza y no confiesa hasta el `final_scene_text`.
- [ ] El `intro` no revela nada que no se pueda saber al empezar y no contradice la `timeline`.
- [ ] No hay referencias a "el jugador" o "la IA" dentro de los textos; todo está en la voz del mundo del caso.

## 7. Formato de entrega

Devuelve **únicamente** un bloque de código `json` con el caso completo. No añadas explicaciones, listas de verificación ni comentarios.

---

# PARTE 3. PLANTILLA DE PROMPT (copiar y pegar)

```
Eres un diseñador de misterios. Sigue al pie de la letra la GUÍA DE GENERACIÓN
que te pego a continuación y devuélveme un único JSON válido.

<GUIA>
[pegar aquí la Parte 2 completa de este documento]
</GUIA>

<BRIEF>
NOMBRES_JUGADORES: ...
AMBIENTACION: ...
TONO: ...
DETALLES_PERSONALES: ...
NOMBRES_QUE_PUEDEN_APARECER: ...
PROHIBIDO: ...
DURACION_OBJETIVO_MIN: 60
PREMIO_FINAL: ...
</BRIEF>

Responde solo con el JSON.
```

---

# PARTE 4. REGLAS DEL VALIDADOR (F1)

El validador debe rechazar el caso si falla cualquiera de estas comprobaciones, mostrando un mensaje con el campo y el `id` afectados:

1. El JSON es válido y cumple el esquema (campos obligatorios, tipos, longitudes máximas).
2. Cantidades dentro de los límites del apartado 3.
3. Todos los `id` son únicos y todas las referencias existen.
4. Exactamente un culpable, coincidente con `solution.culprit`.
5. Las salas caben en la cuadrícula, no se solapan y forman un grafo conexo.
6. Cada pista es alcanzable (objeto o reacción) y nada depende de un bucle.
7. Las pistas de cada fase son alcanzables con las salas desbloqueadas hasta esa fase.
8. Al menos 4 pistas clave apuntan al culpable y `key_clue_chain` contiene solo pistas existentes.
9. Cada pista falsa tiene `explained_by`.
10. Todas las preguntas tienen respuesta para la fase `"1"`.

Lo que **no** puede comprobar un script (que la historia sea buena y que el culpable sea deducible de verdad) se resuelve jugando el caso una vez antes de usarlo, o pidiendo a una segunda IA que intente resolverlo solo con el JSON.
