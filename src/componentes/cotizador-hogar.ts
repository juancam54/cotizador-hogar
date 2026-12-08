// <cotizador-hogar marca="jelpit"></cotizador-hogar>
// <cotizador-hogar marca="jelpit" paso="final"></cotizador-hogar> es el regreso desde la pasarela.
// <cotizador-hogar marca="jelpit" paso="pago"></cotizador-hogar> es la pantalla de pago de prueba.
// Formulario de cotización. Solo habla con nuestro servidor: aquí no hay llaves ni tokens.
import {
  CIUDADES,
  esPlan,
  PLANES,
  precioDe,
  PREGUNTAS,
  type Plan,
  VALOR_MAXIMO,
  VALOR_MINIMO,
  VERSION_POLITICA,
} from '../lib/catalogos';
import { validar, type Errores } from '../lib/validacion';
import { imagenDe, PAISAJE, TRAZO } from './escena';
import { estilos } from './estilos';
import { ICONOS } from './iconos';

type Campo = keyof Errores;
interface Respuesta {
  http: number;
  estado?: string;
  leadId?: string;
  url?: string;
  plan?: Plan;
  simulado?: boolean;
  errores?: Errores;
}

const CAMPOS: Campo[] = [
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
// El formulario va en dos pasos. Los campos que no están aquí son del segundo.
const PASO_1: Campo[] = [
  'nombres',
  'apellidos',
  'tipoDocumento',
  'numeroDocumento',
  'correo',
  'celular',
];
const TITULOS = {
  1: [
    'Cotiza tu seguro de hogar',
    'Primero, cuéntanos sobre ti. <strong>Todos los datos son obligatorios.</strong>',
    'Continuar',
  ],
  2: [
    'Ahora, cuéntanos de tu casa',
    'Es lo último que necesitamos para mostrarte el precio.',
    'Ver precio',
  ],
} as const;
type Etapa = keyof typeof TITULOS;
const esperar = (ms: number) => new Promise((listo) => setTimeout(listo, ms));

const pesos = (n: number) => `$ ${n.toLocaleString('es-CO')}`;

// La barra no es lineal: da más espacio a los valores comunes que a los muy altos.
const PASOS = 200;
const RANGO = VALOR_MAXIMO / VALOR_MINIMO;
const valorDeBarra = (paso: number) => {
  const valor = VALOR_MINIMO * RANGO ** (paso / PASOS);
  const redondeo = valor < 500_000_000 ? 5_000_000 : 50_000_000;
  return Math.round(valor / redondeo) * redondeo;
};
const barraDeValor = (valor: number) =>
  Math.round(
    (PASOS * Math.log(Math.min(Math.max(valor, VALOR_MINIMO), VALOR_MAXIMO) / VALOR_MINIMO)) /
      Math.log(RANGO),
  );

const campo = (nombre: keyof typeof ICONOS, etiqueta: string, control: string, extra = '') => `
  <div class="campo${nombre === 'valorInmueble' ? ' valor' : ''}">
    <label for="${nombre}">${etiqueta}</label>
    <div class="control">${ICONOS[nombre]}${control
      .replace(
        '<input',
        `<input id="${nombre}" name="${nombre}" aria-describedby="error-${nombre}" required`,
      )
      .replace(
        '<select',
        `<select id="${nombre}" name="${nombre}" aria-describedby="error-${nombre}" required`,
      )}</div>
    ${extra}
    <span class="error" id="error-${nombre}"></span>
  </div>`;

const FORMULARIO = `
  ${TRAZO}<div class="encabezado"><h2 tabindex="-1"></h2><p class="suave" data-entrada></p></div>
  <ol class="etapas"><li><span class="numero">1</span>Sobre ti</li><li><span class="numero">2</span>Sobre tu casa</li></ol>
  <form novalidate>
    <fieldset class="grupo" data-etapa="1"><legend class="oculto">Sobre ti</legend>
    ${campo('nombres', 'Nombres', '<input autocomplete="given-name" maxlength="80" placeholder="Ej.: Juan">')}
    ${campo('apellidos', 'Apellidos', '<input autocomplete="family-name" maxlength="80" placeholder="Ej.: Pérez">')}
    ${campo(
      'tipoDocumento',
      'Tipo de documento',
      `<select><option value="">Elige una opción</option>
      <option value="CC">Cédula de ciudadanía</option><option value="CE">Cédula de extranjería</option><option value="PA">Pasaporte</option></select>`,
    )}
    ${campo('numeroDocumento', 'Número de documento', '<input inputmode="numeric" autocomplete="off" maxlength="16" placeholder="Ej.: 1010101010">')}
    ${campo('correo', 'Correo electrónico', '<input type="email" autocomplete="email" maxlength="254" placeholder="Ej.: juan@correo.com">')}
    ${campo('celular', 'Celular', '<span class="prefijo">+57</span><input type="tel" autocomplete="tel-national" maxlength="18" placeholder="300 123 4567">')}
    </fieldset>
    <fieldset class="grupo casa-datos" data-etapa="2"><legend class="oculto">Sobre tu casa</legend>
    ${campo('ciudad', 'Ciudad', `<select><option value="">Elige una ciudad</option>${CIUDADES.map((c) => `<option>${c}</option>`).join('')}</select>`)}
    ${campo(
      'valorInmueble',
      'Valor aproximado del inmueble',
      '<span class="moneda">COP</span><input inputmode="numeric" autocomplete="off" maxlength="18" placeholder="Ej.: $ 200.000.000">',
      `<input type="range" id="barra" min="0" max="${PASOS}" value="0" aria-label="Desliza para elegir el valor aproximado del inmueble en pesos colombianos" aria-valuetext="Sin elegir">
      <div class="limites" aria-hidden="true"><span>$50 millones</span><span>$3.000 millones</span></div>`,
    )}
    <div class="campo permiso">
      <label class="acepta"><input type="checkbox" id="autorizacion" name="autorizacion" aria-describedby="error-autorizacion" required>
        <span><strong>Autorizo el tratamiento de mis datos personales</strong> para recibir esta cotización y que me contacten sobre ella.</span></label>
      <span class="error" id="error-autorizacion"></span>
      <details><summary>Leer la autorización</summary>
        <p>Usaremos tus datos para preparar la cotización, crear el enlace de pago y contactarte sobre este seguro. Los guardamos hasta 12 meses después de tu última cotización. Puedes pedir que los consultemos, corrijamos o eliminemos. Texto de prueba, versión ${VERSION_POLITICA}.</p></details>
    </div>
    </fieldset>
    <p class="aviso" role="alert" hidden></p>
    <div class="avance"><button type="button" class="borde" data-atras>Volver</button><button type="submit" data-seguir></button></div>
  </form>`;

const CHULO =
  '<svg class="chulo" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="28"/><path d="M17 29l8 8 15-17"/></svg>';

const CARGANDO = `<div class="carga"><span class="giro grande"></span>
  <h2 tabindex="-1">Estamos preparando tu cotización</h2>
  <p class="suave">Guardamos tus datos y enseguida te mostramos el precio.</p></div>`;

const pregunta = (nombre: keyof typeof PREGUNTAS, titulo: string = PREGUNTAS[nombre].texto) => {
  const { opciones } = PREGUNTAS[nombre];
  return `<fieldset><legend>${titulo}</legend><div class="opciones">
    ${Object.entries(opciones)
      .map(
        ([valor, etiqueta]) =>
          `<label class="opcion"><input type="radio" name="${nombre}" value="${valor}"><span>${etiqueta}</span></label>`,
      )
      .join('')}
  </div></fieldset>`;
};

const VOLVER = (texto: string) => `<button type="button" class="volver" data-volver>
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5L8 12l6.5 6.5"/></svg>${texto}</button>`;

const PRECIO = `
  ${VOLVER('Cambiar mis datos')}
  <h2 tabindex="-1">Este es el precio de tu seguro</h2>
  <fieldset class="planes"><legend>¿Cada cuánto quieres pagar?</legend><div>
    ${Object.entries(PLANES)
      .map(
        ([id, { nombre }]) =>
          `<label><input type="radio" name="plan" value="${id}"><span>${nombre}</span></label>`,
      )
      .join('')}
  </div></fieldset>
  <div role="status"><p class="precio" data-precio></p><p class="periodo" data-periodo></p><p class="suave" data-detalle></p></div>
  <dl><div><dt>Ciudad</dt><dd data-ciudad></dd></div><div><dt>Valor de tu casa</dt><dd data-valor></dd></div></dl>
  <p class="suave"><strong>Tu cotización ya quedó guardada.</strong></p>
  <div class="acciones"><button type="button" data-pagar>Pagar</button></div>`;

const AYUDA = `
  <section class="ayuda">
    <h3 tabindex="-1">¿Tienes alguna duda?</h3>
    <p class="suave">Si necesitas ayuda con tu pago o tienes preguntas sobre el seguro, un asesor te puede contactar.</p>
    <button type="button" class="borde" aria-expanded="false">Hablar con un asesor</button>
    <form hidden>
      ${pregunta('canalPreferido', '¿Por dónde prefieres que te contactemos?')}
      <p class="aviso" role="alert" hidden></p>
      <div><button type="submit">Pedir que me contacten</button></div>
    </form>
  </section>`;

// Recuerda la cotización en esta pestaña, para las preguntas del final. No guarda datos personales.
interface Recuerdo {
  leadId: string;
  canal?: boolean;
  enPago?: boolean;
  plan?: Plan;
  enlace?: string;
}
const recuperar = (marca: string | null): Recuerdo | null => {
  try {
    return JSON.parse(sessionStorage.getItem(`cotizador-hogar:${marca}`) ?? 'null');
  } catch {
    return null;
  }
};

const recordar = (marca: string | null, dato: Recuerdo) => {
  const previo = recuperar(marca);
  const junto = previo?.leadId === dato.leadId ? { ...previo, ...dato } : dato;
  try {
    sessionStorage.setItem(`cotizador-hogar:${marca}`, JSON.stringify(junto));
  } catch {
    /* El navegador no lo permite. */
  }
};

async function pedir(ruta: string, cuerpo?: unknown, tiempoMs = 60_000): Promise<Respuesta> {
  try {
    const r = await fetch(ruta, {
      ...(cuerpo
        ? {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(cuerpo),
            keepalive: true,
          }
        : {}),
      signal: AbortSignal.timeout(tiempoMs),
    });
    return { ...(await r.json()), http: r.status };
  } catch {
    return { http: 0 };
  }
}

class CotizadorHogar extends HTMLElement {
  #raiz = this.attachShadow({ mode: 'open' });
  #marco = document.createElement('div');
  #panel = document.createElement('div');
  #casa = { ciudad: '', valor: '' };
  #plan: Plan = 'MENSUAL';
  #formulario: ChildNode[] = [];
  #utm = new URLSearchParams(location.search);
  #clave = '';
  #ultimoEnvio = '';
  #enviando = false;
  #etapa: Etapa = 1;

  connectedCallback() {
    if (this.#panel.isConnected) return;
    const hoja = new CSSStyleSheet();
    hoja.replaceSync(estilos);
    this.#raiz.adoptedStyleSheets = [hoja];
    this.#panel.className = 'panel';
    const { imagen, pista, conFoto } = imagenDe(
      getComputedStyle(this).getPropertyValue('--ch-foto'),
    );
    this.#marco.className = conFoto ? 'marco con-foto' : 'marco';
    this.#marco.innerHTML = `<div class="fondo">${PAISAJE}</div>
      <div class="portada"><div class="marca"><slot name="marca"></slot></div>
        <p class="lema">Tu casa,<br>bien protegida</p>
        <p class="pista">${pista}</p>${imagen}</div>`;
    this.#marco.append(this.#panel);
    this.#raiz.append(this.#marco);
    if (this.#panel.firstChild) return;
    const recuerdo = recuperar(this.getAttribute('marca'));
    // Si vuelve de la pasarela sin pagar, encuentra el plan que había elegido.
    if (recuerdo?.enPago && esPlan(recuerdo.plan)) this.#plan = recuerdo.plan;
    if (recuerdo && this.getAttribute('paso') === 'final')
      void this.#confirmarPago(recuerdo.leadId);
    else if (recuerdo?.enPago && this.getAttribute('paso') === 'pago')
      this.#mostrarPagoDePrueba(recuerdo);
    else if (recuerdo?.enPago) this.#mostrarRegreso(recuerdo.leadId);
    else if (recuerdo && recuerdo.enPago === undefined) void this.#retomar(recuerdo.leadId);
    else this.#mostrarFormulario();
    window.addEventListener('pageshow', this.#alVolver);
  }

  disconnectedCallback() {
    window.removeEventListener('pageshow', this.#alVolver);
  }

  // El botón Atrás del navegador puede mostrar la página tal como estaba antes de ir a la pasarela.
  #alVolver = (e: PageTransitionEvent) => {
    const recuerdo = recuperar(this.getAttribute('marca'));
    if (e.persisted && recuerdo?.enPago && this.getAttribute('paso') !== 'pago')
      this.#mostrarRegreso(recuerdo.leadId);
  };

  // Si la persona recarga la página, encuentra su cotización donde iba y no un formulario vacío.
  async #retomar(leadId: string) {
    const { estado } = await pedir(`/api/leads/${leadId}`, undefined, 5_000);
    if (estado === 'GUARDADO' || estado === 'PENDIENTE')
      this.#mostrarCotizacion(leadId, estado, false);
    else this.#mostrarFormulario();
  }

  #uno<T extends HTMLElement = HTMLElement>(selector: string): T {
    return this.#panel.querySelector<T>(selector)!;
  }

  // Cambia de paso y lleva el foco al título, para que el lector de pantalla lo anuncie.
  // Al abrir la página no se mueve el foco.
  #mostrar(html: string, enfocar = true) {
    this.#panel.innerHTML = html;
    // Fuera del formulario, la casa queda con todas las luces encendidas.
    this.#marco.classList.add('encendida');
    this.#marco.classList.toggle('cargando', html.includes('giro'));
    if (enfocar) {
      this.#entrar(this.#panel.children);
      this.#uno('h2').focus();
    }
  }

  // Lo nuevo entra con un movimiento corto. Al devolverse, entra desde el otro lado.
  #entrar(elementos: Iterable<Element>, desde = '0 12px') {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    [...elementos].forEach((e, i) =>
      e.animate(
        [
          { opacity: 0, translate: desde },
          { opacity: 1, translate: '0 0' },
        ],
        {
          duration: 320,
          delay: Math.min(i, 5) * 50,
          easing: 'cubic-bezier(.2, .8, .2, 1)',
          fill: 'backwards',
        },
      ),
    );
  }

  // ---------- Paso 1: datos ----------

  #mostrarFormulario() {
    this.#panel.innerHTML = FORMULARIO;
    const form = this.#uno<HTMLFormElement>('form');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (this.#etapa === 1) this.#continuar();
      else void this.#enviar();
    });
    this.#uno('[data-atras]').addEventListener('click', () => {
      this.#irAEtapa(1);
      this.#uno('h2').focus();
    });
    this.#irAEtapa(1);
    form.addEventListener('focusout', (e) => {
      const c = e.target as HTMLInputElement;
      if (c.name === 'valorInmueble' && /^[\d.$ ]+$/.test(c.value)) {
        const numero = Number(c.value.replace(/\D/g, ''));
        c.value = numero ? pesos(numero) : '';
      }
      if (c.name === 'celular') {
        const numero = c.value.replace(/^ *[+]57/, '').replace(/ /g, '');
        c.value = /^[0-9]{10}$/.test(numero)
          ? numero.replace(/([0-9]{3})([0-9]{3})([0-9]{4})/, '$1 $2 $3')
          : c.value;
      }
      // No se marca error en un campo que la persona todavía no llenó.
      if (c.name && c.type !== 'checkbox' && c.value) this.#revisar(c.name as Campo);
    });
    const barra = this.#uno<HTMLInputElement>('#barra');
    const valor = this.#uno<HTMLInputElement>('#valorInmueble');
    form.addEventListener('input', (e) => {
      const c = this.#soloNumeros(e.target as HTMLInputElement);
      if (c === barra) {
        valor.value = pesos(valorDeBarra(Number(barra.value)));
        this.#revisar('valorInmueble');
      } else if (c === valor) {
        barra.value = String(barraDeValor(Number(valor.value.replace(/[^0-9]/g, ''))));
      }
      if (c === barra || c === valor) {
        barra.style.setProperty('--avance', `${(Number(barra.value) / PASOS) * 100}%`);
        barra.setAttribute('aria-valuetext', valor.value || 'Sin elegir');
      }
      this.#encender();
      if (c.getAttribute('aria-invalid') === 'true') this.#revisar(c.name as Campo);
    });
  }

  #irAEtapa(etapa: Etapa) {
    const cambia = etapa !== this.#etapa;
    this.#etapa = etapa;
    const [titulo, entrada, boton] = TITULOS[etapa];
    this.#uno('h2').textContent = titulo;
    this.#uno('[data-entrada]').innerHTML = entrada;
    this.#uno('[data-seguir]').textContent = boton;
    this.#uno('[data-atras]').hidden = etapa === 1;
    this.#avisar('');
    for (const g of this.#panel.querySelectorAll<HTMLElement>('[data-etapa]'))
      g.hidden = g.dataset.etapa !== String(etapa);
    if (cambia)
      this.#entrar(
        this.#panel.querySelectorAll(`[data-etapa="${etapa}"] > .campo`),
        etapa === 1 ? '-24px 0' : '24px 0',
      );
    this.#panel.querySelectorAll('.etapas li').forEach((li, i) => {
      li.classList.toggle('hecha', i + 1 < etapa);
      if (i + 1 === etapa) li.setAttribute('aria-current', 'step');
      else li.removeAttribute('aria-current');
    });
  }

  // Solo revisa los datos del primer paso.
  #continuar() {
    const r = validar(this.#leer());
    const errores: Errores = r.ok ? {} : r.errores;
    for (const nombre of PASO_1) this.#pintarError(nombre, errores[nombre]);
    const primero = PASO_1.find((nombre) => errores[nombre]);
    if (primero) return this.#uno(`#${primero}`).focus();
    this.#irAEtapa(2);
    this.#uno('h2').focus();
  }

  // Una ventana por campo: se enciende cuando el dato está bien.
  #encender() {
    const r = validar(this.#leer());
    for (const nombre of CAMPOS)
      this.#marco
        .querySelector(`[data-campo=${nombre}]`)!
        .classList.toggle('luz', r.ok || !r.errores[nombre]);
  }

  #leer(): Record<string, unknown> {
    const datos: Record<string, unknown> = Object.fromEntries(
      new FormData(this.#uno<HTMLFormElement>('form')),
    );
    return {
      ...datos,
      autorizacion: this.#uno<HTMLInputElement>('#autorizacion').checked,
      versionPolitica: VERSION_POLITICA,
      marca: this.getAttribute('marca'),
      utmSource: this.#utm.get('utm_source') ?? '',
      utmMedium: this.#utm.get('utm_medium') ?? '',
      utmCampaign: this.#utm.get('utm_campaign') ?? '',
    };
  }

  #pintarError(nombre: Campo, mensaje = '') {
    this.#uno(`#error-${nombre}`).textContent = mensaje;
    this.#uno(`#${nombre}`).setAttribute('aria-invalid', String(Boolean(mensaje)));
  }

  #revisar(nombre: Campo) {
    const r = validar(this.#leer());
    this.#pintarError(nombre, r.ok ? '' : r.errores[nombre]);
  }

  #pintarErrores(errores: Errores) {
    for (const nombre of CAMPOS) this.#pintarError(nombre, errores[nombre]);
    const primero = CAMPOS.find((nombre) => errores[nombre]);
    if (primero) {
      // El servidor puede encontrar un error en un dato del primer paso.
      this.#irAEtapa(PASO_1.includes(primero) ? 1 : 2);
      this.#uno(`#${primero}`).focus();
    } else this.#avisar('No pudimos enviar la cotización. Recarga la página e intenta de nuevo.');
  }

  #avisar(mensaje: string) {
    const aviso = this.#uno('.aviso');
    aviso.textContent = mensaje;
    aviso.hidden = !mensaje;
  }

  async #enviar() {
    if (this.#enviando) return;
    this.#avisar('');
    const datos = this.#leer();
    const revision = validar(datos);
    if (!revision.ok) return this.#pintarErrores(revision.errores);

    // Mismos datos, misma clave: si la persona reintenta, el servidor sabe que es el mismo envío.
    const envio = JSON.stringify(datos);
    if (envio !== this.#ultimoEnvio) this.#clave = crypto.randomUUID();
    this.#ultimoEnvio = envio;

    this.#casa = {
      ciudad: revision.datos.ciudad,
      valor: `${pesos(revision.datos.valorInmueble)} COP`,
    };
    this.#enviando = true;
    // El formulario se guarda aparte: si algo falla, vuelve con todo lo que la persona escribió.
    this.#formulario = [...this.#panel.childNodes];
    this.#mostrar(CARGANDO);
    // La carga dura al menos un segundo para que no sea un parpadeo.
    const [r] = await Promise.all([
      pedir('/api/leads', { ...datos, claveEnvio: this.#clave }),
      esperar(1_000),
    ]);
    this.#enviando = false;

    if (r.leadId && r.estado) return this.#mostrarCotizacion(r.leadId, r.estado);
    this.#volverAlFormulario();
    if (r.errores) return this.#pintarErrores(r.errores);
    this.#avisar(
      r.http === 429
        ? 'Hiciste varios intentos seguidos. Espera un minuto y vuelve a intentar.'
        : 'No pudimos conectarnos. Tus datos siguen aquí: intenta de nuevo en un momento.',
    );
  }

  // Vuelve con todo lo que la persona escribió. Si la página se recargó, empieza de nuevo.
  #volverAlFormulario() {
    if (this.#formulario.length > 0) this.#panel.replaceChildren(...this.#formulario);
    else this.#mostrarFormulario();
    this.#marco.classList.remove('encendida', 'cargando');
  }

  // En estos campos no se pueden escribir letras. Si alguien lo intenta, el aviso explica qué va ahí.
  #soloNumeros(c: HTMLInputElement): HTMLInputElement {
    const sobra: Record<string, RegExp> = {
      numeroDocumento: /[^0-9]/g,
      celular: /[^0-9+ ]/g,
      valorInmueble: /[^0-9.$ ]/g,
    };
    const antes = c.value;
    const limpio = sobra[c.name] ? antes.replace(sobra[c.name]!, '') : antes;
    if (limpio !== antes) {
      const lugar = Math.max(0, (c.selectionStart ?? 0) - (antes.length - limpio.length));
      c.value = limpio;
      c.setSelectionRange(lugar, lugar);
      if (/\p{L}/u.test(antes)) this.#revisar(c.name as Campo);
    }
    return c;
  }

  // ---------- Paso 2: precio, pago y ayuda ----------

  #mostrarCotizacion(leadId: string, estado: string, enfocar = true) {
    if (estado === 'REEMPLAZADO') return this.#mostrarReemplazado();
    recordar(this.getAttribute('marca'), { leadId });
    this.#mostrar(
      `<div class="resumen" aria-live="polite">${
        estado === 'GUARDADO'
          ? PRECIO
          : `${CHULO}
      <h2 tabindex="-1">Recibimos tus datos</h2>
      ${
        estado === 'REVISION'
          ? '<p class="suave">Nuestro equipo los va a revisar. No tienes que enviarlos otra vez.</p>'
          : `<p class="suave">Estamos terminando de procesar tu cotización. No tienes que enviarla otra vez.</p>
          <p class="estado"><span class="giro"></span><span>Si dejas esta página abierta, aquí aparecerá tu precio.</span></p>`
      }`
      }</div>${AYUDA}`,
      enfocar,
    );

    const resumen = this.#uno('.resumen');
    resumen.addEventListener('click', (e) => {
      const boton = (e.target as HTMLElement).closest('button');
      if (boton?.hasAttribute('data-pagar')) void this.#irAlPago(leadId);
      if (boton?.hasAttribute('data-volver')) {
        this.#volverAlFormulario();
        this.#irAEtapa(1);
        this.#uno('h2').focus();
      }
    });
    resumen.addEventListener('change', (e) => {
      const { value } = e.target as HTMLInputElement;
      if (esPlan(value)) {
        this.#plan = value;
        this.#pintarPrecio();
        this.#entrar([this.#uno('[data-precio]')]);
      }
    });
    this.#activarAyuda(leadId);

    if (estado === 'GUARDADO') this.#pintarPrecio();
    else if (estado === 'PENDIENTE') void this.#esperarGuardado(leadId, resumen);
  }

  #pintarPrecio() {
    const { periodo, detalle } = PLANES[this.#plan];
    this.#uno<HTMLInputElement>(`[name=plan][value=${this.#plan}]`).checked = true;
    this.#uno('[data-precio]').textContent = pesos(precioDe(this.#plan));
    this.#uno('[data-periodo]').textContent = `COP ${periodo}`;
    this.#uno('[data-detalle]').textContent = detalle;
    // Si la página se recargó, estos datos ya no están en el navegador.
    this.#uno('dl').hidden = !this.#casa.ciudad;
    this.#uno('[data-ciudad]').textContent = this.#casa.ciudad;
    this.#uno('[data-valor]').textContent = this.#casa.valor;
  }

  #activarAyuda(leadId: string) {
    const ayuda = this.#uno('.ayuda');
    const boton = ayuda.querySelector('button')!;
    const form = ayuda.querySelector('form')!;
    boton.addEventListener('click', () => {
      form.hidden = !form.hidden;
      boton.setAttribute('aria-expanded', String(!form.hidden));
      if (!form.hidden) form.querySelector('input')!.focus();
    });
    this.#alResponder(form, leadId, { solicitaAyuda: true }, () => {
      recordar(this.getAttribute('marca'), { leadId, canal: true });
      ayuda.innerHTML =
        '<h3 tabindex="-1">Listo, recibimos tu solicitud</h3><p class="suave">Un asesor te contactará por el medio que elegiste.</p>';
      ayuda.querySelector('h3')!.focus();
    });
  }

  // Envía las opciones marcadas y avisa si no se pudieron guardar.
  #alResponder(
    form: HTMLFormElement,
    leadId: string,
    extra: Record<string, unknown>,
    listo: () => void,
    vencida = 'Esta cotización ya no está activa, así que no pudimos guardar tu respuesta.',
  ) {
    let enviando = false;
    const boton = form.querySelector('[type=submit]')!;
    const texto = boton.textContent;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (enviando) return;
      this.#avisar('');
      const respuestas = Object.fromEntries(new FormData(form));
      if (Object.keys(respuestas).length === 0)
        return this.#avisar('Elige una opción para continuar.');
      enviando = true;
      boton.textContent = 'Enviando…';
      const r = await pedir(`/api/leads/${leadId}/respuestas`, { ...respuestas, ...extra }, 10_000);
      enviando = false;
      boton.textContent = texto;
      if (!form.isConnected) return;
      if (r.http === 200) listo();
      else
        this.#avisar(
          r.http === 410
            ? vencida
            : 'No pudimos guardar tu respuesta. Intenta de nuevo en un momento.',
        );
    });
  }

  // Solo cambia el resumen, para no cerrar la ayuda si la persona la está usando.
  async #esperarGuardado(leadId: string, resumen: HTMLElement) {
    while (true) {
      await esperar(4_000);
      if (!resumen.isConnected) return;
      const { estado } = await pedir(`/api/leads/${leadId}`, undefined, 10_000);
      if (!resumen.isConnected) return;
      if (estado === 'REVISION') return this.#mostrarRevision();
      if (estado === 'REEMPLAZADO') return this.#mostrarReemplazado();
      if (estado === 'GUARDADO') {
        resumen.innerHTML = PRECIO;
        this.#pintarPrecio();
        this.#marco.classList.remove('cargando');
        return;
      }
    }
  }

  #mostrarRevision() {
    this.#mostrar(`${CHULO}<h2 tabindex="-1">Gracias, ya tenemos todo</h2>
      <p class="suave">Nuestro equipo va a revisar tus datos. No tienes que enviarlos otra vez.</p>`);
  }

  #mostrarReemplazado() {
    this.#mostrar(`<h2 tabindex="-1">Tienes una cotización más reciente</h2>
      <p class="suave">Continúa desde la última que enviaste. Esta ya no está activa.</p>`);
  }

  // ---------- Paso 3: pago ----------

  async #irAlPago(leadId: string) {
    this.#mostrar(`<div class="carga"><span class="giro grande"></span>
      <h2 tabindex="-1">Estamos preparando tu pago</h2>
      <p class="suave">Puede tardar unos segundos. <strong>No cierres esta página.</strong></p></div>`);

    // El servidor calcula el monto: aquí solo se envía el plan elegido.
    const r = await pedir('/api/pago', { leadId, plan: this.#plan });

    if (r.estado === 'PAGADO') return this.#mostrarExito(leadId, r);
    if (r.estado === 'LEAD_SIN_GUARDAR') return this.#mostrarCotizacion(leadId, 'PENDIENTE');
    if (r.estado === 'ENLACE_CREADO' && r.url) {
      recordar(this.getAttribute('marca'), {
        leadId,
        enPago: true,
        plan: this.#plan,
        enlace: r.url,
      });
      // La pasarela de la prueba no tiene pantalla de pago. En modo de prueba se usa una propia.
      const destino = r.simulado ? `/${this.getAttribute('marca')}/pago` : r.url;
      this.#mostrar(`<div class="pago"><h2 tabindex="-1">Te estamos llevando al pago</h2>
        <p class="suave">Si la página no abre, usa este botón.</p><div class="acciones"><a class="boton">Ir al pago</a></div></div>`);
      this.#uno<HTMLAnchorElement>('a').href = destino;
      location.assign(destino);
      return;
    }
    if (r.estado === 'REEMPLAZADO') return this.#mostrarReemplazado();

    this
      .#mostrar(`<div class="pago">${VOLVER('Volver al precio')}<h2 tabindex="-1">No pudimos crear el pago</h2>
      <p><strong>Tu cotización quedó guardada.</strong> ${
        r.estado === 'RECHAZADO'
          ? 'La pasarela rechazó la solicitud y no se hizo ningún cobro.'
          : 'La pasarela no respondió a tiempo.'
      } Puedes intentarlo otra vez sin llenar el formulario.</p>
      <div class="acciones"><button type="button" data-pagar>Reintentar el pago</button></div></div>${AYUDA}`);
    this.#activarAyuda(leadId);
    this.#uno('[data-pagar]').addEventListener('click', () => void this.#irAlPago(leadId));
    this.#uno('[data-volver]').addEventListener('click', () =>
      this.#mostrarCotizacion(leadId, 'GUARDADO'),
    );
  }

  // Hace el papel de la pasarela. Con una pasarela real, esta pantalla no se usa.
  #mostrarPagoDePrueba({ plan = 'MENSUAL', enlace = '' }: Recuerdo) {
    this.#mostrar(`<div class="pago"><p class="etiqueta">Pago de prueba</p>
      <h2 tabindex="-1">Revisa y confirma tu pago</h2>
      <p class="suave">Esta pantalla simula la pasarela. <strong>No pide tarjeta y no hace ningún cobro.</strong></p>
      <p class="precio">${pesos(precioDe(plan))}</p><p class="periodo">COP ${PLANES[plan].periodo}</p>
      <dl><div><dt>Seguro</dt><dd>Hogar</dd></div><div><dt>Plan</dt><dd>${PLANES[plan].nombre}</dd></div></dl>
      <div class="acciones"><button type="button" data-simular>Simular pago</button><button type="button" class="borde" data-cancelar>Cancelar</button></div>
      <details class="enlace"><summary>Ver el enlace que creó la API</summary><p></p></details></div>`);
    this.#uno('.enlace p').textContent = enlace;
    this.#uno('[data-simular]').addEventListener('click', () =>
      location.assign(`/${this.getAttribute('marca')}/gracias`),
    );
    this.#uno('[data-cancelar]').addEventListener('click', () => history.back());
  }

  // ---------- Paso 4: resultado del pago y preguntas finales ----------

  // La persona volvió de la pasarela con el botón Atrás. No se asume que pagó.
  #mostrarRegreso(leadId: string) {
    this.#mostrar(`<div class="pago"><h2 tabindex="-1">¿Terminaste tu pago?</h2>
      <p class="suave">Tu cotización sigue guardada.</p>
      <div class="acciones"><button type="button" data-listo>Sí, ya pagué</button><button type="button" class="borde" data-volver>Volver al precio</button></div></div>${AYUDA}`);
    this.#uno('[data-listo]').addEventListener('click', () => void this.#confirmarPago(leadId));
    this.#uno('[data-volver]').addEventListener('click', () =>
      this.#mostrarCotizacion(leadId, 'GUARDADO'),
    );
    this.#activarAyuda(leadId);
  }

  // El servidor es quien dice si el pago quedó hecho, no el navegador.
  async #confirmarPago(leadId: string) {
    this.#mostrar(
      '<div class="carga"><span class="giro grande"></span><h2 tabindex="-1">Estamos confirmando tu pago</h2><p class="suave">Un momento…</p></div>',
    );
    const [r] = await Promise.all([
      pedir('/api/pago/confirmacion', { leadId }, 15_000),
      esperar(1_000),
    ]);
    if (r.estado === 'PAGADO') return this.#mostrarExito(leadId, r);

    this
      .#mostrar(`<div class="pago"><h2 tabindex="-1">Todavía no tenemos la confirmación de tu pago</h2>
      <p class="suave">Si ya pagaste, <strong>no pagues otra vez</strong>: la confirmación puede tardar unos minutos.</p>
      <div class="acciones"><button type="button" data-listo>Consultar de nuevo</button><button type="button" class="borde" data-volver>Aún no he pagado</button></div></div>${AYUDA}`);
    this.#uno('[data-listo]').addEventListener('click', () => void this.#confirmarPago(leadId));
    this.#uno('[data-volver]').addEventListener('click', () =>
      this.#mostrarCotizacion(leadId, 'GUARDADO'),
    );
    this.#activarAyuda(leadId);
  }

  #mostrarExito(leadId: string, { plan = 'MENSUAL', simulado }: Respuesta) {
    recordar(this.getAttribute('marca'), { leadId, enPago: false });
    // Si ya dijo cómo contactarlo al pedir ayuda, no se le pregunta otra vez.
    const canal = recuperar(this.getAttribute('marca'))?.canal;
    const nombres = (Object.keys(PREGUNTAS) as (keyof typeof PREGUNTAS)[]).filter(
      (n) => !(canal && n === 'canalPreferido'),
    );
    this.#mostrar(`${CHULO}<h2 tabindex="-1">¡Pago exitoso!</h2>
      <p>Recibimos tu pago de <strong>${pesos(precioDe(plan))} COP</strong> ${PLANES[plan].periodo}. Gracias por elegirnos.</p>
      ${simulado ? '<p class="suave">Este es un pago de prueba. <strong>No se hizo ningún cobro.</strong></p>' : ''}
      <form class="preguntas"><div><h3>Ayúdanos a mejorar tu experiencia</h3><p class="suave">Son ${nombres.length} preguntas rápidas y opcionales.</p></div>
        ${nombres.map((n) => pregunta(n)).join('')}
        <p class="aviso" role="alert" hidden></p>
        <div><button type="submit">Enviar respuestas</button></div></form>`);
    this.#alResponder(
      this.#uno<HTMLFormElement>('form'),
      leadId,
      {},
      () =>
        this.#mostrar(
          `${CHULO}<h2 tabindex="-1">Gracias, guardamos tus respuestas</h2><p class="suave"><strong>Tu pago quedó registrado.</strong> Ya puedes cerrar esta página.</p>`,
        ),
      'Tu pago quedó registrado, pero ya pasó el tiempo para guardar estas respuestas. No tienes que hacer nada más.',
    );
  }
}

if (!customElements.get('cotizador-hogar'))
  customElements.define('cotizador-hogar', CotizadorHogar);
