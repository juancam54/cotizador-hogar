// Valores permitidos. Los usan el formulario y el servidor.

// Para agregar una marca: una línea aquí, un archivo de tokens y su importación en src/temas/todos.css.
export const NOMBRES_MARCA = {
  'seguros-bolivar': 'Seguros Bolívar',
  jelpit: 'Jelpit',
  ejemplo: 'Marca de ejemplo',
} as const;
export type Marca = keyof typeof NOMBRES_MARCA;
export const MARCAS = Object.keys(NOMBRES_MARCA) as Marca[];

export const TIPOS_DOCUMENTO = ['CC', 'CE', 'PA'] as const;

// Supuesto: la prueba no trae la lista de ciudades. Se usan ciudades principales de Colombia.
export const CIUDADES = [
  'Armenia',
  'Barranquilla',
  'Bogotá',
  'Bucaramanga',
  'Cali',
  'Cartagena',
  'Cúcuta',
  'Ibagué',
  'Manizales',
  'Medellín',
  'Montería',
  'Neiva',
  'Pasto',
  'Pereira',
  'Popayán',
  'Santa Marta',
  'Sincelejo',
  'Tunja',
  'Valledupar',
  'Villavicencio',
] as const;

export const VALOR_MINIMO = 50_000_000;
export const VALOR_MAXIMO = 3_000_000_000;

// Preguntas opcionales del final. La del canal también se usa cuando la persona pide ayuda.
export const PREGUNTAS = {
  comoNosConocio: {
    texto: '¿Dónde nos encontraste?',
    columna: 'ComoNosConocio',
    opciones: {
      REDES: 'Redes sociales',
      REFERIDO: 'Un amigo o familiar',
      BUSCADOR: 'Búsqueda en Google',
      PUBLICIDAD: 'Un anuncio',
      ASESOR: 'Un asesor',
    },
  },
  motivoEleccion: {
    texto: '¿Qué es lo más importante para ti al elegir un seguro?',
    columna: 'MotivoEleccion',
    opciones: {
      PRECIO: 'El precio',
      COBERTURA: 'Lo que cubre',
      CONFIANZA: 'La confianza en la marca',
      FACILIDAD: 'Que sea fácil y rápido',
    },
  },
  canalPreferido: {
    texto: 'Si necesitamos hablar contigo, ¿qué prefieres?',
    columna: 'CanalPreferido',
    opciones: { WHATSAPP: 'WhatsApp', LLAMADA: 'Llamada', CORREO: 'Correo' },
  },
} as const;

// Cambia cuando cambie el texto que acepta la persona.
export const VERSION_POLITICA = '1.0';

// Precio mensual ficticio de la prueba, en COP. La página lo muestra y el servidor lo cobra:
// nunca se recibe desde el navegador.
export const PRECIO_MENSUAL = 19_900;

// Supuesto: la prueba solo da el precio mensual. Los otros planes lo multiplican, sin descuento.
export const PLANES = {
  MENSUAL: { nombre: 'Mensual', meses: 1, periodo: 'al mes', detalle: 'Pagas mes a mes.' },
  SEMESTRAL: {
    nombre: 'Semestral',
    meses: 6,
    periodo: 'por 6 meses',
    detalle: 'Un solo pago que cubre 6 meses.',
  },
  ANUAL: {
    nombre: 'Anual',
    meses: 12,
    periodo: 'por 12 meses',
    detalle: 'Un solo pago que cubre todo el año.',
  },
} as const;
export type Plan = keyof typeof PLANES;
export const esPlan = (v: unknown): v is Plan => typeof v === 'string' && Object.hasOwn(PLANES, v);
export const precioDe = (plan: Plan): number => PRECIO_MENSUAL * PLANES[plan].meses;
