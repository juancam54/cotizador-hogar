# Por qué lo hice así

Estas son las decisiones que tomé al hacer el cotizador, con la razón de cada una y lo que quedó pendiente.

## Con qué lo hice

Usé Astro para crear la página y el servidor. El cotizador es un Web Component hecho con TypeScript y CSS, que Astro muestra en la página. 

El cotizador se usa con una etiqueta HTML, `<cotizador-hogar>`, que recibe la marca. Su código no depende de Astro ni de librerías de interfaz, así que se puede llevar a un sitio hecho con otra herramienta. Ese sitio tendría que conectarse con este servidor, que es el que guarda la cotización y pide el pago.

La presentación también es una página. Así cuento el proceso y el cotizador se puede probar ahí mismo.

## La Data Extension

Una persona puede cotizar hoy, cambiar el valor de su casa mañana y cotizar otra vez. Si cada intento creara una fila, la empresa la tendría repetida y la podría llamar dos veces. Por eso la llave une tipo de documento, número y marca: si los tres coinciden, se actualiza la misma fila. A cambio, no queda el historial: si alguien cotizó por $200 millones y luego por $350, solo se ve la última. Si el negocio necesita todas, agregaría una segunda tabla con una fila por cotización.

No usé el correo como identificador porque una pareja puede compartirlo y sus datos se mezclarían. Tampoco quise que la cédula viajara en cada envío de correo. El `SubscriberKey` es un código que el servidor calcula con el documento y una clave secreta (HMAC). Con él, la tabla queda lista para enviar correos (sendable).

`LeadId` es distinto: es un código aleatorio para cada cotización. Si alguien cotiza en Jelpit y en Seguros Bolívar, tiene dos filas, dos códigos y dos pagos separados.

Los datos se guardan 12 meses desde la última cotización. Un seguro normalmente dura un año, así que a quien hoy se va con otra empresa se le puede escribir en el mes 11, antes de que renueve. Es mi propuesta y el área legal tendría que validarla.

De la autorización guardo que aceptó, cuándo y qué versión del texto leyó. El Decreto 1377 de 2013 pide conservar esa prueba. La casilla empieza desmarcada.

### Campos de `LEADS_HOGAR`

| Campo | Tipo | Longitud | Obligatorio | Valor por defecto |
| --- | --- | --- | --- | --- |
| `TipoDocumento` (llave) | Text | 2 | Sí | |
| `NumeroDocumento` (llave) | Text | 12 | Sí | |
| `Marca` (llave) | Text | 30 | Sí | |
| `SubscriberKey` | Text | 64 | Sí | |
| `LeadId` | Text | 36 | Sí | |
| `Nombres` | Text | 80 | Sí | |
| `Apellidos` | Text | 80 | Sí | |
| `Correo` | EmailAddress | 254 | Sí | |
| `Celular` | Text | 10 | Sí | |
| `Ciudad` | Text | 60 | Sí | |
| `ValorInmueble` | Decimal | 12,0 | Sí | |
| `AutorizacionDatos` | Boolean | | Sí | |
| `FechaAutorizacion` | Date | | Sí | |
| `VersionPolitica` | Text | 10 | Sí | |
| `UtmSource` | Text | 100 | No | |
| `UtmMedium` | Text | 100 | No | |
| `UtmCampaign` | Text | 100 | No | |
| `EstadoPago` | Text | 20 | Sí | `PENDIENTE` |
| `PlanPago` | Text | 12 | No | |
| `ComoNosConocio` | Text | 30 | No | |
| `MotivoEleccion` | Text | 30 | No | |
| `CanalPreferido` | Text | 30 | No | |
| `SolicitaAyuda` | Boolean | | No | `False` |
| `FechaCreacion` | Date | | Sí | Fecha actual |
| `FechaActualizacion` | Date | | Sí | Fecha actual |


- **`EstadoPago`** puede ser `PENDIENTE`, `ENLACE_CREADO`, `RECHAZADO` o `PAGADO`. Es el estado de la última cotización. Si la persona paga y después cotiza otra vez, vuelve a `PENDIENTE`, porque la nueva todavía no se ha pagado. El pago anterior ya no se ve en esta tabla. La segunda tabla también lo conservaría.
- **`LeadId`** es también la referencia que recibe la pasarela. Así se sabe a qué cotización corresponde cada pago.

## El recorrido

1. La persona llena dos pasos, **Sobre ti** y **Sobre tu casa**, y oprime **Ver precio**.
2. Ve una pantalla de carga mientras se guarda la cotización.
3. Aparece el precio. Elige si paga mensual, semestral o anual, o vuelve para cambiar sus datos.
4. Paga y ve **¡Pago exitoso!**.
5. Si quiere, responde tres preguntas.

Dividí el formulario en dos para pedir menos datos a la vez y darles más espacio a los campos. Cada paso se revisa antes de seguir, y en un computador cabe sin desplazarse.

El precio aparece antes del pago porque a eso vino la persona: a saber cuánto cuesta. Si vuelve del precio, el formulario está como lo dejó. Si recarga la página, encuentra su cotización. El navegador solo recuerda el código, no los datos personales.

La prueba da un precio fijo de $19.900 al mes. Los planes los agregué yo y no inventé descuentos: son $119.400 por 6 meses y $238.800 por 12. El navegador envía el plan y el servidor calcula el monto, así nadie puede cambiar el precio.

