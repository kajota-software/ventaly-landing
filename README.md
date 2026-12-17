# Ventaly · landing

Next.js 16, CSS propio, sin Tailwind. La landing es estática; el servidor solo guarda
el formulario en MongoDB y sirve el panel admin y el portal de clientes.

## Configuración

Todo lo que hay que completar va en el archivo **`.env`** (plantilla en `.env.example`):
WhatsApp, calendario, Pixel, GA4, redes y correo.
`site.config.ts` los lee. Los valores quedan fijos al compilar: después de cambiar el
`.env`, volvé a correr `npm run build`. En el hosting (Vercel, Netlify, Cloudflare)
cargá las mismas variables en su panel, porque el `.env` no se sube a git. Los testimonios en video van en
**`content/testimonials.ts`** (el bloque se oculta mientras el array esté vacío).

## Comandos

```bash
npm run dev     # desarrollo en http://localhost:3000
npm run build   # compila para producción
npm start       # sirve lo compilado
```

## Publicar en Vercel

1. Importá el repositorio y cargá **todas** las variables del `.env` en Settings → Environment Variables.
2. En MongoDB Atlas → Network Access, permití `0.0.0.0/0` (Vercel usa IPs variables).

## Panel admin

- Se entra en `https://tu-dominio/<ADMIN_PATH>/`. Cualquier otra dirección da 404. No la enlacés ni la
  pongás en `robots.txt`. Para cambiarla, cambiá `ADMIN_PATH`.
- **Usuarios:** colección `usuarios`, con la contraseña en hash (scrypt con sal). Cada quien cambia la suya
  en "Mi cuenta"; eso cierra sus otras sesiones.
- **Crear el admin o recuperar su contraseña:** `npm run admin` (usa la base del `.env`).
- **Sesiones:** colección `sesiones`, 7 días. Desactivar a un usuario (`activo: false`) o cambiarle el rol
  tiene efecto inmediato.
- 5 intentos fallidos desde una misma IP bloquean el acceso 15 minutos.

### Secciones

El menú lateral se arma en `app/[acceso]/(privado)/layout.tsx` (`MODULOS`), agrupado por módulo y según los permisos.

- **Inicio:** números del mes, ingresos de los últimos 6 meses, vencimientos a 15 días y leads sin contactar.
- **Clientes:** la ficha sale de `content/cliente.ts`; para pedir un dato nuevo, agregalo ahí. "Convertir en
  cliente" (en el lead) crea la ficha con sus respuestas y marca el lead como ganado.
- **Finanzas (ingresos y gastos, servicios que pago):** colecciones `movimientos` y `servicios`; categorías en `content/contabilidad.ts`. Las sumas
  usan `monto_crc`: los pagos en dólares guardan su tipo de cambio. Registrar una mensualidad o el pago de un
  servicio corre la fecha siguiente. Borrar el movimiento no la devuelve. Es control interno, no factura electrónica.
- Las fechas de pago son texto `AAAA-MM-DD` (`lib/fecha.ts`), para que la zona horaria no las mueva.

### Roles

Están en `lib/permisos.ts`: `admin`, `empleado` y `cliente`. Hoy solo se usa `admin`; `empleado` ve
leads, pero no clientes ni finanzas. Reglas al agregar cosas:

- Cada página y cada acción del panel empieza con `requirePermiso("...")` (`lib/auth.ts`). Se pregunta por
  un permiso, nunca por un rol.
- `cliente` no puede entrar al panel interno; solo al portal.

## Cotizaciones

Panel → Cotizaciones. Solo `admin` (`cotizaciones:ver` y `cotizaciones:editar`). Pruebas: `npm test`.

- `lib/cotizaciones/cotizacion-calculo.ts` · fórmulas, las mismas en la pantalla y en el servidor. El servidor siempre
  recalcula; `leer.ts` revisa lo que llega del navegador.
- `lib/cotizaciones/cotizacion-pdf.tsx` · el PDF. Los datos pasan siempre por `armarDatosPdf`, que deja afuera horas y
  margen. Se genera en cada visita y no se guarda.
- `lib/cotizaciones/fuentes/` · Geist con el símbolo ₡, creadas con `scripts/crear-fuentes.py`. Van en
  `outputFileTracingIncludes` (`next.config.ts`): sin eso, el PDF falla en Vercel.
- Un borrador usa los Ajustes de hoy. Al enviarla se congelan precios y textos; para cambiarla se crea otra versión con
  el mismo número. "Vencida" no se guarda: se calcula.
