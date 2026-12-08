// Pasa por cada visita y agrega las cabeceras de seguridad.
import { defineMiddleware } from 'astro:middleware';

export const onRequest = defineMiddleware(async ({ url }, siguiente) => {
  // Astro trae una ruta para procesar imágenes. Aquí no se usa y tuvo un aviso de seguridad, así que se cierra.
  const r = url.pathname.startsWith('/_image')
    ? new Response(null, { status: 404 })
    : await siguiente();
  r.headers.set('X-Content-Type-Options', 'nosniff');
  r.headers.set('X-Frame-Options', 'DENY');
  r.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  return r;
});
