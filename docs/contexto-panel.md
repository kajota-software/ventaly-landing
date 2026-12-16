# Ventaly: contexto del formulario y del panel interno

> Escrito antes de agregar Inicio, Clientes y Contabilidad. Lo vigente está en el README.

## Qué necesito de vos

Soy el dueño de Ventaly. Ya tengo una landing con formulario y un panel interno básico. Con lo que describe este documento, proponé cómo convertir el panel en un sistema interno para manejar leads, clientes, datos y facturación básica.

Entregame:

1. **Diagnóstico:** qué le falta a lo actual para el día a día de una agencia pequeña.
2. **Mejoras priorizadas** en tres fases (ahora, después, más adelante). Para cada una: qué problema resuelve, cómo se usa y qué tan grande es el trabajo.
3. **Modelo de datos** para MongoDB: colecciones, campos, relaciones e índices. Partí de lo que ya existe.
4. **Pantallas:** qué muestra cada una y qué acciones tiene.
5. **Permisos** por rol para cada función nueva.
6. **Cambios al formulario**, solo si mejoran la calificación o el seguimiento sin hacerlo más largo.
7. **Especificación de la fase 1**, lista para pasársela a Claude Code, que es quien programa.

Reglas para la propuesta:

- Hoy soy el único usuario. Priorizá lo que me ahorra trabajo o evita perder ventas, no un CRM completo para equipos grandes.
- No inventés datos del negocio (precios, volumen, costos). Si te falta algo importante, preguntámelo primero; abajo hay una lista de decisiones abiertas.
- Distinguí entre **control interno de cobros** y **factura electrónica ante Hacienda de Costa Rica**. Si tocás lo segundo, verificá la normativa vigente y decime qué conviene dejarle a un proveedor autorizado.

## El negocio

Ventaly es una agencia de Costa Rica que consigue clientes potenciales calificados para negocios locales. El recorrido es: anuncio en Facebook o Instagram → página web con formulario → WhatsApp solo con los interesados.

- **Servicio principal:** investigación y mensaje, página web con formulario, guiones y campañas, guion de cierre para WhatsApp y reporte semanal (inversión, interesados y costo por interesado).
- **Cobro:** hay una implementación y una mensualidad. Los montos no están definidos en el sistema.
- **Publicidad:** el cliente la paga directo a Facebook con su tarjeta. Mínimo ₡200.000 al mes. No pasa por Ventaly.
- **Plazo:** 3 meses mínimos; después, mes a mes.
- **Arranque:** página y campañas listas en unos 10 días.
- **Exclusividad:** 1 negocio por rubro en cada zona.
- **Garantía de estrategia:** 2 rondas de cambios extra sin costo antes de lanzar.
- **Garantía de resultados:** si en 30 días no llegan los clientes potenciales acordados, se sigue trabajando sin cobrar la mensualidad. Aplica si el cliente invierte lo acordado, aprueba el material en 48 horas y responde a los interesados el mismo día.
- **Bono:** reactivación de clientes antiguos, si empieza en los 7 días siguientes al diagnóstico.
- **Alternativa para quien no califica:** taller 1:1 de 3 sesiones.

Estas condiciones hoy solo son texto en la página. El sistema no les da seguimiento.

## El formulario

Objetivo: que la persona agende un diagnóstico gratis de 20 minutos. Son 12 preguntas obligatorias en 3 pasos.

| Paso | Campo | Pregunta | Opciones |
|---|---|---|---|
| 1 | `nombre` | Nombre | Texto |
| 1 | `whatsapp` | WhatsApp | Teléfono, con +506 por defecto |
| 1 | `negocio` | Nombre del negocio e Instagram o web | Texto (todo en un solo campo) |
| 1 | `provincia` | ¿En qué provincia está tu negocio? | Las 7 provincias |
| 1 | `que_vende` | ¿Qué vendés? | Salud o estética / Fitness / Servicios / Productos / Otro |
| 2 | `venta_tipica` | ¿Cuánto vale una venta típica? | Menos de ₡30.000 / ₡30.000 a ₡100.000 / Más de ₡100.000 |
| 2 | `clientes_mes` | ¿Cuántos clientes nuevos atendés al mes hoy? | Menos de 10 / 10 a 30 / Más de 30 |
| 2 | `inversion` | ¿Cuánto podés invertir en anuncios al mes? | Menos de ₡200.000 / ₡200.000 a ₡400.000 / ₡400.000 a ₡700.000 / Más de ₡700.000 |
| 2 | `publicidad_previa` | ¿Ya invertiste en publicidad antes? | No, nunca / Sí, yo mismo / Sí, con una agencia o freelance |
| 3 | `pagina_web` | ¿Tenés página web? | No / Sí, pero no me trae clientes / Sí, y funciona bien |
| 3 | `quien_responde` | ¿Quién responde tu WhatsApp hoy? | Yo / Alguien de mi equipo / Nadie fijo |
| 3 | `cuando_empezar` | ¿Cuándo te gustaría empezar? | Este mes / El próximo mes / Solo estoy averiguando |