- Colecciones: `cotizaciones`, `ajustes_cotizacion` (un documento) y `contadores` (consecutivo por año).
- Al aceptar se puede crear el cliente. Los pagos futuros quedan en sus notas, no en `movimientos`, que es solo dinero recibido.

## Portal de clientes

Se entra en `/clientes/ingresar/` (sin enlaces públicos y con `noindex`). La sesión va en otra cookie que la del panel.

- **Regla principal:** cada página y acción de `app/clientes/` empieza con `requireCliente()` y filtra por el
  `cliente_id` de la sesión, nunca por un id que venga del navegador. Las lecturas están en `lib/portal.ts` y
  eligen qué campos salen: borradores, notas internas y notas de grabación no se envían.
- **Acceso:** `lib/acceso.ts`. Los enlaces sirven una vez (invitación 7 días, contraseña olvidada 1 hora) y en la
  colección `enlaces` solo se guarda su hash. Cambiar el correo de un cliente elimina su cuenta: hay que invitarlo de nuevo.
- **Aprobaciones:** tarjetas y guiones son `piezas`. Cada cambio de contenido sube `version`; `aprobaciones` guarda
  quién, cuándo y una copia de lo aprobado.
- **Texto con formato:** siempre pasa por `limpiarHtml` (`content/texto-rico.ts`) antes de guardarse.
- **Textos y opciones** (estados, fases, etapas, campos): `content/portal.ts`.
- **Correos:** `lib/correo.ts`. Los que fallan quedan en `correos_fallidos` y se reenvían desde Clientes. Los avisos
  llegan al correo de "Mi cuenta" y no incluyen la dirección del panel.

## Estructura

- `app/(sitio)/` · páginas públicas: `/`, `/gracias`, `/gracias-taller`, `/privacidad`.
- `app/clientes/` · portal de clientes.
- `app/[acceso]/` · panel admin. `app/api/leads/` · recibe el formulario.
- `app/globals.css` · estilos generales; `app/[acceso]/admin.css` · estilos del panel.
- `content/lead-form.ts` · preguntas, validación y regla de calificado (landing, servidor y panel).
- `lib/db.ts`, `lib/auth.ts`, `lib/permisos.ts`, `lib/clave.ts`, `lib/limite.ts` · MongoDB, sesión, roles, contraseñas y límites de intentos.
- `components/sections/` · un componente por sección de la landing.
- `components/` · header, footer, mockup del chat, formulario, botón flotante, medición.
- `lib/track.ts` · Pixel + GA4, `event_id` compartido para la API de conversiones, UTM.

## Formulario

Tres pasos. `POST /api/leads/` valida todo en el servidor y guarda en la colección `leads` de la base
`MONGODB_DB`: `respuestas`, `calificado`, `estado`, `notas`, `origen` (UTM, `fbp`/`fbc`, página, referrer),
`event_id` y fechas. El `event_id` es único: un reintento no duplica el lead.

Calificado (inversión ≥ ₡200.000 y venta típica ≥ ₡30.000) → `/gracias`; si no → `/gracias-taller`. Las dos muestran el diagnóstico
(`components/Resultado.tsx`), que sale de reglas fijas en `content/diagnostico.ts` con las respuestas guardadas en
`sessionStorage`. Sesiones, precio y nota del taller: `content/taller.ts`.

Al guardar un lead nuevo sale un aviso con Resend al correo del admin, o a `AVISOS_CORREO` si no tiene (`lib/correo.ts`). Si falla, el lead igual
queda guardado y el error aparece en los registros del servidor.

### Formulario corto de WhatsApp

Los enlaces con `data-wa="whatsapp"` o `data-wa="taller"` abren `components/WhatsAppModal.tsx`, que guarda en la
misma API con `tipo_origen` y abre WhatsApp aunque el guardado falle. Un número repetido no crea otro lead: se
agrega a `contactos`. Sin las respuestas del diagnóstico, `calificado` es `null` ("Sin calificar"). Si después
llena el diagnóstico con el mismo número, se completa ese lead. Mide `Contact`; `Lead` es solo del diagnóstico.

## SEO

Dominio en un solo lugar: `SITE_URL` en `site.config.ts`. Título, descripción y datos estructurados en
`app/(sitio)/page.tsx`; lo que se ve al compartir, en `app/layout.tsx`. La ruta del panel no se pone en
`robots.txt`, porque es público.
