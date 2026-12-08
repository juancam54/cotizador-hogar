// Ilustración del cotizador. Cada ventana corresponde a un campo y se enciende cuando el dato está bien.
// Los colores vienen de los tokens de la marca. Es decorativa: los lectores de pantalla la ignoran.

const ventana = (campo: string, x: number, y: number, ancho: number, alto: number) => `
  <g class="ventana" data-campo="${campo}">
    <rect class="vidrio" x="${x}" y="${y}" width="${ancho}" height="${alto}" rx="3"/>
    <path class="marco-ventana" d="M${x + ancho / 2} ${y}v${alto}M${x} ${y + alto / 2}h${ancho}"/>
  </g>`;

export const PAISAJE = `
  <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <circle class="astro" cx="1010" cy="250" r="74"/>
    <path class="nube" d="M120 330a34 34 0 0 1 34-34 52 52 0 0 1 98-14 40 40 0 0 1 62 48z"/>
    <path class="nube alta" d="M760 190a24 24 0 0 1 26-24 38 38 0 0 1 72-8 30 30 0 0 1 44 32z"/>
    <path class="lejos" d="M0 640C180 560 330 540 520 600s330 40 500-30 300-60 420-10v340H0z"/>
    <path class="medio" d="M0 730c210-90 420-70 640-10s450 30 800-70v250H0z"/>
    <path class="cerca" d="M0 800c240-60 520-64 780-24s440 24 660-16v140H0z"/>
  </svg>`;

export const CASA = `
  <svg class="casa" viewBox="0 0 440 340" aria-hidden="true">
    <path class="tronco" d="M34 330v-70M412 330v-52"/>
    <ellipse class="arbol" cx="34" cy="222" rx="30" ry="50"/>
    <ellipse class="arbol" cx="412" cy="250" rx="23" ry="38"/>
    <path class="techo" d="M208 52h24v60h-24z"/>
    <path class="lado" d="M250 206h124v124H250z"/>
    <path class="techo" d="M244 210v-44h104l40 44z"/>
    <path class="lado" d="M290 168h40v38h-40z"/>
    <path class="techo" d="M282 172l28-25 28 25z"/>
    <path class="pared" d="M72 132L160 52l90 80v198H72z"/>
    <path class="borde-techo" d="M54 144L160 46l108 98"/>
    ${ventana('nombres', 146, 92, 28, 28)}
    ${ventana('apellidos', 94, 154, 44, 46)}
    ${ventana('tipoDocumento', 184, 154, 44, 46)}
    ${ventana('numeroDocumento', 90, 242, 36, 46)}
    ${ventana('correo', 198, 242, 36, 46)}
    ${ventana('celular', 300, 178, 20, 20)}
    ${ventana('ciudad', 268, 242, 36, 46)}
    ${ventana('valorInmueble', 322, 242, 36, 46)}
    <g class="ventana" data-campo="autorizacion"><path class="puerta" d="M140 330v-66a22 22 0 0 1 44 0v66z"/><circle class="pomo" cx="175" cy="296" r="2.5"/></g>
    <path class="piso" d="M60 330h326"/>
  </svg>`;

// Foto en lugar de la casa. Debajo del título hay nueve cuadros y cada dato correcto enciende uno.
const CUADROS = [
  'nombres',
  'apellidos',
  'tipoDocumento',
  'numeroDocumento',
  'correo',
  'celular',
  'ciudad',
  'valorInmueble',
  'autorizacion',
];
const FOTO = `
  <div class="foto"></div>
  <div class="cuadros" aria-hidden="true">
    ${CUADROS.map((campo) => `<span data-campo="${campo}"></span>`).join('')}
  </div>`;

// Cada marca decide con el token --ch-foto si usa una foto o la casa.
export const imagenDe = (foto: string): { imagen: string; pista: string; conFoto: boolean } =>
  foto.trim().startsWith('url(')
    ? { imagen: FOTO, pista: 'Enciende un cuadro con cada dato que completas.', conFoto: true }
    : { imagen: CASA, pista: 'Enciende una luz con cada dato que completas.', conFoto: false };

// Trazo de la esquina. Cada marca decide si lo usa con --ch-trazo y --ch-trazo-ancho.
export const TRAZO = `
  <svg class="trazo" viewBox="0 0 240 200" aria-hidden="true">
    <path pathLength="1" d="M52-6C110 10 145 55 138 100c-6 35-33 55-58 53-30-3-40-28-35-41 10-24 55-34 93-12 32 18 46 52 104 92"/>
  </svg>`;
