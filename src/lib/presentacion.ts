// Interacciones de la página de presentación. El cotizador no depende de este archivo.
import { MARCAS } from './catalogos';

const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const todos = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];

// Al recargar, algunos navegadores recuerdan la opción marcada. Por eso también se aplica al inicio.
const alElegir = (grupo: string, aplicar: (valor: string) => void) => {
  const caja = document.querySelector<HTMLElement>(grupo)!;
  caja.addEventListener('change', (e) => aplicar((e.target as HTMLInputElement).value));
  aplicar(caja.querySelector<HTMLInputElement>('input:checked')!.value);
};

// Pasa de una pantalla a otra con un fundido, si el navegador lo permite.
let listo = false;
const fundir = (cambio: () => void) => {
  if (listo && !quieto.matches && document.startViewTransition)
    document.startViewTransition(cambio);
  else cambio();
};

alElegir('[data-codigos]', (valor) => {
  for (const f of todos('[data-codigo]')) f.hidden = f.dataset.codigo !== valor;
});
alElegir('[data-momentos]', (valor) => {
  for (const f of todos('[data-momento]')) f.hidden = f.dataset.momento !== valor;
});
alElegir('[data-estados]', (valor) =>
  fundir(() => {
    for (const e of todos('[data-estado]')) e.hidden = e.dataset.estado !== valor;
  }),
);

// Comparador de marcas. Al cambiar de estado, la barra se queda en el mismo punto.
const componente = document.querySelector<HTMLElement>('#componente')!;
const barras = [...componente.querySelectorAll<HTMLInputElement>('[type=range]')];
const comparar = (valor: string) => {
  componente.style.setProperty('--corte', `${valor}%`);
  for (const barra of barras) barra.value = valor;
};
for (const barra of barras)
  barra.addEventListener('input', () => {
    componente.classList.remove('presenta');
    comparar(barra.value);
  });
comparar(quieto.matches ? '50' : '85');

// Si la persona vuelve de la pasarela, se muestra la marca con la que estaba pagando.
const enPago = MARCAS.find((marca) => {
  try {
    return JSON.parse(sessionStorage.getItem(`cotizador-hogar:${marca}`) ?? 'null')?.enPago;
  } catch {
    return false;
  }
});
if (enPago)
  document.querySelector<HTMLInputElement>(`[name=marca-viva][value=${enPago}]`)!.checked = true;
alElegir('[data-marcas]', (valor) =>
  fundir(() => {
    for (const c of todos('cotizador-hogar'))
      c.toggleAttribute('hidden', c.getAttribute('marca') !== valor);
  }),
);
listo = true;

// Las capturas se amplían aquí mismo. Se cierran con el botón, con un clic o con Escape.
const lupa = document.querySelector<HTMLDialogElement>('.lupa')!;
for (const enlace of document.querySelectorAll<HTMLAnchorElement>('[data-ampliar]'))
  enlace.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    const grande = lupa.querySelector('img')!;
    grande.src = enlace.href;
    grande.alt = enlace.querySelector('img')!.alt;
    lupa.querySelector('p')!.textContent = enlace.getAttribute('aria-label')!.split(': ')[1];
    lupa.showModal();
  });
lupa.addEventListener('click', () => lupa.close());

// Los fallos van sobre un arco que gira con el scroll. Sin movimiento, quedan como una lista.
const arco = document.querySelector<HTMLElement>('.arco')!;
const casos = [...arco.querySelectorAll<HTMLElement>('.fallos > li')];
if (!quieto.matches) {
  arco.classList.add('gira');
  arco.style.setProperty('--total', String(casos.length));
  casos.forEach((caso, i) => caso.style.setProperty('--i', String(i)));
  const recorrido = () => arco.offsetHeight - innerHeight;
  let actual = -1;
  const girar = () => {
    const avance = -arco.getBoundingClientRect().top / recorrido();
    const i = Math.min(casos.length - 1, Math.max(0, Math.floor(avance * casos.length)));
    if (i === actual) return;
    actual = i;
    arco.style.setProperty('--actual', String(i));
    casos.forEach((caso, n) => {
      caso.classList.toggle('activo', n === i);
      caso.querySelector('.caso')!.toggleAttribute('inert', n !== i);
    });
  };
  addEventListener('scroll', girar, { passive: true });
  addEventListener('resize', girar);
  girar();
  casos.forEach((caso, i) =>
    caso.querySelector('button')!.addEventListener('click', () => {
      const inicio = arco.getBoundingClientRect().top + scrollY;
      scrollTo({ top: inicio + ((i + 0.5) / casos.length) * recorrido() });
    }),
  );
}

if (enPago) document.querySelector(`cotizador-hogar[marca=${enPago}]`)!.scrollIntoView();

// Cada bloque aparece una sola vez, cuando llega a la pantalla.
const alVer = (elementos: Iterable<Element>, hacer: (e: Element) => void, margen: string) => {
  const vigia = new IntersectionObserver(
    (entradas) => {
      for (const { target, isIntersecting } of entradas)
        if (isIntersecting) {
          vigia.unobserve(target);
          hacer(target);
        }
    },
    { rootMargin: margen },
  );
  for (const e of elementos) vigia.observe(e);
};

if (!quieto.matches) {
  // Los títulos suben palabra por palabra desde su propia línea. La frase del reto se llena al bajar.
  for (const texto of todos('h2, .proteccion > h3, .declara')) {
    const letras = document.createTreeWalker(texto, NodeFilter.SHOW_TEXT);
    const nodos: Text[] = [];
    while (letras.nextNode()) nodos.push(letras.currentNode as Text);
    let n = 0;
    for (const nodo of nodos) {
      const partes = nodo.data.split(/(\s+)/).map((parte) => {
        if (!parte.trim()) return parte && ' ';
        const palabra = document.createElement('span');
        palabra.className = 'palabra';
        palabra.style.setProperty('--n', String(n++));
        const dentro = document.createElement('span');
        dentro.textContent = parte;
        palabra.append(dentro);
        return palabra;
      });
      nodo.replaceWith(...partes);
    }
    texto.style.setProperty('--palabras', String(n));
  }

  document.documentElement.classList.add('anima');
  const piezas = todos(
    '.reto > li, .herramientas > div, .editor, .parte, .ejemplo-filas, .respaldo li, .seguridad > div, .usos > *, .yo > div, .nueva-marca > *, .anexos > li',
  );
  for (const p of piezas) {
    p.classList.add('pieza');
    p.style.setProperty('--n', String([...p.parentElement!.children].indexOf(p)));
  }
  const ver = (e: Element) => e.classList.add('visto');
  alVer(piezas, ver, '0px 0px -8% 0px');
  alVer(todos('h2, .proteccion > h3, .idea, .mapa'), ver, '0px 0px -14% 0px');

  // La casa de la portada se mueve un poco con el cursor, como si se viera a través de un vidrio.
  const portada = document.querySelector<HTMLElement>('.portada')!;
  portada.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse')
      portada.style.setProperty('--mira', `${((e.clientX / innerWidth - 0.5) * -70).toFixed(1)}px`);
  });
  portada.addEventListener('pointerleave', () => portada.style.setProperty('--mira', '0px'));

  // La barra se mueve una vez para mostrar que se puede deslizar.
  alVer(
    componente.querySelectorAll('.comparar'),
    () => {
      if (barras[0].value !== '85') return;
      componente.classList.add('presenta');
      comparar('50');
    },
    '0px 0px -30% 0px',
  );
}