**Calificación:** es sí o no. Califica quien puede invertir ₡200.000 o más **y** tiene una venta típica de ₡30.000 o más. Las otras respuestas se guardan, pero no influyen.

- Califica → `/gracias`, con espacio para el calendario (todavía sin conectar).
- No califica → `/gracias-taller`, con un botón para pedir información del taller por WhatsApp.

**También se guarda:** campaña de origen (UTM, `fbclid`, `gclid`), cookies de Meta, página, sitio de procedencia y un `event_id` único, compartido con el evento Lead del Pixel.

**Protecciones:** el servidor valida todo y decide la calificación, hay un campo trampa para bots, un límite de 30 envíos por hora por IP, y el mismo envío no se guarda dos veces. Si una persona llena el formulario otro día, sí se crea un lead nuevo: no se detectan duplicados por teléfono.

## El panel interno

> **Actualización, diciembre de 2026:** ya existen Inicio, Clientes, Finanzas, los avisos por correo y el portal de clientes
> (información por aprobar, campañas, contratos e historial). Donde este documento diga lo contrario, vale el `README.md`.

Está en una ruta oculta, con usuario y contraseña. Funciona en celular y escritorio.

- **Lista de leads:** 25 por página, más recientes primero. Totales por estado, filtro por estado y por calificado o taller, búsqueda por nombre, negocio o WhatsApp.
- **Detalle del lead:** todas las respuestas, origen, cambio de estado, notas con autor y fecha, y un botón que abre WhatsApp con un saludo ya escrito.
- **Estados:** Nuevo, Contactado, Diagnóstico agendado, Ganado, Perdido.
- **Mi cuenta:** cambiar la contraseña.

### Roles

Los permisos están en un solo archivo. El código pregunta por un permiso, nunca por un rol, y lo que no está permitido queda bloqueado.

| Rol | Permisos hoy | Situación |
|---|---|---|
| `admin` | `panel:entrar`, `leads:ver`, `leads:editar` | El único en uso |
| `empleado` | Los mismos, por ahora | Definido, sin usuarios |
| `cliente` | Ninguno | Definido; no entra al panel interno |

### Datos en MongoDB

```ts
leads {
  _id, event_id,                    // event_id es único
  respuestas: { ...los 12 campos },
  whatsapp_digitos,                 // con código de país
  calificado: boolean,
  estado: "nuevo" | "contactado" | "agendado" | "ganado" | "perdido",
  notas: [{ texto, autor: { id, nombre }, creado_en }],
  origen: { utm_*, fbclid, gclid, landing_page, fbp, fbc, page_url, referrer },
  creado_en, actualizado_en
}
usuarios { _id, usuario /* único */, nombre, clave_hash, rol, activo, creado_en, actualizado_en }
sesiones { _id /* hash del token */, usuario_id, creada_en, expira }  // se borran solas
limites  { _id, n, expira }                                          // control de intentos
```

### Lo que todavía no existe

- Seguimiento con fecha, recordatorios o tareas, y avisos cuando entra un lead.
- Historial de cambios de estado, motivo de pérdida y valor estimado de la venta.
- Responsable asignado a cada lead.
- Crear leads a mano (referidos, WhatsApp directo), editar sus datos, borrarlos o exportarlos.
- Pasar un lead ganado a cliente. No hay colección de clientes, servicios, contratos ni pagos.
- Control de la exclusividad por rubro y zona.
- Métricas: tasa de cierre, resultados por campaña, ingresos.
- Pantalla para crear y administrar usuarios.
- Conexión con el calendario, la API de conversiones de Meta, el correo o la API de WhatsApp.

## Hacia dónde va

- **Empleados:** agregarlos más adelante, con permisos según su función.
- **Portal de clientes:** cada cliente con su cuenta para ver un dashboard, fechas de pago y notas compartidas. Iría en una ruta distinta a la del panel interno, cada cliente vería solo lo suyo y las notas internas quedarían separadas de las compartidas.

## Límites técnicos

- Next.js 16 (App Router, Server Components y Server Actions), React 19 y TypeScript.
- MongoDB Atlas con el driver oficial, sin ORM. Hosting previsto: Vercel. Todavía no está publicado.
- CSS propio, sin Tailwind ni librería de componentes. Pocas dependencias.
- Diseño en blanco y negro con tipografía Geist; el azul se usa solo en botones de acción y enlaces.
- Textos en español de Costa Rica, con voseo. Montos en colones y hora de Costa Rica.
- Los datos personales están sujetos a la Ley 8968. La política publicada promete borrar los datos de quien lo pida en un máximo de 10 días hábiles; hoy habría que hacerlo a mano en la base.

## Decisiones abiertas

1. ¿Los empleados ven todos los leads o solo los que tienen asignados?
2. ¿Las cuentas de clientes las crea el admin al ganar un lead, o se registran solos?
3. ¿Los pagos solo se registran (fecha, monto, estado) o también se cobra en línea?
4. ¿Cuánto cuestan la implementación, la mensualidad y el taller, y en qué moneda se cobran?
5. ¿Ventaly ya emite factura electrónica? ¿Con qué proveedor?
6. ¿Cuántos leads por mes se esperan y cuántos clientes se pueden atender a la vez?
