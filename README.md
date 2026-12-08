# Cotizador de seguro de hogar

Un formulario para varias marcas. Guarda la cotización en Marketing Cloud y después crea el enlace de pago. Si un servicio falla, la cotización no se pierde.

Es mi prueba técnica para Ingeniero de Diseño. Las decisiones y sus razones están en [DECISIONES.md](DECISIONES.md).

## Cómo correrlo

Necesitas Node.js 22.13 o más nuevo.

1. Instala el proyecto y crea el archivo `.env`.

   ```bash
   npm install
   npm run configurar
   ```

2. Abre `.env` y completa `MC_CLIENT_ID` y `MC_CLIENT_SECRET` con las credenciales del paquete de la prueba. Revisa que `MC_DE_KEY` sea `LEADS_HOGAR`.

3. Copia `builder-ux-mock.json`, que viene en el mismo paquete, en la carpeta `api`. No está en el repositorio porque trae las credenciales.

4. Enciende la API simulada y deja esa terminal abierta.

   ```bash
   npm run mock
   ```

5. En otra terminal, construye el proyecto y enciende el servidor.

   ```bash
   npm run build
   npm start
   ```

6. Abre <http://127.0.0.1:4321>.

| Dirección | Qué abre |
| --- | --- |
| `/` | La presentación |
| `/seguros-bolivar` | El cotizador de Seguros Bolívar |
| `/jelpit` | El cotizador de Jelpit |
| `/ejemplo` | Una marca inventada, para comprobar que el formulario se reutiliza |

## Cómo funciona

1. La persona llena el formulario. El navegador revisa los datos.
2. El servidor los revisa otra vez y guarda una copia cifrada.
3. Pide un token y guarda la fila en la Data Extension `LEADS_HOGAR`.
4. Cuando la fila queda guardada, la persona ve el precio y elige un plan.
5. El servidor calcula el monto y pide el enlace de pago.

Si Marketing Cloud no responde, el servidor intenta cuatro veces. Después deja la cotización en una lista de espera y la envía cuando el servicio vuelve.

## Qué hay en cada carpeta

| Carpeta | Qué tiene |
| --- | --- |
| `src/componentes` | El formulario, sus estilos, los iconos y la ilustración |
| `src/temas` | Un archivo de tokens por marca |
| `src/lib` | Las reglas y las listas que usan el formulario y el servidor |
| `src/server` | Marketing Cloud, pagos, lista de espera, cifrado y registro |
| `src/pages` | La presentación, las páginas de cada marca y las rutas `/api` |
| `src/estilos` | El diseño de la presentación. Su movimiento está en `src/lib/presentacion.ts` |
| `public` | Fotos y capturas |
| `scripts` | Configurar, iniciar y revisar la lista de espera |
| `tests` | Las pruebas automáticas |

Cada archivo de código empieza con un comentario que dice qué hace.

## Cómo agregar una marca

1. Copia un archivo de `src/temas` y cambia el valor de los tokens.
2. Impórtalo en `src/temas/todos.css` y agrega su nombre en `src/lib/catalogos.ts`.
3. Usa `<cotizador-hogar marca="nueva-marca"></cotizador-hogar>`.

## Pruebas

```bash
npm test
```

Revisan datos mal escritos, caídas, duplicados, pagos y que el registro no tenga datos personales. En [DECISIONES.md](DECISIONES.md#las-pruebas-automáticas) está la razón de cada grupo.

## Otros comandos

| Comando | Para qué |
| --- | --- |
| `npm run dev` | Ver los cambios mientras edito |
| `npm run check` | Buscar errores de tipos |
| `npm run cola` | Ver cuántas cotizaciones están en espera |
| `node scripts/cola.mjs --detalle` | Ver cómo están guardadas en el disco, cifradas |
| `node scripts/cola.mjs --reintentar` | Enviar de nuevo las que quedaron para revisión |

## Antes de usarlo en producción

- **Confirmar pagos reales.** La API de la prueba crea el enlace, pero no avisa cuando alguien paga, así que ese aviso está simulado. Con una pasarela real se usa `SIMULAR_PAGO=false` y se programa la ruta que recibe su aviso firmado.
- **Verificar la identidad de quien cotiza**, por ejemplo con un código enviado al celular.
- **Poner los colores oficiales.** Los actuales son provisionales hasta tener los tokens del Figma.

## Uso de IA

Claude Code escribió el código y creó y corrió las pruebas. ChatGPT generó imágenes, como la pareja de la marca inventada y el portátil de la presentación. Yo definí el recorrido, tomé las decisiones y verifiqué el código.
