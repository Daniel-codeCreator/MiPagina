export function evaluarIntento(intento, objetivo) {
  const resultado = Array(intento.length).fill("absent");
  const restantes = {};

  [...objetivo].forEach((letra, indice) => {
    if (intento[indice] === letra) resultado[indice] = "exact";
    else restantes[letra] = (restantes[letra] || 0) + 1;
  });

  [...intento].forEach((letra, indice) => {
    if (resultado[indice] === "exact" || !restantes[letra]) return;
    resultado[indice] = "present";
    restantes[letra] -= 1;
  });

  return resultado;
}

export function limitaLetrasRepetidas(intento, objetivo) {
  const contar = (palabra) =>
    [...palabra].reduce((conteo, letra) => {
      conteo[letra] = (conteo[letra] || 0) + 1;
      return conteo;
    }, {});
  const intentoContado = contar(intento);
  const objetivoContado = contar(objetivo);
  return Object.entries(intentoContado).some(
    ([letra, cantidad]) => cantidad > (objetivoContado[letra] || 0),
  );
}
