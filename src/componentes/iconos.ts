// Iconos de los campos. Son decorativos: el nombre del campo ya está en la etiqueta.
const icono = (trazo: string) =>
  `<svg class="icono" viewBox="0 0 24 24" aria-hidden="true"><path d="${trazo}"/></svg>`;

export const ICONOS = {
  nombres: icono(
    'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c.6-3.7 3.6-5.5 7.5-5.5s6.9 1.8 7.5 5.5',
  ),
  apellidos: icono(
    'M9 12a3.7 3.7 0 1 0 0-7.4A3.7 3.7 0 0 0 9 12zM2.5 20c.5-3.3 3-5 6.5-5s6 1.7 6.5 5M15.5 4.9a3.7 3.7 0 0 1 0 6.8M18 15.4c2 .7 3.2 2.3 3.5 4.6',
  ),
  tipoDocumento: icono(
    'M4.5 5h15A1.5 1.5 0 0 1 21 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5v-11A1.5 1.5 0 0 1 4.5 5zM8.5 11.5a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6zM5.7 15.8c.3-1.5 1.4-2.1 2.8-2.1s2.5.6 2.8 2.1M14.5 9.5h3.5M14.5 13.5h3.5',
  ),
  numeroDocumento: icono('M9.5 4L7.5 20M16.5 4l-2 16M4.5 9h16M3.5 15h16'),
  correo: icono(
    'M4.5 5h15A1.5 1.5 0 0 1 21 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5v-11A1.5 1.5 0 0 1 4.5 5zM3.5 7l8.5 6.2L20.5 7',
  ),
  celular: icono(
    'M8 2.5h8A1.5 1.5 0 0 1 17.5 4v16a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 20V4A1.5 1.5 0 0 1 8 2.5zM10.8 18.3h2.4',
  ),
  ciudad: icono(
    'M12 21.5s7-6.3 7-11.7a7 7 0 1 0-14 0c0 5.4 7 11.7 7 11.7zM12 12.3a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  ),
  valorInmueble: icono('M3 11.5L12 4l9 7.5M5.5 9.7V20h13V9.7M9.8 20v-5.5h4.4V20'),
} as const;