Debajo del precio está **¿Tienes alguna duda?**, para pedir que un asesor escriba o llame. También aparece si falla el pago.

### El pago de prueba

La pasarela de la prueba crea el enlace, pero ese enlace abre un texto sin botones y nunca avisa si alguien pagó. El recorrido se cortaba ahí. Hice una pantalla de pago de prueba para poder terminarlo, y en ella se lee que no hay ningún cobro. El enlace se sigue pidiendo a la API y se muestra en esa pantalla.

Esto se controla con `SIMULAR_PAGO=true`. Con `false`, la persona va directo al enlace de la pasarela. En los dos casos es el servidor el que dice si el pago quedó hecho, no el navegador. Si alguien vuelve con el botón Atrás, se le pregunta si terminó.

### Las preguntas del final

Son opcionales y van después del pago para no interrumpirlo.

| Pregunta | Para qué sirve |
| --- | --- |
| ¿Dónde nos encontraste? | Las UTM dicen de qué campaña vino el clic. Esto muestra lo que un enlace no detecta, como la recomendación de un amigo. |
| ¿Qué es lo más importante para ti al elegir un seguro? | Ventas y marketing saben qué destacar: precio, cobertura, confianza o facilidad. |
| Si necesitamos hablar contigo, ¿qué prefieres? | Se le escribe o se le llama por donde quiere. Si ya lo dijo al pedir ayuda, no se repite. |

## El diseño

Cada dato completo enciende una ventana de la casa, y la autorización enciende la puerta. Reemplaza la barra de progreso y tiene que ver con lo que se está asegurando.

Seguros Bolívar es de día y Jelpit es de noche, pero el formulario es el mismo. Los colores, la letra y los bordes salen del archivo de tokens de cada marca. El trazo verde de Jelpit también es un token.

La prueba dice que el formulario debe servir a cuatro marcas, así que inventé una tercera para comprobarlo. Necesitó un archivo de tokens y dos líneas. La hice muy distinta a propósito: tiene una foto en lugar de la casa, bordes rectos y otra letra.

El valor del inmueble se puede escribir o elegir con una barra. La barra da más espacio a los valores comunes para que sea fácil detenerse, por ejemplo, en 200 millones.

Los colores son provisionales. Los de Jelpit salen de una pieza de la marca y los de Seguros Bolívar los propuse yo. Pedí el Figma el 7 de diciembre. Cuando llegue, se cambian los valores en los archivos de tokens.

## Cuando algo falla

Si Marketing Cloud se cae, no se le puede pedir a la persona que vuelva más tarde, porque lo más probable es que no vuelva. Sus datos quedan cifrados en una lista de espera y el servidor los envía cuando el servicio responde. El pago solo se pide cuando la fila ya está guardada.

Al llegar a Marketing Cloud, la copia se borra. Durante 24 horas quedan solo el documento, la marca, el correo y la autorización, también cifrados, porque se necesitan para marcar el pago y guardar las respuestas. Al principio los tenía en memoria, pero se perdían si el servidor se reiniciaba entre la cotización y el pago.

| Qué falla | Qué hace el sistema | Qué ve la persona |
| --- | --- | --- |
| El token venció | Pide otro y sigue | "Estamos preparando tu cotización" |
| Un dato está mal | No lo guarda | El error junto al campo |
| Marketing Cloud no responde | Reintenta varias veces | "Estamos preparando tu cotización" |
| Sigue sin responder | Deja los datos en la lista de espera | "Recibimos tus datos. Estamos terminando de procesar tu cotización." |
| El pago se demora | Espera hasta 15 segundos | "Estamos preparando tu pago…" |
| El pago es rechazado | Conserva la cotización | "No pudimos crear el pago. Tu cotización quedó guardada.", con un botón para reintentar solo el pago |

## Las pruebas automáticas

Me concentré en lo que haría perder o repetir una cotización, y en los datos del formulario, que es por donde entra todo.

| Qué revisan | Ejemplos |
| --- | --- |
| Datos del formulario | Código escrito en el nombre, cédula incompleta, valor fuera del rango |
| Pagos | La pasarela rechaza o se demora, el monto lo calcula el servidor |
| No perder cotizaciones | El token vence, el servicio se cae, el servidor se apaga |
| No repetir cotizaciones | Doble clic, dos marcas, dos personas con el mismo correo |
| Preguntas del final | Las respuestas llegan a la misma fila sin borrar el pago |
| Registro del servidor | No aparecen datos personales ni tokens |

Se corren con `npm test`. No revisan las pantallas: ese recorrido se comprobó aparte, en el navegador.



## Uso de IA

Claude Code escribió el código, y creó y corrió las pruebas. Con ChatGPT generé imágenes, como la pareja de la marca inventada y el portátil de la presentación. Yo definí el recorrido, tomé las decisiones, pedí los cambios y verifiqué el código.

## Lo que falta para usarlo con clientes


- **Verificar la identidad.** Quien conozca la cédula de otra persona podría reemplazar su cotización. Lo resolvería con un código enviado al celular.
- **Confirmar los 12 meses.** Hay que revisar si Marketing Cloud los cuenta desde que se crea la fila o desde que se actualiza.
- **Poner los colores oficiales** cuando llegue el Figma.
