"use client";

import { FormAccion } from "@/app/[acceso]/FormAccion";
import { CamposClave } from "../../CamposClave";
import { crearClave } from "../../actions";

export function CrearClave({ token, correo, minimo }: { token: string; correo: string; minimo: number }) {
  return (
    <FormAccion accion={crearClave.bind(null, token)} boton="Crear contraseña">
      <div className="field">
        <label className="field__label" htmlFor="correo">
          Correo
        </label>
        <input id="correo" type="email" className="field__input" value={correo} readOnly />
      </div>
      <CamposClave correo={correo} minimo={minimo} />
    </FormAccion>
  );
}
