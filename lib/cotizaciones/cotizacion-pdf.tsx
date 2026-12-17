// PDF de la propuesta. Se genera en el servidor con @react-pdf/renderer, sin navegador.
// Recibe solo datos para el cliente: aquí nunca entran horas, valor por hora ni alertas.
import path from "node:path";
import { Document, Font, Page, Path, StyleSheet, Svg, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { colones, textoTarea, type ConfigCotizacion, type Extra, type Pago, type ResultadoCotizacion, type Tarea } from "./cotizacion-calculo";

const LOGO = "M2.2 -53.40H15.70L29.3 -12.9L42.80 -53.40H56.40L36.80 0.0H21.70Z M60.6 -26.70Q60.6 -35.0 63.8 -41.35Q67.0 -47.7 72.85 -51.15Q78.7 -54.6 86.5 -54.6Q94.1 -54.6 99.85 -51.2Q105.6 -47.80 108.75 -41.35Q111.9 -34.9 111.9 -26.0V-23.1H73.9Q74.3 -16.2 77.70 -12.6Q81.1 -9.0 86.9 -9.0Q91.1 -9.0 94.0 -10.95Q96.9 -12.9 98.0 -16.40L111.1 -15.60Q108.9 -7.80 102.45 -3.30Q96.0 1.20 86.8 1.20Q78.9 1.20 72.95 -2.25Q67.0 -5.7 63.8 -12.0Q60.6 -18.3 60.6 -26.70ZM86.5 -44.5Q81.3 -44.5 77.95 -41.2Q74.6 -37.9 73.9 -31.70H98.6Q98.2 -38.1 95.0 -41.3Q91.80 -44.5 86.5 -44.5Z M121.0 -53.40H132.6L132.9 -44.2Q134.9 -49.5 139.10 -52.05Q143.3 -54.6 148.9 -54.6Q157.6 -54.6 162.35 -49.05Q167.1 -43.5 167.1 -34.30V0.0H154.3V-30.20Q154.3 -37.2 152.15 -40.7Q150.0 -44.2 145.0 -44.2Q139.8 -44.2 136.8 -40.55Q133.8 -36.9 133.8 -30.20V0.0H121.0Z M185.0 -15.3V-43.5H176.6V-53.40H185.0V-65.9H197.8V-53.40H211.9V-43.5H197.8V-16.5Q197.8 -12.8 199.35 -11.35Q200.9 -9.9 204.4 -9.9H211.9V0.0H200.5Q192.5 0.0 188.75 -3.7Q185.0 -7.4 185.0 -15.3Z M217.1 -13.4Q217.1 -20.20 221.35 -24.15Q225.6 -28.1 234.5 -29.8L252.2 -33.30Q252.2 -38.90 249.6 -41.80Q247.0 -44.7 242.0 -44.7Q232.9 -44.7 231.1 -36.4L218.0 -37.0Q219.6 -45.40 225.8 -50.0Q232.0 -54.6 242.0 -54.6Q253.3 -54.6 259.15 -48.85Q265.0 -43.1 265.0 -32.4V-13.0Q265.0 -10.9 265.7 -10.10Q266.4 -9.3 268.0 -9.3H269.7V0.0Q268.1 0.4 265.1 0.4Q260.4 0.4 257.55 -1.6Q254.7 -3.6 253.9 -8.3Q251.9 -4.0 247.05 -1.4Q242.2 1.20 235.7 1.20Q227.2 1.20 222.15 -2.65Q217.1 -6.5 217.1 -13.4ZM252.2 -21.6V-24.6L238.4 -21.8Q234.2 -21.0 232.3 -19.20Q230.4 -17.40 230.4 -14.60Q230.4 -11.5 232.45 -9.8Q234.5 -8.1 238.3 -8.1Q244.6 -8.1 248.40 -11.8Q252.2 -15.5 252.2 -21.6Z M277.8 -12.60 277.90 -71.0H290.7V-13.9Q290.7 -9.9 294.7 -9.9H298.6V0.0H290.7Q284.5 0.0 281.15 -3.05Q277.8 -6.10 277.8 -12.60Z M311.0 5.10H317.8Q320.4 5.10 321.65 4.30Q322.9 3.5 323.7 1.6L325.10 -2.1H321.4L302.4 -53.40H315.60L329.10 -14.10L341.8 -53.40H355.1L334.2 5.60Q332.5 10.60 329.2 12.8Q325.9 15.0 320.10 15.0H311.0Z";

let fuentesListas = false;
function registrarFuentes(carpeta: string) {
  if (fuentesListas) return;
  const f = (n: string) => path.join(carpeta, n);
  Font.register({
    family: "Sans",
    fonts: [
      { src: f("VentalySans-Regular.ttf"), fontWeight: 400 },
      { src: f("VentalySans-Medium.ttf"), fontWeight: 500 },
      { src: f("VentalySans-SemiBold.ttf"), fontWeight: 600 },
    ],
  });
  Font.register({ family: "Mono", src: f("VentalyMono-Medium.ttf") });
  Font.registerHyphenationCallback((palabra) => [palabra]); // sin cortar palabras
  fuentesListas = true;
}

export type DatosPdf = {
  numero: string; // COT-2026-001
  version: number;
  fecha: string; // ya formateada: 17 de diciembre de 2026
  vence: string;
  negocio: string;
  contacto: string;
  servicio: string;
  situacion: string; // "Lo que entendimos", 2 o 3 frases
  incluye_arranque: string[];
  incluye_mes: string[];
  no_incluye: string[];
  extras: { nombre: string; precio: string }[];
  pago_inicial: number;
  mes_normal: number;
  mes_despues: number;
  meses: number;
  total_periodo: number;
  pagos: Pago[];
  publicidad_mensual: number;
  nota_iva: string;
  pasos: { titulo: string; texto: string }[];
  condiciones: string[];
  forma_pago: string;
  firma: { nombre: string; cargo: string; whatsapp: string; web: string };
};

export const TEXTOS_INICIALES = {
  no_incluye: [
    // salvo: si ese extra está en la cotización, la línea no sale
    { texto: "Grabar videos", salvo: ["grabacion"] },
    { texto: "Editar videos", salvo: ["edicion"] },
    { texto: "Página web", salvo: ["pagina", "pagina_cuotas"] },
    { texto: "Campañas de otros servicios", salvo: ["segundo_servicio"] },
    { texto: "Contestar mensajes o dar seguimiento a los interesados", salvo: [] },
    { texto: "Publicaciones para el perfil", salvo: [] },
  ] as { texto: string; salvo: string[] }[],
  pasos: [
    { titulo: "Arranque", texto: "Reunión, accesos y material de su negocio." },
    { titulo: "Estrategia", texto: "Usted revisa y aprueba el mensaje y los guiones." },
    { titulo: "Preparación", texto: "Usted graba y dejamos lista la campaña." },
    { titulo: "Lanzamiento", texto: "La campaña sale y empezamos a medir." },
    { titulo: "Mejora", texto: "Ajustes y números claros cada semana." },
  ],
  condiciones: [
    "El compromiso mínimo es de {meses} meses. Después continúa mes a mes y cualquiera puede terminarlo con 30 días de aviso.",
    "La publicidad se paga directo a Meta, con su tarjeta y en cuentas a su nombre.",
    "Los interesados los atiende su negocio. Responder el mismo día es clave para vender.",
    "Cualquier trabajo fuera de esta propuesta se cotiza aparte, antes de hacerlo.",
    "Los resultados dependen también del precio, la atención y el mercado, por lo que no se garantiza una cantidad de ventas.",
  ],
};

// Único puente entre la cotización y el PDF: deja afuera todo lo interno.
export function armarDatosPdf(a: {
  base: Pick<DatosPdf, "numero" | "version" | "fecha" | "vence" | "negocio" | "contacto" | "servicio" | "situacion" | "forma_pago" | "firma">;
  tareas: Tarea[];
  extras: Extra[];
  publicidad_mensual: number;
  resultado: ResultadoCotizacion;
  config: ConfigCotizacion;
  textos?: typeof TEXTOS_INICIALES;
}): DatosPdf {
  const { resultado: r, config: c, textos = TEXTOS_INICIALES } = a;
  if (!r.se_puede_enviar) throw new Error("La cotización tiene puntos por resolver.");
  const incluye = (etapa: Tarea["etapa"]) =>
    a.tareas.filter((t) => t.etapa === etapa && t.cantidad > 0 && t.texto_cliente).map((t) => textoTarea(t, a.base.servicio));
  const notas = { por_definir: "", no_aplica: "", sumar: `Los montos ya incluyen ${c.iva_pct}% de IVA.`, incluido: "Los montos incluyen IVA." };
  const conIva = (n: number) => (c.iva_modo === "sumar" ? Math.round(n * (1 + c.iva_pct / 100)) : n);
  return {
    ...a.base,
    incluye_arranque: incluye("arranque"),
    incluye_mes: incluye("mes"),
    no_incluye: textos.no_incluye.filter((n) => !a.extras.some((x) => x.cantidad > 0 && n.salvo.includes(x.id))).map((n) => n.texto),
    extras: a.extras
      .filter((x) => x.cantidad > 0)
      .map((x) => ({
        nombre: (x.cantidad > 1 ? `${x.nombre} (${x.cantidad})` : x.nombre) + (x.detalle ? `. ${x.detalle}` : ""),
        precio: colones(conIva(x.precio * x.cantidad)) + (x.cobro === "mensual" ? " al mes" : ""),
      })),
    pago_inicial: r.pago_inicial,
    mes_normal: r.mes_normal,
    mes_despues: r.mes_despues,
    meses: r.meses,
    total_periodo: r.total_periodo,
    pagos: r.pagos,
    publicidad_mensual: a.publicidad_mensual,
    nota_iva: notas[c.iva_modo],
    pasos: textos.pasos,
    condiciones: textos.condiciones.map((t) => t.replaceAll("{meses}", String(r.meses))),
  };
}

const K = { ink: "#0A0A0A", soft: "#F4F4F5", line: "#E4E4E7", muted: "#66666E", claro: "#A1A1AA", accent: "#2F5BFF", blanco: "#FFFFFF" };

const s = StyleSheet.create({
  pagina: { fontFamily: "Sans", fontSize: 10.5, lineHeight: 1.45, color: K.ink, paddingTop: 92, paddingBottom: 58, paddingHorizontal: 52, backgroundColor: K.blanco },
  cabeza: { position: "absolute", top: 40, left: 52, right: 52, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  pie: { position: "absolute", top: 738, left: 52, right: 52, flexDirection: "row", justifyContent: "space-between", borderTopWidth: 1, borderTopColor: K.line, paddingTop: 10 },
  mono: { fontFamily: "Mono", fontSize: 8, color: K.muted },
  h1: { fontSize: 34, fontWeight: 600, lineHeight: 1.1, letterSpacing: -0.9 },
  h2: { fontSize: 18, fontWeight: 600, lineHeight: 1.2, letterSpacing: -0.35, marginBottom: 12 },
  h3: { fontSize: 11.5, fontWeight: 600, marginBottom: 9 },
  muted: { color: K.muted },
  fila: { flexDirection: "row" },
  tarjeta: { backgroundColor: K.ink, borderRadius: 14, padding: 26 },
  monto: { fontFamily: "Mono", fontSize: 25, lineHeight: 1.2, letterSpacing: -1, color: K.blanco },
  punto: { width: 4, height: 4, borderRadius: 2, marginTop: 5.5, marginRight: 9 },
  linea: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: K.line, paddingVertical: 8.5 },
});

const Logo = ({ ancho = 78 }: { ancho?: number }) => (
  <Svg viewBox="0 0 352.9 86" width={ancho} height={(ancho * 86) / 352.9}>
    <Path d={LOGO} fill={K.ink} transform="translate(-2.2, 71)" />
  </Svg>
);

const Lista = ({ items, color = K.ink, gris = false }: { items: string[]; color?: string; gris?: boolean }) => (
  <View>
    {items.map((t, i) => (
      <View key={i} wrap={false} style={[s.fila, { marginBottom: 6.5 }]}>
        <View style={[s.punto, { backgroundColor: color }]} />
        <Text style={[{ flex: 1 }, gris ? s.muted : {}]}>{t}</Text>
      </View>
    ))}
  </View>
);

function Propuesta({ d }: { d: DatosPdf }) {
  const numero = d.version > 1 ? `${d.numero} v${d.version}` : d.numero;
  const distintos = d.pagos.filter((p) => p.concepto.startsWith("Mes") && p.monto !== d.mes_normal);
  const cambiaDespues = d.mes_despues !== d.mes_normal;
  return (
    <Document title={`Propuesta ${numero} para ${d.negocio}`} author="Ventaly" language="es-CR">
      <Page size="LETTER" style={s.pagina}>
        <View fixed style={s.cabeza}>
          <Logo />
          <Text style={s.mono}>{numero}</Text>
        </View>
        <View fixed style={s.pie}>
          <Text style={s.mono}>{d.firma.web}</Text>
          <Text style={s.mono} render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
        </View>

        {/* 1. Qué va a lograr y cuánto cuesta */}
        <Text style={[s.muted, { marginTop: 14, marginBottom: 8 }]}>Propuesta para {d.negocio}</Text>
        <Text style={[s.h1, { maxWidth: 450 }]}>Que a su WhatsApp le escriba gente interesada en {d.servicio}.</Text>

        <View style={[s.fila, { marginTop: 26, gap: 30 }]}>
          {[["Preparada para", d.contacto], ["Fecha", d.fecha], ["Válida hasta", d.vence]].map(([a, b]) => (
            <View key={a}>
              <Text style={[s.muted, { fontSize: 9 }]}>{a}</Text>
              <Text style={{ fontWeight: 500 }}>{b}</Text>
            </View>
          ))}
        </View>

        {d.situacion ? (
          <View style={{ marginTop: 30 }}>
            <Text style={s.h3}>Lo que entendimos</Text>
            <Text style={{ fontSize: 11.5, lineHeight: 1.55 }}>{d.situacion}</Text>
          </View>
        ) : null}

        <View wrap={false} style={[s.tarjeta, { marginTop: 30 }]}>
          <View style={s.fila}>
            {d.pago_inicial > 0 ? (
              <View style={{ flex: 1 }}>
                <Text style={{ color: K.claro, marginBottom: 4 }}>Para empezar</Text>
                <Text style={s.monto}>{colones(d.pago_inicial)}</Text>
              </View>
            ) : null}
            <View style={{ flex: 1 }}>
              <Text style={{ color: K.claro, marginBottom: 4 }}>Cada mes</Text>
              <Text style={s.monto}>{colones(d.mes_normal)}</Text>
            </View>
          </View>
          <View style={{ borderTopWidth: 1, borderTopColor: "#27272A", marginTop: 20, paddingTop: 14 }}>
            <Text style={{ color: K.blanco }}>
              Total de los primeros {d.meses} meses: {colones(d.total_periodo)}. {d.nota_iva}
            </Text>
            {distintos.length > 0 ? (
              <Text style={{ color: K.claro, marginTop: 3 }}>
                Con las cuotas, {distintos.map((p) => `${p.concepto.toLowerCase()}: ${colones(p.monto)}`).join(" y ")}.
              </Text>
            ) : null}
            <Text style={{ color: K.claro, marginTop: 3 }}>
              Publicidad aparte: {colones(d.publicidad_mensual)} al mes, pagada directo a Meta.
            </Text>
          </View>
        </View>

        {/* 2. Qué incluye */}
        <View break>
          <Text style={[s.h2, { marginTop: 10 }]}>Qué incluye</Text>
          <View style={[s.fila, { gap: 30 }]}>
            <View style={{ flex: 1 }}>
              <Text style={s.h3}>Para arrancar</Text>
              <Lista items={d.incluye_arranque} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.h3}>Cada mes</Text>
              <Lista items={d.incluye_mes} />
              <View style={{ marginTop: 12, backgroundColor: K.soft, borderRadius: 12, padding: 16, paddingBottom: 9 }}>
                <Text style={s.h3}>Qué no incluye</Text>
                <Lista items={d.no_incluye} color={K.muted} gris />
              </View>
            </View>
          </View>
        </View>

        {d.extras.length > 0 ? (
          <View wrap={false} style={{ marginTop: 16 }}>
            <Text style={s.h3}>También incluye</Text>
            <View style={{ borderTopWidth: 1, borderTopColor: K.line }}>
              {d.extras.map((x, i) => (
                <View key={i} style={s.linea}>
                  <Text style={{ flex: 1 }}>{x.nombre}</Text>
                  <Text style={{ fontFamily: "Mono", fontSize: 10 }}>{x.precio}</Text>
                </View>
              ))}
            </View>
            <Text style={[s.muted, { fontSize: 9, marginTop: 6 }]}>Ya están sumados en los pagos de esta propuesta.</Text>
          </View>
        ) : null}

        <View wrap={false} style={{ marginTop: 20 }}>
          <Text style={s.h2}>Cómo trabajamos</Text>
          <View style={[s.fila, { gap: 12, borderTopWidth: 1, borderTopColor: K.ink, paddingTop: 12 }]}>
            {d.pasos.map((p, i) => (
              <View key={i} style={{ flex: 1 }}>
                <Text style={{ fontFamily: "Mono", fontSize: 9, color: K.muted, marginBottom: 3 }}>{i + 1}</Text>
                <Text style={{ fontWeight: 600, marginBottom: 3 }}>{p.titulo}</Text>
                <Text style={[s.muted, { fontSize: 9.5 }]}>{p.texto}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* 3. Pagos, condiciones y aceptación */}
        <View break={d.extras.length <= 3} style={{ marginTop: d.extras.length <= 3 ? 0 : 20 }}>
          <Text style={[s.h2, { marginTop: 10 }]}>Calendario de pagos</Text>
          <View style={{ borderTopWidth: 1, borderTopColor: K.line }}>
            {d.pagos.map((p, i) => (
              <View key={i} style={s.linea}>
                <Text style={{ width: 120, fontWeight: 600 }}>{p.concepto}</Text>
                <Text style={[{ flex: 1 }, s.muted]}>{p.cuando}</Text>
                <Text style={{ fontFamily: "Mono", fontSize: 10.5 }}>{colones(p.monto)}</Text>
              </View>
            ))}
            <View style={[s.linea, { borderBottomWidth: 0 }]}>
              <Text style={{ flex: 1, fontWeight: 600 }}>Total de los primeros {d.meses} meses</Text>
              <Text style={{ fontFamily: "Mono", fontSize: 10.5 }}>{colones(d.total_periodo)}</Text>
            </View>
          </View>
          <Text style={s.muted}>
            Desde el mes {d.meses + 1}: {colones(d.mes_despues)} al mes{cambiaDespues ? "" : ", si decide continuar"}. {d.nota_iva}
          </Text>
          {d.forma_pago ? <Text style={[s.muted, { marginTop: 2 }]}>Forma de pago: {d.forma_pago}</Text> : null}
        </View>

        <View style={{ marginTop: 26 }}>
          <Text style={s.h2}>Condiciones</Text>
          <Lista items={d.condiciones} />
        </View>

        <View wrap={false} style={{ marginTop: 22 }}>
          <Text style={s.h2}>Aceptación</Text>
          <Text>Para empezar, escriba al WhatsApp <Text style={{ color: K.accent, fontWeight: 600 }}>{d.firma.whatsapp}</Text> o firme aquí. Esta propuesta vence el {d.vence}.</Text>
          <View style={[s.fila, { gap: 34, marginTop: 46 }]}>
            {[[d.contacto, d.negocio], [d.firma.nombre, d.firma.cargo]].map(([a, b], i) => (
              <View key={i} style={{ flex: 1, borderTopWidth: 1, borderTopColor: K.ink, paddingTop: 7 }}>
                <Text style={{ fontWeight: 600 }}>{a}</Text>
                <Text style={[s.muted, { fontSize: 9.5 }]}>{b}</Text>
              </View>
            ))}
          </View>
        </View>
      </Page>
    </Document>
  );
}

export async function generarPdf(datos: DatosPdf, carpetaFuentes: string): Promise<Buffer> {
  registrarFuentes(carpetaFuentes);
  return renderToBuffer(<Propuesta d={datos} />);
}
