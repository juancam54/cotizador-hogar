// Estilos del componente. Todo lo que cambia entre marcas viene de los tokens (--ch-*).
const FLECHA = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 8'%3E%3Cpath d='M1 1.5l5 5 5-5' fill='none' stroke='%23666' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E")`;

const FLECHA_ARRIBA = FLECHA.replace('M1 1.5l5 5 5-5', 'M1 6.5l5-5 5 5');

export const estilos = `
:host { display: block; container-type: inline-size; color: var(--ch-color-texto); font-family: var(--ch-fuente); font-size: 1rem; font-weight: 500; line-height: 1.4; background: var(--ch-colina-cerca); }
*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }
p, h2, h3 { margin: 0; }
p { text-wrap: pretty; }

/* Escena */
.marco { display: grid; min-height: inherit; grid-template-rows: 14rem auto; }
.fondo { grid-area: 1 / 1; position: relative; overflow: hidden; background: linear-gradient(var(--ch-cielo-alto), var(--ch-cielo-bajo) 78%); }
.fondo svg { display: block; width: 100%; height: 100%; }
.trazo { position: absolute; top: 0; right: 0; width: var(--ch-trazo-ancho); pointer-events: none; }
.encabezado { padding-right: calc(var(--ch-trazo-ancho) * .75); }
.encabezado h2 { font-size: clamp(1.5rem, 7cqi, 1.75rem); }
.trazo path { fill: none; stroke: var(--ch-trazo); stroke-width: 7; stroke-linecap: round; stroke-dasharray: 1; animation: dibujar 1.4s .2s ease-in-out backwards; }
.astro { fill: var(--ch-astro); }
.nube { fill: var(--ch-nube); }
/* El cielo queda libre detrás del nombre de la marca. */
.nube:not(.alta) { display: none; }
.nube.alta { translate: 360px 20px; }
.lejos { fill: var(--ch-colina-lejos); }
.medio { fill: var(--ch-colina-medio); }
.cerca { fill: var(--ch-colina-cerca); }
.portada { grid-area: 1 / 1; position: relative; display: flex; flex-direction: column; align-items: center; padding: 1.25rem 1.25rem 0; color: var(--ch-color-sobre-cielo); }
.marca { align-self: flex-start; font-weight: 800; font-size: 1.5rem; line-height: 1.2; letter-spacing: -.02em; }
.lema, .pista { display: none; }
.casa { width: auto; height: 8.5rem; margin-top: auto; margin-bottom: 1.75rem; overflow: visible; }
.pared { fill: var(--ch-casa-pared); }
.lado { fill: var(--ch-casa-lado); }
.techo { fill: var(--ch-casa-techo); }
.borde-techo { fill: none; stroke: var(--ch-casa-techo); stroke-width: 15; stroke-linecap: round; stroke-linejoin: round; }
.arbol { fill: var(--ch-colina-medio); stroke: var(--ch-colina-cerca); stroke-width: 3; }
.tronco, .piso { fill: none; stroke: var(--ch-casa-techo); stroke-width: 5; stroke-linecap: round; }
.vidrio, .puerta { fill: var(--ch-ventana); transition: fill .45s ease-out; }
.marco-ventana { stroke: var(--ch-casa-pared); stroke-width: 2.5; fill: none; }
.pomo { fill: var(--ch-casa-pared); }
.luz .vidrio, .luz .puerta, .encendida .vidrio, .encendida .puerta { fill: var(--ch-luz); }
.cargando .vidrio { animation: latir 1.4s ease-in-out infinite alternate; }
.cargando .ventana:nth-of-type(3n) .vidrio { animation-delay: -.5s; }
.cargando .ventana:nth-of-type(3n + 1) .vidrio { animation-delay: -1s; }

/* Foto: solo en las marcas que definen --ch-foto. */
.con-foto { grid-template-rows: 17rem auto; }
.con-foto .fondo svg { display: none; }
.con-foto .portada { padding: 0; isolation: isolate; }
.con-foto .portada > * { position: relative; }
.con-foto .portada > .foto { position: absolute; z-index: -1; inset: 0; background: var(--ch-foto) 50% 25% / cover no-repeat; }
.con-foto .marca { padding: .75rem 1.25rem; font-size: 1.25rem; background: var(--ch-cielo-alto); }
.cuadros { display: grid; grid-template-columns: repeat(9, 1fr); gap: .375rem; align-self: stretch; margin: auto .75rem 2.5rem; }
.cuadros span { height: .5rem; background: var(--ch-color-fondo); transition: background-color .4s; }
.cuadros span.luz, .encendida .cuadros span { background: var(--ch-color-primario); }

/* Panel */
.panel { grid-area: 2 / 1; position: relative; align-self: start; width: calc(100% - 1.5rem); max-width: 35rem; margin: -1.75rem auto 1.5rem; padding: 1.5rem 1.25rem; background: var(--ch-color-fondo); border-radius: var(--ch-radio-panel); }
h2 { font-size: 1.75rem; font-weight: 700; line-height: 1.15; letter-spacing: -.015em; text-wrap: balance; }
h2 + p { margin-top: .25rem; }
h2:focus, h3:focus { outline: none; }
h3 { font-size: 1.125rem; font-weight: 700; line-height: 1.2; letter-spacing: 0; }
.suave { color: var(--ch-color-texto-suave); }
strong { font-weight: 700; color: var(--ch-color-texto); }
form { display: grid; gap: 1rem; margin-top: 1.125rem; }
fieldset { border: 0; margin: 0; padding: 0; min-width: 0; }
.grupo { display: grid; gap: 1.125rem; }
.oculto { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }

/* Pasos del formulario */
.etapas { display: grid; grid-template-columns: 1fr 1fr; gap: .75rem; margin: 1.25rem 0 1.5rem; padding: 0; list-style: none; font-size: .9375rem; color: var(--ch-color-texto-suave); }
.etapas li { display: flex; align-items: center; gap: .5rem; padding-bottom: .75rem; border-bottom: 4px solid var(--ch-color-borde-suave); transition: border-color .3s; }
.numero { display: grid; place-items: center; width: 1.625rem; height: 1.625rem; border-radius: 50%; background: var(--ch-color-suave); color: var(--ch-color-primario); font-size: .875rem; font-weight: 700; }
.etapas [aria-current], .etapas .hecha { border-color: var(--ch-color-primario); color: var(--ch-color-texto); }
.etapas [aria-current] { font-weight: 700; }
.etapas [aria-current] .numero, .hecha .numero { background: var(--ch-color-primario); color: var(--ch-color-sobre-primario); }
.avance { display: flex; gap: .75rem; margin-top: .5rem; }
.avance button { min-height: 3.25rem; font-size: 1.0625rem; }
.avance [data-seguir] { flex: 1; }

/* El valor de la casa es el dato más importante del segundo paso. */
.valor { padding: 1.125rem 1.25rem 1rem; background: var(--ch-color-suave); border-radius: calc(var(--ch-radio-campo) + 4px); }
.campo.valor .control input { min-height: 3.5rem; padding-left: 3rem; font-size: 1.625rem; font-weight: 800; letter-spacing: -.01em; color: var(--ch-color-primario); background-color: var(--ch-color-fondo); }
.campo.valor .control input::placeholder { font-size: 1.25rem; font-weight: 500; }
.valor .icono { width: 1.375rem; height: 1.375rem; }
.valor [type=range] { margin-top: .625rem; }
.campo { display: grid; gap: .375rem; align-content: start; min-width: 0; }
label, legend { font-weight: 500; font-size: 1rem; padding: 0; }
legend { font-weight: 700; }
.campo > label:not(.acepta) { font-size: .9375rem; color: var(--ch-color-texto); font-weight: 600; }
input:not([type=checkbox], [type=radio], [type=range]), select {
  width: 100%; min-height: 3.125rem; padding: 0 1rem; font: inherit; font-weight: 600; color: inherit; background-color: var(--ch-color-campo);
  border: 1.5px solid var(--ch-color-borde); border-radius: var(--ch-radio-campo); transition: border-color .15s, background-color .15s;
}
.control { position: relative; }
.icono { position: absolute; z-index: 1; left: .875rem; top: 50%; translate: 0 -50%; width: 1.125rem; height: 1.125rem; fill: none; stroke: var(--ch-color-primario); stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round; pointer-events: none; }
.campo .control input, .campo .control select { padding-left: 2.5rem; }
.prefijo { position: absolute; z-index: 1; left: 2.5rem; top: 0; bottom: 0; display: flex; align-items: center; font-weight: 700; pointer-events: none; }
.moneda { position: absolute; z-index: 1; right: 1rem; top: 0; bottom: 0; display: flex; align-items: center; color: var(--ch-color-texto-suave); font-weight: 700; pointer-events: none; }
.campo .moneda + input { padding-right: 3.5rem; }
.campo .prefijo + input { padding-left: 4.75rem; }
[type=range] { --avance: 0%; appearance: none; width: 100%; height: 1.5rem; margin: .125rem 0 -.25rem; background: none; cursor: grab; border-radius: 999px; }
[type=range]:active { cursor: grabbing; }
[type=range]::-webkit-slider-runnable-track { height: .5rem; border-radius: 999px; background: linear-gradient(to right, var(--ch-color-primario) var(--avance), var(--ch-color-borde-suave) var(--avance)); }
[type=range]::-webkit-slider-thumb { appearance: none; width: 1.625rem; height: 1.625rem; margin-top: -.5625rem; border-radius: 50%; border: 4px solid var(--ch-color-fondo); background: var(--ch-color-primario); box-shadow: 0 0 0 1.5px var(--ch-color-primario); }
[type=range]::-moz-range-track { height: .5rem; border-radius: 999px; background: var(--ch-color-borde-suave); }
[type=range]::-moz-range-progress { height: .5rem; border-radius: 999px; background: var(--ch-color-primario); }
[type=range]::-moz-range-thumb { width: 1.125rem; height: 1.125rem; border-radius: 50%; border: 4px solid var(--ch-color-fondo); background: var(--ch-color-primario); box-shadow: 0 0 0 1.5px var(--ch-color-primario); }
.limites { display: flex; justify-content: space-between; font-size: .875rem; color: var(--ch-color-texto-suave); }
select { appearance: none; padding-right: 2rem; white-space: nowrap; overflow: hidden; background-image: ${FLECHA}; background-repeat: no-repeat; background-position: right .75rem center; background-size: .75rem; text-overflow: ellipsis; }
select:has(option[value='']:checked) { color: var(--ch-color-texto-suave); font-weight: 450; }
/* Lista con el estilo de la marca. Si el navegador no lo permite, queda la lista del sistema. */
@supports (appearance: base-select) {
  select, ::picker(select) { appearance: base-select; }
  select { display: flex; align-items: center; cursor: pointer; }
  select::picker-icon { display: none; }
  select:open { background-image: ${FLECHA_ARRIBA}; }
  ::picker(select) {
    /* Abre hacia abajo. Solo sube si abajo no caben tres opciones. */
    position-area: block-end span-inline-end; position-try-order: normal; position-try-fallbacks: flip-block;
    margin: .375rem 0; padding: .375rem; min-height: 9rem; max-height: min(18.5rem, 100% - .75rem); overflow-y: auto; color: var(--ch-color-texto); background: var(--ch-color-fondo);
    border: 1.5px solid var(--ch-color-borde-suave); border-radius: calc(var(--ch-radio-campo) + 2px); box-shadow: 0 12px 28px -8px color-mix(in srgb, var(--ch-color-texto) 35%, transparent);
    scrollbar-width: thin; scrollbar-color: var(--ch-color-borde) transparent;
  }
  option { display: flex; align-items: center; gap: .5rem; min-height: 2.75rem; padding: .25rem .875rem; border-radius: calc(var(--ch-radio-campo) - 4px); cursor: pointer; }
  option[value=''] { display: none; }
  option:hover, option:focus-visible { background: var(--ch-color-suave); color: var(--ch-color-primario); outline: none; }
  option:focus-visible { box-shadow: inset 0 0 0 2px var(--ch-color-primario); }
  option:checked { font-weight: 700; color: var(--ch-color-primario); }
  option::checkmark { order: 1; margin-left: auto; }
}
::placeholder { color: var(--ch-color-texto-suave); opacity: 1; font-weight: 450; }
input:hover, select:hover { border-color: var(--ch-color-primario); }
input:not([type=checkbox], [type=radio], [type=range]):focus, select:focus { background-color: var(--ch-color-fondo); border-color: var(--ch-color-primario); }
:focus-visible { outline: 3px solid var(--ch-color-primario); outline-offset: 2px; }
[aria-invalid=true] { border-color: var(--ch-color-error) !important; }
.error { color: var(--ch-color-error); font-size: .875rem; font-weight: 600; }
.error:empty { display: none; }
.acepta { display: grid; grid-template-columns: 1.25rem 1fr; gap: .625rem; font-weight: 500; cursor: pointer; font-size: .9375rem; color: var(--ch-color-texto-suave); }
.acepta input { width: 1.25rem; height: 1.25rem; margin: 0; accent-color: var(--ch-color-primario); }
[type=checkbox][aria-invalid=true] { outline: 2px solid var(--ch-color-error); }
details { font-size: .9375rem; color: var(--ch-color-texto-suave); padding-left: 1.875rem; }
summary { cursor: pointer; color: var(--ch-color-primario); font-weight: 600; padding: .125rem 0; width: fit-content; }

button, .boton {
  display: inline-flex; align-items: center; justify-content: center; gap: .625rem; min-height: 2.875rem; padding: .5rem 1.5rem;
  font: inherit; font-size: 1rem; font-weight: 700; text-decoration: none; cursor: pointer; border: 0; border-radius: var(--ch-radio-boton);
  background: var(--ch-color-boton); color: var(--ch-color-sobre-boton); transition: background-color .15s, scale .1s;
}
button:hover, .boton:hover { background: var(--ch-color-boton-activo); }
button:active, .boton:active { scale: .98; }
button.borde { background: none; color: var(--ch-color-primario); box-shadow: inset 0 0 0 1.5px currentColor; }
button.borde:hover { background: var(--ch-color-fondo); }
form > div > button[type=submit], .resumen .acciones button { width: 100%; }
.acciones { display: flex; flex-wrap: wrap; gap: .625rem; margin-top: 1rem; }
.aviso { padding: .625rem .875rem; border-radius: var(--ch-radio-campo); border: 1.5px solid var(--ch-color-error); color: var(--ch-color-error); font-weight: 600; font-size: .9375rem; }

/* Precio */
.precio { font-size: clamp(3rem, 15cqi, 4rem); font-weight: 800; line-height: .95; letter-spacing: -.02em; margin: 1rem 0 0; color: var(--ch-color-primario); font-variant-numeric: lining-nums; white-space: nowrap; }
.volver { min-height: 2.25rem; margin: -.5rem 0 .25rem -.375rem; padding: .25rem .75rem .25rem .25rem; gap: .25rem; font-size: .9375rem; font-weight: 500; background: none; color: var(--ch-color-primario); }
.volver:hover { background: var(--ch-color-suave); }
.volver svg { width: 1.125rem; height: 1.125rem; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.planes { margin-top: 1rem; }
.planes > div { display: grid; grid-template-columns: repeat(3, 1fr); gap: .25rem; margin-top: .375rem; padding: .25rem; background: var(--ch-color-suave); border-radius: var(--ch-radio-boton); }
.planes label { position: relative; text-align: center; cursor: pointer; }
.planes input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; margin: 0; cursor: pointer; }
.planes span { display: grid; place-items: center; min-height: 2.375rem; border-radius: calc(var(--ch-radio-boton) - .25rem); transition: background-color .15s, color .15s; }
.planes label:hover span { color: var(--ch-color-primario); }
.planes input:checked + span { background: var(--ch-color-primario); color: var(--ch-color-sobre-primario); font-weight: 700; }
.planes input:focus-visible + span { outline: 3px solid var(--ch-color-primario); outline-offset: 2px; }
.periodo { font-size: 1.125rem; font-weight: 700; margin: .25rem 0 0; }
.encendida .pista { visibility: hidden; }
dl + p { margin-top: .625rem; font-size: .9375rem; }
dl { margin: .875rem 0 0; border-top: 1.5px solid var(--ch-color-suave); font-size: 1rem; }
dl div { display: flex; justify-content: space-between; gap: 1rem; padding: .5rem 0; border-bottom: 1.5px solid var(--ch-color-suave); }
dt { color: var(--ch-color-texto-suave); }
dd { margin: 0; font-weight: 700; text-align: right; }

.etiqueta { width: fit-content; margin-bottom: .75rem; padding: .25rem .75rem; border-radius: var(--ch-radio-boton); background: var(--ch-color-suave); color: var(--ch-color-primario); font-size: .9375rem; font-weight: 700; }
.enlace { margin-top: 1rem; padding: 0; }
.enlace p { margin-top: .25rem; overflow-wrap: anywhere; }

/* Ayuda y preguntas */
.ayuda { margin-top: 1rem; padding: 1rem; background: var(--ch-color-suave); border-radius: var(--ch-radio-campo); font-size: .9375rem; }
.ayuda h3 { margin-bottom: .25rem; }
.ayuda > button { margin-top: .75rem; min-height: 2.5rem; font-size: .9375rem; }
.ayuda form { margin-top: 1rem; }
.preguntas { margin-top: 1.125rem; padding-top: 1.125rem; border-top: 1.5px solid var(--ch-color-suave); gap: 1rem; }
.preguntas h3 { margin-bottom: .25rem; }
.opciones { display: flex; flex-wrap: wrap; gap: .375rem; margin-top: .375rem; }
.opcion { position: relative; font-weight: 500; cursor: pointer; }
.opcion input { position: absolute; inset: 0; opacity: 0; margin: 0; cursor: pointer; }
.opcion span { display: flex; align-items: center; min-height: 2.375rem; padding: .125rem .875rem; background: var(--ch-color-fondo); border: 1.5px solid var(--ch-color-borde); border-radius: var(--ch-radio-boton); transition: background-color .15s, border-color .15s; font-size: .9375rem; }
.opcion:hover span { border-color: var(--ch-color-primario); }
.opcion input:checked + span { background: var(--ch-color-primario); border-color: var(--ch-color-primario); color: var(--ch-color-sobre-primario); }
.opcion input:focus-visible + span { outline: 3px solid var(--ch-color-primario); outline-offset: 2px; }

/* Estados */
.giro { width: 1.25rem; height: 1.25rem; border-radius: 50%; border: 2.5px solid var(--ch-color-primario); border-right-color: transparent; animation: girar .8s linear infinite; flex: none; }
.carga { display: grid; align-content: center; justify-items: center; min-height: 14rem; text-align: center; }
.giro.grande { width: 2.5rem; height: 2.5rem; border-width: 4px; margin-bottom: 1.25rem; }
.estado { display: flex; align-items: center; gap: .75rem; margin-top: 1.25rem; }
.chulo { width: 2.75rem; height: 2.75rem; margin: 0 auto .75rem; color: var(--ch-color-exito); display: block; }
.chulo ~ h2, .chulo ~ p { text-align: center; text-wrap: balance; }
.chulo ~ .estado { justify-content: center; }
.chulo circle { fill: currentColor; }
.chulo path { fill: none; stroke: var(--ch-color-fondo); stroke-width: 4.5; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 36; animation: trazar .35s .1s ease-out backwards; }
@keyframes dibujar { from { stroke-dashoffset: 1; } }
@keyframes girar { to { transform: rotate(1turn); } }
@keyframes trazar { from { stroke-dashoffset: 36; } }
@keyframes latir { to { fill: var(--ch-ventana); } }

@container (min-width: 34rem) {
  .panel { padding: 1.5rem 1.75rem; }
  .ayuda { display: grid; grid-template-columns: 1fr auto; column-gap: 1.25rem; align-items: center; }
  .ayuda > * { grid-column: 1; }
  .ayuda > button { grid-area: 1 / 2 / 3 / 3; margin: 0; }
  .ayuda > form { grid-column: 1 / -1; }
  .panel { padding: 1.75rem 2rem; }
  .trazo { width: calc(var(--ch-trazo-ancho) * 1.35); }
  .encabezado { padding-right: var(--ch-trazo-ancho); }
  .grupo:not(.casa-datos) { grid-template-columns: 1fr 1fr; column-gap: 1rem; }
}
@container (min-width: 62rem) {
  .marco { grid-template: auto / minmax(0, 1fr) minmax(0, 35rem); column-gap: clamp(2rem, 5cqi, 5rem); padding-right: clamp(2rem, 5cqi, 6rem); }
  .fondo { grid-area: 1 / 1 / 2 / 3; margin-right: calc(-1 * clamp(2rem, 5cqi, 6rem)); }
  .fondo, .portada { position: sticky; top: 0; height: var(--ch-alto, 100svh); max-height: 100%; }
  .portada { align-items: flex-start; padding: 1.75rem 0 0 clamp(2rem, 5cqi, 6rem); }
  .marca { font-size: 1.375rem; }
  /* El panel tapa la derecha: el sol y las nubes se mueven al lado de la casa. */
  .astro { translate: -370px 150px; }
  .nube.alta { translate: -190px -90px; }
  .lema { display: block; margin-top: clamp(1.5rem, 7svh, 5rem); max-width: 9em; font-size: clamp(2.75rem, 4.6cqi, 4.5rem); font-weight: 700; line-height: 1.02; letter-spacing: -.025em; text-wrap: balance; }
  .pista { display: block; margin-top: 1.25rem; max-width: 24em; font-size: 1.0625rem; font-weight: 500; }
  .casa { align-self: center; height: auto; width: 100%; min-height: 0; flex: 0 1 24rem; margin-bottom: 5.5svh; }
  .con-foto { grid-template-rows: auto; }
  .con-foto .lema, .con-foto .pista, .con-foto .cuadros { width: min(100%, 31rem); max-width: none; margin: 0; padding-inline: clamp(2rem, 5cqi, 6rem) 1.5rem; background: var(--ch-cielo-alto); }
  .con-foto .marca { padding: 1.25rem 1.5rem 1.25rem clamp(2rem, 5cqi, 6rem); }
  .con-foto .lema { margin-top: auto; padding-top: 1.75rem; font-size: clamp(2.5rem, 3.4cqi, 3.5rem); }
  .con-foto .pista { padding-top: .75rem; font-size: 1rem; }
  .con-foto .cuadros { align-self: flex-start; padding-block: 1.25rem 2rem; }
  .con-foto .cuadros span { height: .875rem; background: color-mix(in srgb, var(--ch-color-sobre-cielo) 16%, transparent); }
  .con-foto .cuadros span.luz, .con-foto.encendida .cuadros span { background: var(--ch-color-primario); }
  .con-foto.encendida .pista { display: none; }
  .panel { grid-area: 1 / 2; align-self: center; width: 100%; margin: 1rem 0; }
}
/* Portátiles con poca altura: todo cabe sin desplazarse. */
@media (max-height: 45rem) {
  @container (min-width: 62rem) {
    .portada { padding-top: 1.25rem; }
    .lema { margin-top: 1.25rem; }
    .con-foto .lema { margin-top: auto; padding-top: 1.25rem; }
    .con-foto .cuadros { padding-block: .875rem 1.25rem; }
    .panel { margin: .5rem 0; padding: 1rem 1.5rem; }
    form { gap: .625rem; margin-top: .625rem; }
    .etapas { margin: .75rem 0 1rem; }
    .grupo { row-gap: .875rem; }
    .avance { margin-top: .25rem; }
    .valor { padding: .625rem 1rem .5rem; }
    .campo.valor .control input { min-height: 3rem; }
    .valor [type=range] { margin-top: .25rem; }
    .casa-datos { row-gap: .625rem; }
    .precio { margin-top: .625rem; }
    .planes { margin-top: .625rem; }
    dl div { padding: .375rem 0; }
    .ayuda { margin-top: .75rem; padding: .75rem 1rem; }
    .ayuda form { margin-top: .75rem; }
    .chulo { width: 2.25rem; height: 2.25rem; margin-bottom: .5rem; }
    .preguntas { margin-top: .75rem; padding-top: .75rem; gap: .75rem; }
    .opcion span { min-height: 2.125rem; }
  }
}
@media (prefers-reduced-motion: reduce) { .chulo path, .trazo path, .cargando .vidrio { animation: none; } .giro { animation-duration: 2.5s; } * { transition: none !important; } }
`;
