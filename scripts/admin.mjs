/**
 * Crea un usuario admin o, si ya existe, le pone una contraseña nueva.
 * Uso: npm run admin   (trabaja sobre la base del .env)
 */
import { randomBytes, scryptSync } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { MongoClient } from "mongodb";

const rl = createInterface({ input: process.stdin, output: process.stdout });
const salir = (mensaje) => {
  console.error(mensaje);
  process.exit(1);
};

const usuario = (await rl.question("Usuario: ")).trim().toLowerCase();
if (!/^[a-z0-9._@-]{3,60}$/.test(usuario)) {
  salir("Usá de 3 a 60 letras sin tilde, números, punto, guion o @.");
}

const client = new MongoClient(process.env.MONGODB_URI ?? salir("Falta MONGODB_URI en el .env"));
try {
  const col = client.db(process.env.MONGODB_DB || "ventaly").collection("usuarios");
  await col.createIndex({ usuario: 1 }, { unique: true });
  const existente = await col.findOne({ usuario });
  if (existente && existente.rol !== "admin") salir(`"${usuario}" existe, pero no es admin.`);

  const nombre = existente?.nombre ?? (await rl.question("Nombre (se ve en las notas): ")).trim();
  if (!nombre) salir("Falta el nombre.");
  const clave = await rl.question(`Contraseña ${existente ? "nueva " : ""}(mínimo 12 caracteres): `);
  if (clave.length < 12 || clave.length > 200) salir("Usá entre 12 y 200 caracteres.");

  // Mismo formato que lib/clave.ts
  const sal = randomBytes(16);
  const clave_hash = `${sal.toString("hex")}:${scryptSync(clave, sal, 64).toString("hex")}`;
  const ahora = new Date();
  if (existente) {
    await col.updateOne(
      { _id: existente._id },
      { $set: { clave_hash, activo: true, actualizado_en: ahora } },
    );
    await client
      .db(process.env.MONGODB_DB || "ventaly")
      .collection("sesiones")
      .deleteMany({ usuario_id: existente._id });
    console.log("Listo: contraseña cambiada y sesiones cerradas.");
  } else {
    await col.insertOne({
      usuario,
      nombre,
      clave_hash,
      rol: "admin",
      activo: true,
      creado_en: ahora,
      actualizado_en: ahora,
    });
    console.log("Listo: admin creado.");
  }
} finally {
  rl.close();
  await client.close();
}
