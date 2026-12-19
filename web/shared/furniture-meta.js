// Medidas del mobiliario en celdas del plano (1 celda = 1 casilla de la cuadricula 12x8).
// pad = espacio extra que ocupa (sillas, taburetes) por [arriba, derecha, abajo, izquierda].
(function (root, f) { if (typeof module === 'object') module.exports = f(); else root.FMETA = f(); })(this, function () {
  const T = {
    bed:      { w: 1.1, h: 1.3, pad: [0, .15, 0, .15] },
    sofa:     { w: 1.5, h: .7,  pad: [0, 0, 0, 0] },
    armchair: { w: .7,  h: .7,  pad: [0, 0, 0, 0] },
    table:    { w: 1.3, h: .65, pad: [.28, 0, .28, 0] },
    round:    { w: .8,  h: .8,  pad: [.3, .3, .3, .3] },
    desk:     { w: 1.0, h: .5,  pad: [0, 0, .35, 0] },
    shelf:    { w: 1.6, h: .3,  pad: [0, 0, 0, 0] },
    fire:     { w: .8,  h: .3,  pad: [0, 0, 0, 0] },
    tub:      { w: 1.2, h: .6,  pad: [.1, 0, 0, 0] },
    counter:  { w: 1.8, h: .4,  pad: [0, 0, 0, 0] },
    piano:    { w: 1.1, h: .9,  pad: [0, 0, .3, 0] },
    clock:    { w: .25, h: .3,  pad: [0, 0, 0, 0] },
    tv:       { w: 1.0, h: .2,  pad: [0, 0, .35, 0] },
    chair:    { w: .3,  h: .3,  pad: [.1, 0, 0, 0] },
    wardrobe: { w: 1.0, h: .4,  pad: [0, 0, 0, 0] },
    plant:    { w: .3,  h: .3,  pad: [0, 0, 0, 0] },
    generic:  { w: .35, h: .3,  pad: [0, 0, 0, 0] },
    body:     { w: 1.2, h: .8,  pad: [0, 0, 0, 0] },
    butacas:  { w: 2.2, h: .95, pad: [0, 0, 0, 0] },
    contrabajo: { w: .35, h: .9, pad: [0, 0, 0, 0] },
    trofeo:   { w: .5,  h: .3,  pad: [0, 0, 0, 0] },
    rack:     { w: 1.0, h: .3,  pad: [0, 0, 0, 0] },
    estufa:   { w: .5,  h: .5,  pad: [0, 0, 0, 0] },
    vitrina:  { w: .9,  h: .35, pad: [0, 0, 0, 0] },
    banco:    { w: 1.2, h: .3,  pad: [0, 0, 0, 0] },
    baul:     { w: .7,  h: .4,  pad: [0, 0, 0, 0] },
    barril:   { w: .5,  h: .5,  pad: [0, 0, 0, 0] },
    maquina:  { w: .4,  h: .3,  pad: [0, 0, 0, 0] },
    escopeta: { w: .9,  h: .2,  pad: [0, 0, 0, 0] },
    cuna:     { w: .7,  h: .5,  pad: [0, 0, 0, 0] },
    cuadro:   { w: .5,  h: .3,  pad: [0, 0, 0, 0] },
    mesilla:  { w: .4,  h: .4,  pad: [0, 0, 0, 0] },
    cajonera: { w: .8,  h: .4,  pad: [0, 0, 0, 0] },
    perchero: { w: .4,  h: .4,  pad: [0, 0, 0, 0] },
    lampara:  { w: .35, h: .35, pad: [0, 0, 0, 0] },
    caja:     { w: .4,  h: .3,  pad: [0, 0, 0, 0] },
    reclinatorio: { w: .5, h: .3, pad: [0, 0, 0, 0] },
    altar:    { w: 1.0, h: .4,  pad: [0, 0, 0, 0] },
    cocina:   { w: 1.8, h: .4,  pad: [0, 0, 0, 0] },
    capa:     { w: .8,  h: .6,  pad: [0, 0, 0, 0] },
    telon:    { w: 3.0, h: .2,  pad: [0, 0, 0, 0] },
    concha:   { w: .6,  h: .3,  pad: [0, 0, 0, 0] },
    daga:     { w: .6,  h: .2,  pad: [0, 0, 0, 0] },
    rug:      { w: 1.5, h: 1.0, pad: [0, 0, 0, 0], flat: true },
  };
  // Rectangulo ocupado en celdas, con relleno, de un mueble colocado en una sala w x h celdas
  function box(f, room) {
    const t = T[f.type] || T.generic, p = t.pad;
    const x = f.x * room.w, y = f.y * room.h, w = f.w * room.w, h = f.h * room.h;
    return { x1: x - p[3], y1: y - p[0], x2: x + w + p[1], y2: y + h + p[2], flat: !!t.flat };
  }
  function overlap(a, b) { const e = 0.02; return a.x1 < b.x2 - e && b.x1 < a.x2 - e && a.y1 < b.y2 - e && b.y1 < a.y2 - e; }
  return { T, box, overlap };
});
