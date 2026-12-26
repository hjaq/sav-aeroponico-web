(() => {
  const $ = (id) => document.getElementById(id);
  const almacen = {
    get(k, d) {
      try {
        const v = localStorage.getItem("sav-" + k);
        return v == null ? d : JSON.parse(v);
      } catch (e) {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem("sav-" + k, JSON.stringify(v));
      } catch (e) {}
    },
  };
  const escaparHtml = (s) =>
    String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const formatoNum = (v, d = 1) =>
    v == null
      ? "--"
      : v.toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: false });
  const horaMin = (t) => new Date(t).toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit", hour12: false });
  const diaMes = (t) => new Date(t).toLocaleDateString("es-PE", { day: "numeric", month: "short" });
  const duracion = (s) => (s >= 60 ? Math.ceil(s / 60) + " min" : Math.max(0, Math.ceil(s)) + " s");

  const ICONOS = {
    ok: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`,
    warn: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3L22.5 20.5h-21z"/></svg>`,
    bad: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 2h8l6 6v8l-6 6H8l-6-6V8z"/></svg>`,
    chev: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>`,
    close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`,
    drop: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/></svg>`,
    sun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>`,
    fan: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="1.5"/><path d="M12 10.5C12 6 13.5 3 16 3s3 3-1 5.5"/><path d="M13.3 12.8c3.9 2.2 5.8 5 4.5 7.1s-4.3 1-4.4-3.7"/><path d="M10.7 12.8C6.8 15 3.5 15.2 2.3 13s1.2-4.4 5.2-2"/></svg>`,
    frost: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 2v20M4.9 7l14.2 10M4.9 17L19.1 7"/><path d="M9.5 3.5L12 6l2.5-2.5M9.5 20.5L12 18l2.5 2.5"/></svg>`,
    flask: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6"/><path d="M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2h12.4a1.5 1.5 0 0 0 1.3-2L14 9V3"/><path d="M7.5 15h9"/></svg>`,
    shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z"/></svg>`,
    info: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>`,
    user: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>`,
  };

  // Rangos de cada cultivo. Los de albahaca, espinaca, perejil y fresa salen de Singh y Dunn (OSU);
  // lo que esa guía no trae lo dejé igual que en la lechuga, el técnico lo puede cambiar.
  const PARAMETROS_BASE = {
    riegoSeg: 15,
    pausaDia: 180,
    pausaNoche: 300,
    diaIni: "06:00",
    diaFin: "18:00",
    humMax: 80,
    heladaMin: 2,
    dliMin: 13,
    dliMax: 17,
    aguaMin: 16,
    aguaMax: 24,
    aireMin: 10,
    aireMax: 27,
    dosisCE: 2,
    dosisPH: 1.5,
    mezcla: 10,
  };
  const FUENTE_OSU = "Singh y Dunn, OSU Extension";
  const PARAMETROS_FABRICA = {
    lechuga: {
      ...PARAMETROS_BASE,
      name: "Lechuga",
      phMin: 5.6,
      phMax: 6.2,
      ecMin: 0.8,
      ecMax: 1.2,
      src: "parámetros del proyecto",
    },
    albahaca: { ...PARAMETROS_BASE, name: "Albahaca", phMin: 5.5, phMax: 6.0, ecMin: 1.0, ecMax: 1.6, src: FUENTE_OSU },
    espinaca: {
      ...PARAMETROS_BASE,
      name: "Espinaca",
      phMin: 6.0,
      phMax: 7.0,
      ecMin: 1.8,
      ecMax: 2.3,
      src: FUENTE_OSU + " · sensible a Pythium",
    },
    perejil: { ...PARAMETROS_BASE, name: "Perejil", phMin: 6.0, phMax: 6.5, ecMin: 1.8, ecMax: 2.2, src: FUENTE_OSU },
    fresa: {
      ...PARAMETROS_BASE,
      name: "Fresa",
      phMin: 5.8,
      phMax: 6.2,
      ecMin: 1.8,
      ecMax: 2.2,
      src: FUENTE_OSU + " (pH 6,0 ± 0,2)",
    },
  };
  let parametros = almacen.get("parametros", null) || {};
  for (const [id, r] of Object.entries(PARAMETROS_FABRICA))
    if (!parametros[id]) parametros[id] = { ...r, builtin: true };
  let idEnUso = almacen.get("parametros-en-uso", "lechuga");
  if (!parametros[idEnUso]) idEnUso = "lechuga";
  const parametrosActuales = () => parametros[idEnUso];
  const guardarParametros = () => {
    almacen.set("parametros", parametros);
    almacen.set("parametros-en-uso", idEnUso);
  };
  let fechaSiembra = almacen.get("siembra", null);

  // Aquí van las lecturas del ESP32. En esta versión no hay equipo, por eso todo está en null
  const lecturas = {
    t: Date.now(),
    s: { lvl: null, ec: null, ph: null, at: null, hum: null, wt: null, lux: null, dli: null },
    reles: { riego: false },
    inicioCiclo: 0,
    luzAyer: null,
    heladaActiva: false,
    dosisEnCurso: null,
    ultimaDosis: null,
    conWifi: false,
  };
  const vista = {
    automatico: true,
    ultimaLectura: 0,
    eventos: [],
    pestana: "monitoreo",
    varHistorial: "ph",
    periodoHistorial: "dia",
    confirmarManual: false,
    panel: null,
    confirmacionPanel: null,
    clavesAlarmas: new Set(),
  };

  const aMinutos = (s) => {
    const [h, m] = s.split(":").map(Number);
    return h * 60 + m;
  };
  function esDeDia(t) {
    const d = new Date(t),
      m = d.getHours() * 60 + d.getMinutes(),
      on = aMinutos(parametrosActuales().diaIni),
      off = aMinutos(parametrosActuales().diaFin);
    if (on === off) return true;
    return on < off ? m >= on && m < off : m >= on || m < off;
  }
  const registros = [];

  function agregarEvento(kind, msg, who = "Sistema", ic = "info", t = Date.now()) {
    vista.eventos.unshift({ t, kind, msg, who, ic });
    if (vista.eventos.length > 80) vista.eventos.length = 80;
  }
  const DOSIS = { nut: { name: "nutrientes A y B (CE)" }, phup: { name: "pH+" }, phdn: { name: "pH−" } };
  // Las 7 variables que se muestran en Monitoreo. eval() decide el color y el mensaje
  const estado = (s, label, eff = "") => ({ s, label, eff });
  const VARIABLES = [
    {
      k: "at",
      zone: "air",
      name: "Temperatura del aire",
      unit: "°C",
      d: 1,
      scale: () => [-5, 40],
      eval(v, p) {
        if (v <= p.heladaMin) return estado("bad", "Helada", "Riesgo de quemadura de hojas por helada");
        if (v > p.aireMax) return estado("warn", "Alto", "Estrés térmico: riesgo de espigado (bolting)");
        if (v < p.aireMin) return estado("warn", "Bajo", "La planta crece muy despacio");
        return estado("ok", "En rango");
      },
      what: "Temperatura del aire junto a las torres, medida a la sombra dentro de un protector solar.",
      ideal: (p) => `${p.aireMin} a ${p.aireMax} °C`,
      does: (p) =>
        `El cultivo está al aire libre, sin calefacción ni ventilador: el sistema avisa. Si el aire baja a ${p.heladaMin} °C lanza una alarma de helada.`,
      band: (p) => [p.aireMin, p.aireMax],
    },
    {
      k: "hum",
      zone: "air",
      name: "Humedad relativa",
      unit: "%",
      d: 0,
      scale: () => [0, 100],
      eval(v, p) {
        if (v > p.humMax) return estado("warn", "Alto", "Mayor riesgo de enfermedades fúngicas");
        return estado("ok", "En rango");
      },
      what: "Humedad relativa del aire junto a las torres.",
      ideal: (p) => `hasta ${p.humMax} %`,
      does: () => "Solo se vigila: si se mantiene alta muchas horas, revisa el follaje por hongos.",
      band: (p) => [0, p.humMax],
    },
    {
      k: "dli",
      zone: "air",
      name: "Luz diaria (DLI)",
      unit: "mol/m²",
      d: 1,
      scale: () => [0, 30],
      val: () => lecturas.luzAyer,
      eval(v, p) {
        const hoy = `Hoy van ${formatoNum(lecturas.s.dli)} mol/m² · ahora ${formatoNum(lecturas.s.lux / 1000)} klx`;
        if (v > p.dliMax) return estado("warn", "Alto", "Más riesgo de quemadura de bordes (tipburn). " + hoy);
        if (v < p.dliMin) return estado("warn", "Bajo", "El cultivo crecerá más despacio. " + hoy);
        return estado("ok", "En rango", hoy);
      },
      what: "Luz útil para la fotosíntesis que recibieron las plantas ayer, bajo la malla raschel. El sensor BH1750 mide en lux y el sistema la acumula durante el día.",
      ideal: (p) => `${p.dliMin} a ${p.dliMax} mol/m² al día`,
      does: () =>
        "No acciona equipos: al cerrar cada día compara la luz acumulada con el rango y avisa. Si hay exceso, revisa que la malla cubra todas las torres.",
      band: (p) => [p.dliMin, p.dliMax],
    },
    {
      k: "lvl",
      zone: "root",
      name: "Nivel del depósito",
      unit: "%",
      d: 0,
      scale: () => [0, 100],
      eval(v) {
        if (v <= 10) return estado("bad", "Muy bajo", "Nebulización detenida: la bomba no puede trabajar en seco");
        if (v <= 25) return estado("warn", "Bajo", "Rellena pronto el depósito");
        return estado("ok", "En rango");
      },
      what: "Cuánta solución nutritiva queda en el depósito.",
      ideal: () => "más de 25 %",
      does: () => "Si baja del 10 %, detiene el riego para proteger la bomba.",
      band: () => [25, 100],
    },
    {
      k: "ec",
      zone: "root",
      name: "Conductividad eléctrica (CE)",
      unit: "mS/cm",
      d: 2,
      scale: (p) => [0, Math.max(3, p.ecMax * 1.6)],
      eval(v, p) {
        if (v > p.ecMax) return estado("warn", "Alto", "Riesgo de quemadura de bordes (tipburn) por exceso de sales");
        if (v < p.ecMin)
          return estado(
            "warn",
            "Bajo",
            v < p.ecMin * 0.75
              ? "Déficit nutricional: revisa los concentrados A y B"
              : "Déficit nutricional; el sistema dosificará A y B",
          );
        return estado("ok", "En rango");
      },
      what: "Concentración total de sales (nutrientes) disueltas en la solución.",
      ideal: (p) => `${formatoNum(p.ecMin)} a ${formatoNum(p.ecMax)} mS/cm`,
      does: (p) =>
        `Si está bajo, añade ${formatoNum(p.dosisCE, 0)} s de concentrado A y luego ${formatoNum(p.dosisCE, 0)} s de B, por separado para que no precipiten, y espera ${p.mezcla} min a que se mezclen. Si está alto, te pide añadir agua limpia.`,
      band: (p) => [p.ecMin, p.ecMax],
    },
    {
      k: "ph",
      zone: "root",
      name: "pH de la solución",
      unit: "",
      d: 2,
      scale: () => [4, 8],
      eval(v, p) {
        if (v > p.phMax) return estado("warn", "Alto", "Menor disponibilidad de Fe y Mn (riesgo de clorosis)");
        if (v < p.phMin) return estado("warn", "Bajo", "Menor disponibilidad de Ca y Mg");
        return estado("ok", "En rango");
      },
      what: "Determina la disponibilidad de los nutrientes para la raíz.",
      ideal: (p) => `${formatoNum(p.phMin)} a ${formatoNum(p.phMax)}`,
      does: (p) =>
        `Añade corrector para subir o bajar el pH (${formatoNum(p.dosisPH)} s), siempre después de corregir los nutrientes.`,
      band: (p) => [p.phMin, p.phMax],
    },
    {
      k: "wt",
      zone: "root",
      name: "Temperatura de la solución",
      unit: "°C",
      d: 1,
      scale: () => [5, 35],
      eval(v, p) {
        if (v > p.aguaMax) return estado("warn", "Alto", "Menor oxígeno disuelto y riesgo de Pythium en raíces");
        if (v < p.aguaMin) return estado("warn", "Bajo", "Por debajo del rango recomendado: abriga el depósito");
        return estado("ok", "En rango");
      },
      what: "Temperatura de la solución nutritiva que llega a la cámara de raíces.",
      ideal: (p) => `${p.aguaMin} a ${p.aguaMax} °C`,
      does: () => "No la controla directamente: te avisa para dar sombra o abrigo al depósito.",
      band: (p) => [p.aguaMin, p.aguaMax],
    },
  ];
  function barraRango(v, val, p) {
    const [a, b] = v.scale(p),
      [i0, i1] = v.band(p),
      W = 200,
      x = (n) => Math.max(0, Math.min(W, ((n - a) / (b - a)) * W));
    return `<svg class="bullet" viewBox="0 0 ${W} 16" preserveAspectRatio="none" aria-hidden="true"><rect class="track" x="0" y="4" width="${W}" height="8" rx="4"/>
    <rect class="ideal" x="${x(i0)}" y="4" width="${Math.max(2, x(i1) - x(i0))}" height="8" rx="3" vector-effect="non-scaling-stroke"/>
    ${val == null ? "" : `<rect class="mark" x="${Math.min(W - 3, Math.max(0, x(val) - 1.5))}" y="0" width="3" height="16" rx="1.5"/>`}</svg>`;
  }
  const buscarVariable = (k) => VARIABLES.find((v) => v.k === k);
  const valorDe = (v) => (v.val ? v.val() : lecturas.s[v.k]);

  function estadoEquipo(k) {
    const p = parametrosActuales(),
      R = lecturas.reles,
      s = lecturas.s,
      pausa = esDeDia(lecturas.t) ? p.pausaDia : p.pausaNoche;
    const restante = ((R.riego ? p.riegoSeg : pausa) * 1000 - (lecturas.t - lecturas.inicioCiclo)) / 1000;
    const mezclaRestante = lecturas.ultimaDosis ? (p.mezcla * 60000 - (lecturas.t - lecturas.ultimaDosis)) / 1000 : 0;
    if (!lecturas.conWifi)
      return {
        name: k === "riego" ? "Nebulización" : "Dosificación",
        ic: k === "riego" ? "drop" : "flask",
        on: false,
        d: "Sin conexión",
      };
    if (k === "riego")
      return {
        name: "Nebulización",
        ic: "drop",
        on: R.riego,
        s: nivelCritico() ? "bad" : "ok",
        d: nivelCritico()
          ? "Detenida por nivel crítico"
          : R.riego
            ? "Nebulizando"
            : vista.automatico
              ? `En pausa · ${duracion(restante)}`
              : "Apagada",
      };
    return {
      name: "Dosificación",
      ic: "flask",
      on: !!lecturas.dosisEnCurso,
      d: lecturas.dosisEnCurso
        ? `Añadiendo ${DOSIS[lecturas.dosisEnCurso.kind].name}`
        : mezclaRestante > 0
          ? `Mezclando · ${duracion(mezclaRestante)}`
          : "En espera",
    };
  }
  const nivelCritico = () => lecturas.s.lvl != null && lecturas.s.lvl <= 10;
  const EQUIPOS = ["riego", "dosis"];

  // Cada torre se reconoce por la dirección de su sensor en el bus RS485 (t5 = dirección 5).
  // Si la cámara baja de 85 % es que no está llegando niebla. El 85 falta calibrarlo en campo
  const HUMEDAD_RAIZ_MIN = 85,
    TORRES_MAX = 12,
    PLANTAS_POR_TORRE = 40;
  function torresDeFabrica() {
    const t = {};
    for (let d = 1; d <= TORRES_MAX; d++) t["t" + d] = { nombre: "Torre " + d, direccion: d, activa: true };
    return t;
  }
  // siempre son 12, de lo guardado solo tomo el nombre y si está activa
  function normalizarTorres(guardadas) {
    const t = torresDeFabrica();
    for (const id of Object.keys(t))
      if (guardadas && guardadas[id]) {
        t[id].nombre = guardadas[id].nombre || t[id].nombre;
        t[id].activa = guardadas[id].activa !== false;
      }
    return t;
  }
  let torres = normalizarTorres(almacen.get("torres-v1", null));
  let lecturasTorres = {}; // t5: { hum, temp }
  const idsTorres = () => Object.keys(torres).sort((a, b) => torres[a].direccion - torres[b].direccion);
  const torresActivas = () => idsTorres().filter((id) => torres[id].activa);
  const guardarTorres = () => almacen.set("torres-v1", torres);
  // depósito vacío o bomba apagada a mano: no es culpa de la torre
  const nieblaDetenida = () => nivelCritico() || (!vista.automatico && !lecturas.reles.riego);

  function estadoTorre(id) {
    const t = torres[id],
      l = lecturasTorres[id];
    if (!t.activa) return { s: "off", label: "Desactivada", d: "No se vigila ni da alarmas" };
    if (!l || l.hum == null) return { s: "warn", label: "Sin dato", d: "El sensor no responde" };
    if (nieblaDetenida()) return { s: "warn", label: "Sin niebla", d: "El riego está detenido" };
    if (l.hum < HUMEDAD_RAIZ_MIN) return { s: "bad", label: "Humedad baja", d: "Revisa sus 2 nebulizadores" };
    return { s: "ok", label: "Niebla correcta", d: "" };
  }

  function alarmasTorres() {
    if (nieblaDetenida()) return [];
    const act = torresActivas(),
      a = [];
    const bajas = act.filter((id) => estadoTorre(id).s === "bad"),
      mudas = act.filter((id) => estadoTorre(id).label === "Sin dato");
    if (act.length >= 3 && bajas.length * 2 >= act.length)
      a.push({
        key: "torres",
        lv: "bad",
        title: `${bajas.length} de ${act.length} torres con humedad de raíces baja`,
        act: "La falla es común a todas: revisa la bomba, el filtro de anillos y la manguera principal antes que las boquillas.",
      });
    else
      for (const id of bajas)
        a.push({
          key: "torre-" + id,
          lv: "bad",
          title: `${escaparHtml(torres[id].nombre)}: humedad de raíces baja (${formatoNum(lecturasTorres[id].hum, 0)} %)`,
          act: "Revisa sus 2 nebulizadores (boquilla tapada por sales) y su ramal de 16 mm. Limpia o cambia la boquilla.",
        });
    for (const id of mudas)
      a.push({
        key: "muda-" + id,
        lv: "warn",
        title: `${escaparHtml(torres[id].nombre)}: el sensor de humedad no responde`,
        act: "Revisa el cable RS485 y la alimentación del sensor. Si la torre ya no se usa, desactívala en Torres.",
      });
    return a;
  }

  function textoResumenTorres() {
    const act = torresActivas(),
      ok = act.filter((id) => estadoTorre(id).s === "ok").length,
      ret = idsTorres().length - act.length;
    return (
      (!lecturas.conWifi
        ? `${act.length} torres activas, sin datos de sus sensores`
        : `${ok} de ${act.length} torres con niebla correcta`) +
      (ret ? ` · ${ret} desactivada${ret > 1 ? "s" : ""}` : "")
    );
  }
  function pintarResumenTorres() {
    const act = torresActivas().length;
    $("eyebrowCultivo").textContent =
      `Cultivo actual · ${act} torres aeropónicas al aire libre · ${act * PLANTAS_POR_TORRE} plantas`;
    $("torresTexto").textContent = textoResumenTorres();
    $("torresMini").innerHTML = idsTorres()
      .map((id) => {
        const e = estadoTorre(id),
          t = torres[id];
        return `<button type="button" class="mini" data-torre="${id}" data-s="${e.s}" aria-label="${escaparHtml(t.nombre)}: ${e.label}">${e.s === "off" ? ICONOS.close : ICONOS[e.s]}${t.direccion}</button>`;
      })
      .join("");
  }
  function mosaicoTorre(id) {
    const t = torres[id],
      l = lecturasTorres[id] || {},
      e = estadoTorre(id);
    return `<button type="button" class="tile meas" data-torre="${id}" data-s="${e.s}" aria-label="${escaparHtml(t.nombre)}: ${t.activa ? formatoNum(l.hum, 0) + " %, " : ""}${e.label}. Ver detalle">
    <span class="nm">${escaparHtml(t.nombre)}</span><span class="chev">${ICONOS.chev}</span>
    <span class="num">${t.activa ? formatoNum(l.hum, 0) : "–"}<small>${t.activa ? "%" : ""}</small></span>
    <span class="state">${e.s === "off" ? ICONOS.close : ICONOS[e.s]}${e.label}</span>
    <span class="ideal">${t.activa && l.temp != null ? `Cámara a ${formatoNum(l.temp)} °C · ` : ""}sensor ${t.direccion}</span>${e.d ? `<span class="eff">${e.d}</span>` : ""}</button>`;
  }
  function mostrarTorres() {
    const act = torresActivas();
    $("torresTabTexto").textContent = textoResumenTorres() + ` · ${act.length * PLANTAS_POR_TORRE} plantas`;
    $("listaTorres").innerHTML =
      idsTorres().map(mosaicoTorre).join("") || `<p class="hint">No hay torres registradas.</p>`;
  }

  const BARRA_HUMEDAD = { scale: () => [0, 100], band: () => [HUMEDAD_RAIZ_MIN, 100] };
  function panelTorre(kind, id) {
    const confirmar = (texto, c, boton) =>
      `<div class="confirm">${texto}<div class="btns"><button type="button" class="btn primary" data-c="${c}">${boton}</button><button type="button" class="btn" data-c="no">Cancelar</button></div></div>`;
    const t = torres[id];
    if (!t) return ["Torre", `<p class="hint">Esta torre ya no está en la lista.</p>`];
    const l = lecturasTorres[id] || {},
      e = estadoTorre(id),
      nombre = escaparHtml(t.nombre);
    let c = `<div class="meas" data-s="${e.s}" style="display:grid;gap:6px"><span class="num">${t.activa ? formatoNum(l.hum, 0) : "–"}<small>${t.activa ? "% de humedad" : ""}</small></span>${t.activa && l.hum != null ? barraRango(BARRA_HUMEDAD, l.hum) : ""}<span class="state">${e.s === "off" ? "" : ICONOS[e.s]}${e.label}</span><span class="ideal">Ideal: ${HUMEDAD_RAIZ_MIN} % o más</span>${e.d ? `<span class="eff">${e.d}</span>` : ""}</div>
    <dl class="kv"><div><dt>Qué se mide</dt><dd>Humedad dentro del tubo, donde cuelgan las raíces. Con niebla correcta la cámara está casi saturada.</dd></div>
    <div><dt>Datos de la torre</dt><dd>2 nebulizadores de 7 L/h (arriba y abajo) · ${PLANTAS_POR_TORRE} plantas · sensor XY-MD01 con dirección ${t.direccion}${t.activa && l.temp != null ? ` · cámara a ${formatoNum(l.temp)} °C` : ""}</dd></div>
    <div><dt>Qué hace el sistema</dt><dd>Lee el sensor cada 12 s. Si la humedad se queda bajo ${HUMEDAD_RAIZ_MIN} % durante 3 min con el riego funcionando, registra una alarma para revisar sus nebulizadores. Si baja la mitad de las torres a la vez, avisa de una falla en la bomba, el filtro o la manguera principal.</dd></div></dl>`;
    const cp = vista.confirmacionPanel;
    if (!puedeOperar())
      c += `<p class="hint">Tu perfil es de solo lectura. Para activar o desactivar una torre, avisa al administrador.</p>`;
    else if (cp === "nombre")
      c += `<label class="field" for="trNombre">Nuevo nombre<input id="trNombre" maxlength="20" value="${nombre}"></label><div class="btns"><button type="button" class="btn primary" data-c="torre-nombre-ok">Guardar nombre</button><button type="button" class="btn" data-c="no">Cancelar</button></div>`;
    else if (cp === "desactivar")
      c += confirmar(
        `¿Desactivar ${nombre}? Dejará de vigilarse y no dará alarmas. Cierra la llave de paso de su ramal para no perder solución. El riego y las demás torres siguen igual.`,
        "torre-desactivar-ok",
        "Sí, desactivar",
      );
    else
      c +=
        `<div class="label">Administrar torre</div><div class="btns">` +
        (t.activa
          ? `<button type="button" class="btn danger" data-c="torre-desactivar">Desactivar torre</button>`
          : `<button type="button" class="btn primary" data-c="torre-activar">Activar torre</button>`) +
        `<button type="button" class="btn" data-c="torre-nombre">Cambiar nombre</button></div>`;
    return [t.nombre, c];
  }

  function guardarTorre(id, datos, texto) {
    if (!puedeOperar()) return;
    vista.confirmacionPanel = null;
    torres[id] = { ...torres[id], ...datos };
    guardarTorres();
    agregarEvento("i", texto[0].toUpperCase() + texto.slice(1), "Tú", "user");
    mostrarMensaje("Listo: " + texto);
    if (vista.panel) mostrarPanel();
    actualizarPantalla();
  }
  function accionTorre(c) {
    const p = vista.panel,
      id = p && p.key,
      t = id && torres[id];
    if (!t) return;
    if (c === "torre-desactivar") {
      vista.confirmacionPanel = "desactivar";
      return mostrarPanel();
    }
    if (c === "torre-nombre") {
      vista.confirmacionPanel = "nombre";
      mostrarPanel();
      return $("trNombre")?.focus();
    }
    if (c === "torre-desactivar-ok")
      return guardarTorre(id, { activa: false }, `${t.nombre} desactivada: ya no se vigila`);
    if (c === "torre-activar") return guardarTorre(id, { activa: true }, `${t.nombre} activada de nuevo`);
    if (c === "torre-nombre-ok") {
      const nombre = $("trNombre").value.trim();
      if (!nombre || nombre === t.nombre) {
        vista.confirmacionPanel = null;
        return mostrarPanel();
      }
      return guardarTorre(id, { nombre }, `${t.nombre} ahora se llama ${nombre}`);
    }
  }

  function calcularAlarmas() {
    const s = lecturas.s,
      p = parametrosActuales(),
      a = [];
    if (!lecturas.conWifi && Date.now() - vista.ultimaLectura > 35000)
      a.push({
        key: "conn",
        lv: "bad",
        title: "Sin comunicación con el ESP32",
        act: "No llega ninguna lectura. Verifica la alimentación eléctrica y la conexión WiFi del controlador.",
      });
    if (s.lvl == null) return a;
    if (nivelCritico())
      a.push({
        key: "lvl2",
        lv: "bad",
        title: `Nivel del depósito crítico (${formatoNum(s.lvl, 0)} %)`,
        act: "Repón la solución nutritiva. La nebulización se detuvo para proteger la bomba.",
      });
    else if (s.lvl <= 25)
      a.push({
        key: "lvl1",
        lv: "warn",
        title: `Nivel del depósito bajo (${formatoNum(s.lvl, 0)} %)`,
        act: "Programa la reposición de solución nutritiva.",
      });
    if (s.wt > p.aguaMax)
      a.push({
        key: "wt",
        lv: "warn",
        title: `Temperatura de la solución alta (${formatoNum(s.wt)} °C)`,
        act: "Sombrea o enfría el depósito: baja el oxígeno disuelto y aumenta el riesgo de Pythium.",
      });
    else if (s.wt < p.aguaMin)
      a.push({
        key: "wt",
        lv: "warn",
        title: `Temperatura de la solución baja (${formatoNum(s.wt)} °C)`,
        act: "Aísla o temperea el depósito.",
      });
    if (lecturas.heladaActiva)
      a.push({
        key: "frost",
        lv: "bad",
        title: `Riesgo de helada (aire a ${formatoNum(s.at)} °C)`,
        act: "Cubre las torres con manta térmica agrícola y revisa las hojas al amanecer.",
      });
    else if (s.at < p.aireMin)
      a.push({
        key: "at",
        lv: "warn",
        title: `Temperatura del aire baja (${formatoNum(s.at)} °C)`,
        act: `Vigila el pronóstico: si baja a ${p.heladaMin} °C hay riesgo de helada; ten lista la manta térmica.`,
      });
    if (s.at > p.aireMax)
      a.push({
        key: "at",
        lv: "warn",
        title: `Temperatura del aire alta (${formatoNum(s.at)} °C)`,
        act: "Revisa que la malla raschel cubra todas las torres: riesgo de espigado.",
      });
    if (lecturas.luzAyer > p.dliMax)
      a.push({
        key: "dli",
        lv: "warn",
        title: `Luz diaria alta ayer (${formatoNum(lecturas.luzAyer)} mol/m²)`,
        act: "Revisa que la malla raschel cubra todas las torres: el exceso de luz favorece el tipburn.",
      });
    else if (lecturas.luzAyer < p.dliMin)
      a.push({
        key: "dli",
        lv: "warn",
        title: `Luz diaria baja ayer (${formatoNum(lecturas.luzAyer)} mol/m²)`,
        act: "La cosecha puede retrasarse. Si se repite muchos días, evalúa una malla de menor sombra o días nublados prolongados.",
      });
    if (s.ph > p.phMax + 0.5 || s.ph < p.phMin - 0.5)
      a.push({
        key: "ph",
        lv: "warn",
        title: `pH fuera de los parámetros en más de 0,5 (${formatoNum(s.ph, 2)})`,
        act: "Verifica las reservas de pH+ y pH− y la calibración del sensor.",
      });
    if (s.ec > p.ecMax)
      a.push({
        key: "ec",
        lv: "warn",
        title: `CE por encima de los parámetros (${formatoNum(s.ec, 2)} mS/cm)`,
        act: "Diluye la solución con agua limpia.",
      });
    else if (s.ec < p.ecMin * 0.75)
      a.push({
        key: "ec",
        lv: "warn",
        title: `CE muy por debajo de los parámetros (${formatoNum(s.ec, 2)} mS/cm)`,
        act: "Verifica los frascos de concentrado A y B y sus bombas dosificadoras.",
      });
    a.push(...alarmasTorres());
    return a;
  }

  // Dibujo de la torre (SVG)
  function peorEstado(list) {
    return !list.length ? "warn" : list.includes("bad") ? "bad" : list.includes("warn") ? "warn" : "ok";
  }
  function dibujarTorre() {
    const p = parametrosActuales(),
      s = lecturas.s,
      R = lecturas.reles;
    const zonaAire = peorEstado(
      VARIABLES.filter((v) => v.zone === "air" && valorDe(v) != null).map((v) => v.eval(valorDe(v), p).s),
    );
    const zonaDeposito = peorEstado(
      ["lvl", "ec", "ph", "wt"].filter((k) => s[k] != null).map((k) => buscarVariable(k).eval(s[k], p).s),
    );
    const torresMal = torresActivas().filter((id) => estadoTorre(id).s === "bad").length;
    const zonaRaiz = !lecturas.conWifi ? "warn" : nivelCritico() || torresMal ? "bad" : "ok";
    const lvl = Math.max(0, Math.min(100, s.lvl)),
      top = 170,
      bot = 204,
      wy = top + (bot - top) * (1 - lvl / 100);
    const puertos = [
      [40, -1],
      [64, 1],
      [88, -1],
      [112, 1],
      [136, -1],
      [160, 1],
    ];
    const planta = (y, d) => {
      const x = 150 + d * 30;
      return `<g transform="translate(${x} ${y})"><ellipse cx="${d * 6}" cy="2" rx="17" ry="9" fill="var(--leaf-2)"/><ellipse cx="${d * 12}" cy="-4" rx="11" ry="8" fill="var(--leaf)"/><ellipse cx="0" cy="-6" rx="10" ry="7" fill="var(--leaf)"/><path d="M${-d * 2} 0 l${d * 14} -6" stroke="var(--leaf-2)" stroke-width="1.4" stroke-linecap="round"/></g>`;
    };
    const puerto = (y, d) =>
      `<path d="M${150 + d * 14} ${y + 6} l${d * 12} -10 v8 l${-d * 12} 10z" fill="var(--off)"/>`;
    const raices = (y, d) =>
      `<path d="M${150 + d * 10} ${y + 6} q${-d * 6} 6 ${-d * 8} 14 M${150 + d * 8} ${y + 8} q${-d * 2} 8 ${-d * 4} 16" stroke="var(--root)" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
    let niebla = "";
    for (let i = 0; i < 16; i++) {
      const x = 140 + ((i * 7) % 20),
        y = 34 + ((i * 29) % 132);
      niebla += `<circle cx="${x}" cy="${y}" r="${1.3 + (i % 3) * 0.5}" style="animation-delay:${(i % 6) * 0.25}s"/>`;
    }
    $("plantSvg").innerHTML = `
    <g transform="translate(46 30)">${s.lux == null ? "" : s.lux > 0 ? `<circle r="${8 + Math.min(1, s.lux / 28000) * 4}" fill="#f2c94c"/>` : `<path d="M4 -9 a9 9 0 1 0 6 13 a7 7 0 0 1 -6 -13z" fill="var(--off)"/>`}</g>
    <path d="M70 7 H230" stroke="var(--muted)" stroke-width="2" stroke-dasharray="3 3" stroke-linecap="round"/>
    <path d="M70 7 V14 M230 7 V14" stroke="var(--muted)" stroke-width="2" stroke-linecap="round"/>
    <rect x="136" y="22" width="28" height="150" rx="6" fill="var(--chamber)" stroke="var(--muted)" stroke-width="1.5"/>
    <rect x="132" y="16" width="36" height="9" rx="3" fill="var(--muted)"/>
    ${puertos.map(([y, d]) => raices(y, d)).join("")}
    <g class="mist ${R.riego ? "on" : "off"}">${niebla}</g>
    ${puertos.map(([y, d]) => puerto(y, d) + planta(y, d)).join("")}
    <rect x="96" y="${top}" width="108" height="${bot - top}" rx="8" fill="var(--surface-2)" stroke="var(--line)"/>
    <rect x="98" y="${Math.max(top + 2, wy)}" width="104" height="${Math.max(0, bot - 2 - Math.max(top + 2, wy))}" rx="6" fill="var(--water)"/>
    <path d="M200 192 h16 v-180 h-60 v6" stroke="var(--muted)" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="236" y="11" font-size="9" fill="var(--muted)">malla 65 %</text>`;
    const icon = (z) => ICONOS[z];
    const riego = !lecturas.conWifi
      ? "Sin datos"
      : nivelCritico()
        ? "Nebulización detenida"
        : torresMal
          ? `${torresMal} torre${torresMal > 1 ? "s" : ""} con poca niebla`
          : R.riego
            ? "Nebulizando"
            : "Nebulización en pausa";
    $("zones").innerHTML = [
      [
        "air",
        "var(--leaf)",
        "Zona foliar",
        zonaAire,
        !lecturas.conWifi ? "Sin datos" : zonaAire === "ok" ? "En rango" : "Revisar",
      ],
      ["root", "var(--root)", "Zona radicular", zonaRaiz, riego],
      [
        "tank",
        "var(--water)",
        "Depósito",
        zonaDeposito,
        s.lvl == null
          ? "Sin datos"
          : `${formatoNum(s.lvl, 0)} % · ${zonaDeposito === "ok" ? "en rango" : zonaDeposito === "bad" ? "grave" : "revisar"}`,
      ],
    ]
      .map(
        ([id, c, n, z, t]) =>
          `<div class="zone" data-s="${z}"><i style="background:${c}"></i><div><b>${n}</b><span class="st">${icon(z)}${t}</span></div></div>`,
      )
      .join("");
  }
  function diasDeCultivo() {
    if (!fechaSiembra) return null;
    return Math.max(0, Math.floor((lecturas.t - new Date(fechaSiembra + "T00:00").getTime()) / 864e5));
  }

  function actualizarPantalla() {
    const p = parametrosActuales(),
      s = lecturas.s,
      alarmas = calcularAlarmas();
    const claves = new Set(alarmas.map((x) => x.key + x.lv));
    for (const x of alarmas)
      if (!vista.clavesAlarmas.has(x.key + x.lv)) agregarEvento(x.lv === "bad" ? "b" : "w", x.title, "Aviso", x.lv);
    vista.clavesAlarmas = claves;

    const segundos = Math.round((Date.now() - vista.ultimaLectura) / 1000),
      conexion = $("conn");
    if (lecturas.conWifi) {
      conexion.dataset.s = "ok";
      $("connText").innerHTML = `En línea<span class="ctime"> · ${horaMin(lecturas.t)}</span>`;
    } else if (segundos < 35) {
      conexion.dataset.s = "wait";
      $("connText").textContent = `Sin datos hace ${segundos} s`;
    } else {
      conexion.dataset.s = "lost";
      $("connText").textContent = "Sin conexión";
    }
    $("profileLine").textContent = "Parámetros: " + p.name;

    const graves = alarmas.filter((x) => x.lv === "bad").length,
      avisos = alarmas.length - graves,
      estadoGeneral = graves ? "bad" : avisos ? "warn" : "ok";
    $("summary").dataset.s = estadoGeneral;
    $("sumIcon").innerHTML = ICONOS[estadoGeneral];
    $("sumTitle").textContent = graves
      ? (graves === 1 ? "1 alarma crítica activa" : `${graves} alarmas críticas activas`) +
        (avisos ? ` · ${avisos} advertencia${avisos > 1 ? "s" : ""}` : "")
      : avisos
        ? avisos === 1
          ? "1 advertencia activa"
          : `${avisos} advertencias activas`
        : "Todas las variables dentro de los parámetros";
    $("sumSub").textContent =
      (lecturas.conWifi ? `Última lectura hace ${Math.min(segundos, 9)} s` : "Todavía no se recibe ninguna lectura") +
      (!lecturas.conWifi
        ? ""
        : ` · ${esDeDia(lecturas.t) ? "de día" : "de noche"} · ${vista.automatico ? "modo automático" : "modo manual"}`);
    $("alerts").innerHTML = alarmas
      .map(
        (x) =>
          `<div class="alert ${x.lv === "bad" ? "bad" : ""}" role="${x.lv === "bad" ? "alert" : "note"}"><span class="ic">${ICONOS[x.lv]}</span><span class="lv">${x.lv === "bad" ? "ALARMA CRÍTICA" : "ADVERTENCIA"}</span><b>${x.title}</b><span>${x.act}</span></div>`,
      )
      .join("");
    $("cropName").textContent = p.name;
    const dias = diasDeCultivo();
    $("cropMeta").textContent =
      (dias == null ? "Sin fecha de siembra" : `Día ${dias} desde la siembra`) +
      ` · parámetros: pH ${formatoNum(p.phMin)}–${formatoNum(p.phMax)} · CE ${formatoNum(p.ecMin)}–${formatoNum(p.ecMax)} mS/cm`;
    const mosaico = (v) => {
      const val = valorDe(v),
        e = val == null ? estado("warn", "Sin dato", "El sensor no está enviando lecturas") : v.eval(val, p);
      return `<button type="button" class="tile meas" data-var="${v.k}" data-s="${e.s}" aria-label="${v.name}: ${formatoNum(val, v.d)} ${v.unit}, ${e.label}. Ideal ${v.ideal(p)}. Ver detalle">
      <span class="nm">${v.name}</span><span class="chev">${ICONOS.chev}</span>
      <span class="num">${formatoNum(val, v.d)}<small>${v.unit}</small></span>${barraRango(v, val, p)}
      <span class="state">${ICONOS[e.s]}${e.label}</span><span class="ideal">Ideal: ${v.ideal(p)}</span>${e.eff ? `<span class="eff">${e.eff}</span>` : ""}</button>`;
    };
    $("varsAir").innerHTML = VARIABLES.filter((v) => v.zone === "air")
      .map(mosaico)
      .join("");
    $("varsRoot").innerHTML = VARIABLES.filter((v) => v.zone === "root")
      .map(mosaico)
      .join("");
    dibujarTorre();
    $("devs").innerHTML = EQUIPOS.map((k) => {
      const d = estadoEquipo(k);
      return `<button type="button" class="tile dev" data-dev="${k}" data-on="${d.on}" data-s="${d.s || "ok"}" aria-label="${d.name}: ${d.d}. Abrir controles">
      <span class="ic">${ICONOS[d.s === "bad" ? "bad" : d.ic]}</span><span><span class="t">${d.name}</span><br><span class="d">${d.d}</span></span></button>`;
    }).join("");
    $("modeLine").textContent = !lecturas.conWifi
      ? "Sin conexión"
      : vista.automatico
        ? "Modo automático"
        : "Modo manual";
    pintarResumenTorres();
    if (vista.pestana === "torres") mostrarTorres();

    if (vista.pestana === "historial") mostrarHistorial();
    if (vista.pestana === "control") mostrarControl(false);
    if (vista.panel && vista.confirmacionPanel !== "nombre") mostrarPanel();
  }

  let ultimoFoco;
  function abrirPanel(kind, key) {
    ultimoFoco = document.activeElement;
    vista.panel = { kind, key };
    vista.confirmacionPanel = null;
    $("sheetHost").innerHTML = "";
    mostrarPanel();
    $("sheetClose")?.focus();
  }
  function cerrarPanel() {
    vista.panel = null;
    $("sheetHost").innerHTML = "";
    ultimoFoco?.focus();
  }
  function marcoPanel(titulo, contenido) {
    return `<div class="sheet-bg" data-bg="1"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheetTitle"><div class="grab"></div>
    <div class="hd"><h2 id="sheetTitle">${titulo}</h2><button type="button" class="icon-btn" id="sheetClose" data-close aria-label="Cerrar" style="background:var(--surface-2)">${ICONOS.close}</button></div>
    <div id="sheetBody" style="display:grid;gap:14px">${contenido}</div></div></div>`;
  }
  function mostrarPanel() {
    const { kind, key } = vista.panel,
      p = parametrosActuales(),
      contenedor = $("sheetHost");
    let titulo, contenido;
    if (kind === "torre") [titulo, contenido] = panelTorre(kind, key);
    else if (kind === "var") {
      const v = buscarVariable(key),
        val = valorDe(v),
        e = val == null ? estado("warn", "Sin dato", "El sensor no está enviando lecturas") : v.eval(val, p);
      titulo = v.name;
      contenido = `<div class="meas" data-s="${e.s}" style="display:grid;gap:6px"><span class="num">${formatoNum(val, v.d)}<small>${v.unit}</small></span>${barraRango(v, val, p)}<span class="state">${ICONOS[e.s]}${e.label}</span><span class="ideal">Ideal: ${v.ideal(p)}</span>${e.eff ? `<span class="eff">${e.eff}</span>` : ""}</div>
      <dl class="kv"><div><dt>Qué es</dt><dd>${v.what}</dd></div><div><dt>Rango ideal para ${escaparHtml(p.name.toLowerCase())}</dt><dd>${v.ideal(p)} <span class="hint">(${escaparHtml(p.src || "parámetros propios")})</span></dd></div><div><dt>Qué hace el sistema</dt><dd>${v.does(p)}</dd></div></dl>
      <div><div class="label">Últimas 24 horas</div><svg class="plot" id="sheetPlot" viewBox="0 0 640 220" role="img" aria-label="Gráfica de 24 horas de ${v.name}"></svg></div>`;
    } else {
      const d = estadoEquipo(key);
      titulo = d.name;
      const bloqueado = key === "riego" && nivelCritico();
      const mezclaRestante = lecturas.ultimaDosis ? (p.mezcla * 60000 - (lecturas.t - lecturas.ultimaDosis)) / 1000 : 0;
      const estadoTexto = `<div class="row"><div><div class="word" style="font-size:24px">${d.on ? (key === "dosis" ? "Dosificando" : key === "riego" ? "Nebulizando" : "Encendida") : !lecturas.conWifi ? "Sin datos" : key === "dosis" ? "En espera" : key === "riego" && bloqueado ? "Detenida" : key === "riego" && vista.automatico ? "En pausa" : "Apagada"}</div><p class="hint">${d.d}</p></div>
      ${key !== "dosis" ? `<button type="button" class="switch" role="switch" data-eq="${key}" aria-checked="${d.on}" aria-label="${d.name}" ${vista.automatico || bloqueado || !lecturas.conWifi || !puedeOperar() ? "disabled" : ""}></button>` : ""}</div>`;
      const explicacion = {
        riego: `Ciclo temporizado: ${p.riegoSeg} s encendida, pausa de ${p.pausaDia} s (día) y ${p.pausaNoche} s (noche). Protección por nivel ≤ 10 %.`,
        dosis: `Evalúa CE y pH en cada lectura. Para la CE dosifica ${formatoNum(p.dosisCE, 0)} s de concentrado A y luego ${formatoNum(p.dosisCE, 0)} s de B; para el pH, ${formatoNum(p.dosisPH)} s de corrector. Espera ${p.mezcla} min de mezcla entre dosis.`,
      }[key];
      let controles = "";
      if (!puedeOperar())
        controles = `<p class="hint">Tu perfil es de solo lectura. Si hace falta operar un equipo, avisa al administrador.</p>`;
      else if (key === "dosis") {
        const can = lecturas.conWifi && lecturas.s.lvl > 10 && !lecturas.dosisEnCurso && !(mezclaRestante > 0);
        const why = !lecturas.conWifi
          ? "Sin conexión con el cultivo."
          : nivelCritico()
            ? "No se puede: el depósito está casi vacío."
            : lecturas.dosisEnCurso
              ? "Hay una dosis en curso."
              : mezclaRestante > 0
                ? `Espera ${duracion(mezclaRestante)} a que se mezcle la última dosis.`
                : "Añade una dosis si lo ves necesario.";
        controles = `<div class="label">Añadir a mano</div><p class="hint">${why}</p><div class="dose">
        <button type="button" class="btn" data-dose="nut" ${can ? "" : "disabled"}>Nutrientes A + B<small>${formatoNum(p.dosisCE, 0)} s de cada uno</small></button>
        <button type="button" class="btn" data-dose="phup" ${can ? "" : "disabled"}>Subir pH<small>Dosis de ${formatoNum(p.dosisPH)} s</small></button>
        <button type="button" class="btn" data-dose="phdn" ${can ? "" : "disabled"}>Bajar pH<small>Dosis de ${formatoNum(p.dosisPH)} s</small></button></div>`;
      } else if (!puedeOperar()) controles = "";
      else if (!lecturas.conWifi)
        controles = `<p class="hint">Sin conexión con el cultivo: no se puede operar este equipo.</p>`;
      else if (vista.automatico)
        controles = `<p class="hint">En modo automático lo gobierna el ESP32. Cambia a modo manual para operarlo.</p><div class="btns"><button type="button" class="btn tonal" data-c="manual-ask">Cambiar a modo manual</button></div>`;
      else if (bloqueado) controles = `<p class="hint">Bloqueado hasta que rellenes el depósito.</p>`;
      const confirmacion = {
        manual: [
          "¿Cambiar a modo manual? Los lazos de control quedarán en pausa; la protección de la bomba por nivel sigue activa.",
          "manual-yes",
          "Sí, cambiar a manual",
        ],
        "riego-off": [
          "¿Detener la nebulización? Sin niebla, las raíces se deshidratan en pocos minutos.",
          "riego-yes",
          "Sí, apagar",
        ],
        ...(vista.confirmacionPanel && vista.confirmacionPanel.startsWith("dose:")
          ? {
              [vista.confirmacionPanel]: [
                `¿Añadir una dosis para ${DOSIS[vista.confirmacionPanel.slice(5)].name}?`,
                "dose-yes",
                "Sí, añadir",
              ],
            }
          : {}),
      }[vista.confirmacionPanel];
      contenido =
        estadoTexto +
        `<dl class="kv"><div><dt>Cómo funciona</dt><dd>${explicacion}</dd></div></dl>` +
        controles +
        (confirmacion
          ? `<div class="confirm">${confirmacion[0]}<div class="btns"><button type="button" class="btn primary" data-c="${confirmacion[1]}">${confirmacion[2]}</button><button type="button" class="btn" data-c="no">Cancelar</button></div></div>`
          : "");
    }
    if (contenedor.firstChild) {
      $("sheetTitle").textContent = titulo;
      const sb = $("sheetBody"),
        y = sb.parentElement.scrollTop;
      const f = document.activeElement?.dataset?.c || document.activeElement?.dataset?.dose;
      sb.innerHTML = contenido;
      sb.parentElement.scrollTop = y;
      if (f) sb.querySelector(`[data-c="${f}"],[data-dose="${f}"]`)?.focus();
    } else contenedor.innerHTML = marcoPanel(titulo, contenido);
    if (kind === "var") dibujarGrafica($("sheetPlot"), serieDatos(key, "dia"), buscarVariable(key), p);
  }
  $("sheetHost").addEventListener("click", (e) => {
    if (e.target.dataset.bg) cerrarPanel();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && vista.panel) cerrarPanel();
  });

  let temporizadorMensaje;
  function mostrarMensaje(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(temporizadorMensaje);
    temporizadorMensaje = setTimeout(() => (t.hidden = true), 2600);
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.torre) return abrirPanel("torre", b.dataset.torre);
    if (b.dataset.ir) return irA(b.dataset.ir);
    if (b.dataset.c && b.dataset.c.startsWith("torre-")) return accionTorre(b.dataset.c);
    if (b.dataset.var) return abrirPanel("var", b.dataset.var);
    if (b.dataset.dev) return abrirPanel("dev", b.dataset.dev);
    if (b.dataset.close != null) return cerrarPanel();
    const c = b.dataset.c;
    if (!c) return;
    if (c === "no") {
      vista.confirmacionPanel = null;
      vista.confirmarManual = false;
      vista.panel ? mostrarPanel() : mostrarControl(true);
    }
  });

  // Gráfica en SVG, sin librerías
  function serieDatos(k, period) {
    const now = lecturas.t;
    if (period === "dia")
      return registros.filter((r) => r.t > now - 864e5 && r[k] != null).map((r) => ({ t: r.t, v: r[k] }));
    const rango = period === "semana" ? 7 * 864e5 : 30 * 864e5,
      intervalo = period === "semana" ? 36e5 : 4 * 36e5,
      salida = [];
    let actual = null;
    for (const r of registros) {
      if (r.t <= now - rango || r[k] == null) continue;
      const b = Math.floor(r.t / intervalo) * intervalo;
      if (!actual || actual.t !== b) {
        actual && salida.push({ t: actual.t, v: actual.sum / actual.n });
        actual = { t: b, sum: 0, n: 0 };
      }
      actual.sum += r[k];
      actual.n++;
    }
    actual && salida.push({ t: actual.t, v: actual.sum / actual.n });
    return salida;
  }
  function pasoEje(range) {
    const raw = range / 4,
      m = Math.pow(10, Math.floor(Math.log10(raw))),
      n = raw / m;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * m;
  }
  function dibujarGrafica(svg, puntos, v, p) {
    if (!svg) return;
    const W = Math.max(300, Math.round(svg.getBoundingClientRect().width) || 640),
      H = 220,
      L = 44,
      Rm = 12,
      T = 10,
      B = 26;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    if (puntos.length < 2) {
      svg.innerHTML = `<text x="${W / 2}" y="110" text-anchor="middle">Sin datos: no hay equipo conectado</text>`;
      return;
    }
    const [b0, b1] = v.band(p),
      valores = puntos.map((x) => x.v);
    let lo = Math.min(...valores, b0),
      hi = Math.max(...valores, b1);
    if (v.k === "lvl") {
      lo = 0;
      hi = 100;
    } else if (v.k === "hum") {
      lo = Math.min(lo, 40);
      hi = Math.min(100, Math.max(hi, 90));
    }
    const pad = (hi - lo) * 0.08 || 0.5;
    if (v.k !== "lvl") {
      lo -= pad;
      hi += pad;
    }
    const step = pasoEje(hi - lo);
    lo = Math.floor(lo / step) * step;
    hi = Math.ceil(hi / step) * step;
    const t0 = puntos[0].t,
      t1 = puntos[puntos.length - 1].t;
    const x = (t) => L + ((W - L - Rm) * (t - t0)) / (t1 - t0 || 1),
      y = (val) => T + (H - T - B) * (1 - (val - lo) / (hi - lo));
    let g = `<rect x="${L}" y="${y(Math.min(b1, hi))}" width="${W - L - Rm}" height="${Math.max(0, y(Math.max(b0, lo)) - y(Math.min(b1, hi)))}" fill="var(--band)"/>`;
    const dec = step < 0.1 ? 2 : step < 1 ? 1 : 0;
    for (let val = lo; val <= hi + step / 2; val += step)
      g += `<line class="grid" x1="${L}" x2="${W - Rm}" y1="${y(val)}" y2="${y(val)}"/><text x="${L - 6}" y="${y(val) + 4}" text-anchor="end">${formatoNum(val, dec)}</text>`;
    const rango = t1 - t0,
      lab = rango > 3 * 864e5 ? diaMes : horaMin;
    for (let i = 0; i <= 4; i++) {
      const t = t0 + (rango * i) / 4;
      g += `<text x="${x(t)}" y="${H - 6}" text-anchor="${i === 0 ? "start" : i === 4 ? "end" : "middle"}">${lab(t)}</text>`;
    }
    g += `<polyline points="${puntos.map((q) => x(q.t).toFixed(1) + "," + y(q.v).toFixed(1)).join(" ")}" fill="none" stroke="var(--plot)" stroke-width="2.2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`;
    const e = puntos[puntos.length - 1];
    g += `<circle cx="${x(e.t)}" cy="${y(e.v)}" r="4.5" fill="var(--plot)" stroke="var(--surface)" stroke-width="2"/>`;
    svg.innerHTML = g;
  }

  function mostrarHistorial() {
    const v = buscarVariable(vista.varHistorial),
      p = parametrosActuales(),
      puntos = serieDatos(v.k, vista.periodoHistorial);
    $("histVars").innerHTML = VARIABLES.map(
      (x) => `<button type="button" data-hv="${x.k}" aria-pressed="${x.k === vista.varHistorial}">${x.name}</button>`,
    ).join("");
    document
      .querySelectorAll("#histPeriod button")
      .forEach((b) => b.setAttribute("aria-pressed", b.dataset.p === vista.periodoHistorial));
    $("histTitle").textContent = v.name + (v.unit ? ` (${v.unit})` : "");
    $("histRange").textContent = {
      dia: "Últimas 24 h",
      semana: "7 días · promedio por hora",
      mes: "30 días · promedio cada 4 h",
    }[vista.periodoHistorial];
    dibujarGrafica($("histPlot"), puntos, v, p);
    const valores = puntos.map((q) => q.v),
      hay = valores.length > 0,
      promedio = hay ? valores.reduce((a, b) => a + b, 0) / valores.length : null;
    $("histStats").innerHTML = [
      ["Promedio", promedio],
      ["Mínimo", hay ? Math.min(...valores) : null],
      ["Máximo", hay ? Math.max(...valores) : null],
    ]
      .map(([n, val]) => `<div class="stat"><b>${formatoNum(val, v.d)}</b><span>${n}</span></div>`)
      .join("");
    $("feed").innerHTML = vista.eventos
      .slice(0, 20)
      .map(
        (ev) =>
          `<li data-k="${ev.kind}"><span class="ic">${ICONOS[ev.ic] || ICONOS.info}</span><span>${escaparHtml(ev.msg)}<span class="who">${escaparHtml(ev.who)}</span></span><time>${horaMin(ev.t)}</time></li>`,
      )
      .join("");
  }
  $("histVars").addEventListener("click", (e) => {
    const b = e.target.closest("[data-hv]");
    if (b) {
      vista.varHistorial = b.dataset.hv;
      mostrarHistorial();
    }
  });
  $("histPeriod").addEventListener("click", (e) => {
    const b = e.target.closest("[data-p]");
    if (b) {
      vista.periodoHistorial = b.dataset.p;
      mostrarHistorial();
    }
  });
  $("btnCopy").onclick = async () => {
    const v = buscarVariable(vista.varHistorial),
      filas = serieDatos(v.k, vista.periodoHistorial);
    if (!filas.length) {
      $("copyMsg").textContent = "No hay lecturas para copiar.";
      return;
    }
    const textoCsv =
      "fecha;hora;" +
      v.name +
      (v.unit ? " (" + v.unit + ")" : "") +
      "\n" +
      filas
        .map((r) => `${new Date(r.t).toLocaleDateString("es-PE")};${horaMin(r.t)};${formatoNum(r.v, v.d)}`)
        .join("\n");
    try {
      await navigator.clipboard.writeText(textoCsv);
      $("copyMsg").textContent = `Copiadas ${filas.length} filas. Pégalas en Excel.`;
    } catch (e) {
      const a = $("copyArea");
      a.value = textoCsv;
      a.classList.remove("sr");
      a.style.cssText = "width:100%;height:120px;margin-top:8px;border-radius:12px";
      a.select();
      $("copyMsg").textContent = "Selecciona el texto y cópialo con Ctrl+C.";
    }
  };

  function mostrarControl(full) {
    const p = parametrosActuales(),
      s = lecturas.s,
      R = lecturas.reles;
    $("swAuto").setAttribute("aria-checked", lecturas.conWifi && vista.automatico);
    $("swAuto").disabled = !lecturas.conWifi || !puedeOperar();
    $("swAuto").closest(".row").querySelector(".t").textContent =
      "Modo de operación: " + (!lecturas.conWifi ? "sin conexión" : vista.automatico ? "automático" : "manual");
    $("autoDesc").textContent = !lecturas.conWifi
      ? "No se puede leer ni cambiar el modo porque el ESP32 no está conectado."
      : vista.automatico
        ? "El ESP32 ejecuta los lazos de control de los parámetros (nebulización y dosificación de CE y pH) y vigila la luz diaria y el riesgo de helada."
        : "Operación manual de actuadores. Si se pierde la comunicación durante 5 min, el ESP32 vuelve a modo automático.";
    $("autoConfirm").innerHTML = vista.confirmarManual
      ? `<div class="confirm">¿Cambiar a modo manual? Los lazos de control quedarán en pausa; la protección de la bomba por nivel sigue activa.
    <div class="btns"><button type="button" class="btn primary" data-c="manual-yes">Sí, cambiar a manual</button><button type="button" class="btn" data-c="no">Cancelar</button></div></div>`
      : "";
    const pausa = esDeDia(lecturas.t) ? p.pausaDia : p.pausaNoche,
      restante = ((R.riego ? p.riegoSeg : pausa) * 1000 - (lecturas.t - lecturas.inicioCiclo)) / 1000;
    const mezclaRestante = lecturas.ultimaDosis ? (p.mezcla * 60000 - (lecturas.t - lecturas.ultimaDosis)) / 1000 : 0;
    const proximas = !lecturas.conWifi
      ? [{ ic: "info", when: "Sin conexión", what: "No hay acciones programadas: el ESP32 no está conectado" }]
      : !vista.automatico
        ? [{ ic: "user", when: "Modo manual", what: "Lazos de control en pausa hasta volver a modo automático" }]
        : [
            {
              ic: "drop",
              when: nivelCritico() ? "Detenida" : R.riego ? "Ahora" : "En " + duracion(restante),
              what: nivelCritico()
                ? "Nebulización bloqueada hasta reponer el depósito"
                : R.riego
                  ? `Nebulización en curso (${p.riegoSeg} s)`
                  : "Próxima nebulización",
            },
            { ic: "sun", when: "A las 00:00", what: `Cierre de la luz del día (hoy van ${formatoNum(s.dli)} mol/m²)` },
            {
              ic: "flask",
              when: mezclaRestante > 0 ? "En " + duracion(mezclaRestante) : "Próxima lectura",
              what: "Evaluación de CE y pH para dosificar",
            },
            {
              ic: "frost",
              when: lecturas.heladaActiva ? "Ahora" : "Vigilando",
              what: lecturas.heladaActiva
                ? `Alarma de helada activa: se apaga al subir a ${p.heladaMin + 1} °C`
                : `Alarma de helada si el aire baja a ${p.heladaMin} °C (ahora ${formatoNum(s.at)} °C)`,
            },
          ];
    $("nexts").innerHTML = proximas
      .map(
        (n) =>
          `<div class="next"><span class="ic">${ICONOS[n.ic]}</span><span class="when">${n.when}</span><span class="what">${n.what}</span></div>`,
      )
      .join("");
    if (!full) return;
    mostrarParametros();
    const regla = (
      ic,
      t,
      when,
      then,
      lock = "",
    ) => `<div class="rule"><div class="hd"><span class="ic">${ICONOS[ic]}</span><div><div class="t">${t}</div>${lock ? `<div class="lock">${lock}</div>` : ""}</div></div>
    <div class="flow"><div><b>Cuando</b><span>${when}</span></div><div><b>Entonces</b><span>${then}</span></div></div></div>`;
    $("rules").innerHTML = [
      regla(
        "drop",
        "Nebulización temporizada",
        `pasan ${p.pausaDia} s de pausa de día (${p.diaIni}–${p.diaFin}) o ${p.pausaNoche} s de noche`,
        `nebuliza durante ${p.riegoSeg} s`,
      ),
      regla(
        "flask",
        "Dosificación de CE y pH",
        `CE < ${formatoNum(p.ecMin)} mS/cm o pH fuera de ${formatoNum(p.phMin)}–${formatoNum(p.phMax)}`,
        `dosifica (A y luego B, ${formatoNum(p.dosisCE, 0)} s cada uno; pH ${formatoNum(p.dosisPH)} s); espera ${p.mezcla} min de mezcla; corrige CE antes que pH`,
      ),
      regla(
        "sun",
        "Luz diaria (DLI)",
        "termina el día (00:00)",
        `compara la luz acumulada con ${formatoNum(p.dliMin, 0)}–${formatoNum(p.dliMax, 0)} mol/m² y avisa si queda fuera`,
        "Solo vigila: la malla se maneja a mano",
      ),
      regla(
        "frost",
        "Aviso de helada con histéresis",
        `T aire ≤ ${p.heladaMin} °C`,
        `lanza alarma crítica; se apaga al subir a ${p.heladaMin + 1} °C`,
        "Solo avisa: no hay calefacción",
      ),
      regla(
        "shield",
        "Protección de la bomba",
        "nivel del depósito ≤ 10 %",
        "detiene la nebulización y genera alarma crítica",
        "Siempre activa, también en modo manual",
      ),
    ].join("");
  }
  let editando = null,
    preguntaBorrar = null;
  const CAMPOS_PARAMETROS = [
    [
      "Solución nutritiva",
      [
        ["phMin", "pH mínimo"],
        ["phMax", "pH máximo"],
        ["ecMin", "CE mínima (mS/cm)"],
        ["ecMax", "CE máxima (mS/cm)"],
        ["aguaMin", "T solución mín. (°C)"],
        ["aguaMax", "T solución máx. (°C)"],
      ],
    ],
    [
      "Clima y luz",
      [
        ["aireMin", "T aire mín. (°C)"],
        ["aireMax", "T aire máx. (°C)"],
        ["heladaMin", "Alarma de helada (°C)"],
        ["humMax", "HR máxima (%)"],
        ["dliMin", "Luz diaria mín. (mol/m²)"],
        ["dliMax", "Luz diaria máx. (mol/m²)"],
      ],
    ],
    [
      "Nebulización",
      [
        ["riegoSeg", "Encendido (s)"],
        ["pausaDia", "Pausa diurna (s)"],
        ["pausaNoche", "Pausa nocturna (s)"],
        ["diaIni", "Inicio del día", "time"],
        ["diaFin", "Fin del día", "time"],
      ],
    ],
    [
      "Dosificación",
      [
        ["dosisCE", "Pulso de A y de B (s)"],
        ["dosisPH", "Pulso de pH (s)"],
        ["mezcla", "Espera de mezcla (min)"],
      ],
    ],
  ];
  function mostrarParametros() {
    const claves = CAMPOS_PARAMETROS.flatMap((g) => g[1].map((f) => f[0]));
    $("recipes").innerHTML = Object.entries(parametros)
      .map(([id, r]) => {
        const enUso = id === idEnUso,
          original = PARAMETROS_FABRICA[id],
          modificada = r.builtin && original && ["name", ...claves].some((k) => r[k] !== original[k]);
        const val = (k, t) =>
          t === "time"
            ? r[k]
            : formatoNum(r[k], k.startsWith("ec") || k.startsWith("ph") ? 2 : Number.isInteger(r[k]) ? 0 : 1);
        const formulario = `<div class="edit">
        <label class="field" for="ed-name">Nombre del cultivo<input type="text" id="ed-name" value="${escaparHtml(r.name)}" maxlength="30"></label>
        ${CAMPOS_PARAMETROS.map(([g, fs]) => `<div class="label">${g}</div><div class="fields wide">${fs.map(([k, n, t]) => `<label class="field" for="ed-${k}">${n}<input type="${t === "time" ? "time" : "text"}" ${t ? "" : 'inputmode="decimal"'} id="ed-${k}" value="${val(k, t)}"></label>`).join("")}</div>`).join("")}
        <div class="btns"><button type="button" class="btn primary" data-rsave="${id}">Guardar parámetros</button><button type="button" class="btn" data-rcancel="1">Cancelar</button>
          ${modificada ? `<button type="button" class="btn" data-rreset="${id}">Restablecer valores de la fuente</button>` : ""}</div>
        <p class="hint" id="ed-msg" role="status"></p></div>`;
        const confirmarBorrado =
          preguntaBorrar === id
            ? `<div class="confirm">¿Eliminar los parámetros «${escaparHtml(r.name)}»? Esta acción no se puede deshacer${r.builtin ? " (podrás restaurarla desde «Restaurar parámetros de fábrica»)" : ""}.
        <div class="btns"><button type="button" class="btn primary" data-rdelyes="${id}">Sí, eliminar</button><button type="button" class="btn" data-rcancel="1">Cancelar</button></div></div>`
            : "";
        return `<div class="recipe" data-active="${enUso}">
      <div class="top"><span class="nm">${escaparHtml(r.name)}</span>${enUso ? `<span class="badge-on">En uso</span>` : ""}</div>
      <div class="vals">pH ${formatoNum(r.phMin)}–${formatoNum(r.phMax)} · CE ${formatoNum(r.ecMin)}–${formatoNum(r.ecMax)} mS/cm<br>T aire ${r.aireMin}–${r.aireMax} °C · Luz ${formatoNum(r.dliMin, 0)}–${formatoNum(r.dliMax, 0)} mol/m²·día · Nebulización ${r.riegoSeg} s / ${r.pausaDia} s</div>
      <div class="src">${r.builtin ? "Fuente: " + escaparHtml(r.src) + (modificada ? " · modificada" : "") : "Parámetros propios"}</div>
      ${
        !puedeOperar()
          ? ""
          : editando === id
            ? formulario
            : preguntaBorrar === id
              ? confirmarBorrado
              : `<div class="btns">${enUso ? "" : `<button type="button" class="btn primary" data-ruse="${id}">Usar estos parámetros</button>`}<button type="button" class="btn" data-redit="${id}">Editar</button>
        <button type="button" class="btn danger" data-rdel="${id}" ${enUso ? `disabled title="Activa otros parámetros antes de eliminar estos"` : ""}>Eliminar</button></div>${enUso ? `<p class="hint" style="font-size:12px">Para eliminarlos, activa antes otros parámetros.</p>` : ""}`
      }
    </div>`;
      })
      .join("");
    const faltantes = Object.keys(PARAMETROS_FABRICA).filter((id) => !parametros[id]);
    $("btnRestore").hidden = !faltantes.length || !puedeOperar();
    $("btnNewProfile").hidden = !puedeOperar();
    $("sowDate").disabled = !puedeOperar();
    $("btnRestore").textContent = `Restaurar parámetros de fábrica (${faltantes.length})`;
    $("sowDate").value = fechaSiembra || "";
    $("sowDays").textContent = diasDeCultivo() == null ? "--" : diasDeCultivo() + " días";
  }
  const leerNumero = (id) => parseFloat(($(id).value || "").replace(",", "."));
  $("recipes").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const m = $("profileMsg");
    if (b.dataset.ruse) {
      idEnUso = b.dataset.ruse;
      guardarParametros();
      agregarEvento("i", "Parámetros activados: " + parametrosActuales().name, "Tú", "user");
      m.className = "msg-ok";
      m.textContent = `Parámetros de ${parametrosActuales().name} activados. Se guardan solo en este navegador porque no hay equipo conectado.`;
      actualizarPantalla();
      mostrarParametros();
    }
    if (b.dataset.redit) {
      editando = b.dataset.redit;
      preguntaBorrar = null;
      mostrarParametros();
      $("ed-name").focus();
    }
    if (b.dataset.rcancel) {
      editando = null;
      preguntaBorrar = null;
      mostrarParametros();
    }
    if (b.dataset.rdel) {
      preguntaBorrar = b.dataset.rdel;
      editando = null;
      mostrarParametros();
    }
    if (b.dataset.rdelyes) {
      const id = b.dataset.rdelyes,
        n = parametros[id].name;
      if (id === idEnUso) return;
      delete parametros[id];
      preguntaBorrar = null;
      guardarParametros();
      m.className = "msg-ok";
      m.textContent = `Parámetros «${n}» eliminados.`;
      agregarEvento("w", "Parámetros eliminados: " + n, "Tú", "user");
      mostrarParametros();
    }
    if (b.dataset.rreset) {
      const id = b.dataset.rreset;
      parametros[id] = { ...PARAMETROS_FABRICA[id], builtin: true };
      editando = null;
      guardarParametros();
      m.className = "msg-ok";
      m.textContent = `Parámetros de ${parametros[id].name} restablecidos a los valores de su fuente.`;
      actualizarPantalla();
      mostrarParametros();
    }
    if (b.dataset.rsave) {
      const id = b.dataset.rsave,
        nombre = $("ed-name").value.trim(),
        v = {},
        errores = [];
      for (const [, fs] of CAMPOS_PARAMETROS)
        for (const [k, n, t] of fs) {
          if (t === "time") {
            const x = $("ed-" + k).value;
            if (/^\d{2}:\d{2}$/.test(x)) v[k] = x;
            else errores.push(`«${n}» debe tener formato HH:MM.`);
          } else {
            const x = leerNumero("ed-" + k);
            if (!Number.isFinite(x) || (x < 0 && k !== "heladaMin")) errores.push(`«${n}» debe ser un número.`);
            else v[k] = x;
          }
        }
      if (!nombre) errores.push("Escribe el nombre del cultivo.");
      if (Object.entries(parametros).some(([k, x]) => k !== id && x.name.toLowerCase() === nombre.toLowerCase()))
        errores.push("Ya hay unos parámetros con ese nombre.");
      if (!errores.length) {
        if (v.phMin >= v.phMax) errores.push("pH mínimo debe ser menor que pH máximo.");
        if (v.phMin < 3 || v.phMax > 9) errores.push("El pH debe estar entre 3 y 9.");
        if (v.ecMin >= v.ecMax) errores.push("CE mínima debe ser menor que CE máxima.");
        if (v.aguaMin >= v.aguaMax) errores.push("T solución mínima debe ser menor que la máxima.");
        if (v.aireMin >= v.aireMax) errores.push("T aire mínima debe ser menor que la máxima.");
        if (v.dliMin >= v.dliMax) errores.push("Luz diaria mínima debe ser menor que la máxima.");
        if (v.heladaMin >= v.aireMin) errores.push("La alarma de helada debe estar por debajo de la T aire mínima.");
        if (v.riegoSeg < 1) errores.push("La nebulización debe durar al menos 1 s.");
        if (v.pausaDia > 1800 || v.pausaNoche > 1800)
          errores.push("Pausas mayores de 30 min ponen en riesgo las raíces.");
      }
      if (errores.length) {
        $("ed-msg").className = "msg-err";
        $("ed-msg").textContent = errores.join(" ");
        return;
      }
      Object.assign(parametros[id], { name: nombre, ...v });
      editando = null;
      guardarParametros();
      m.className = "msg-ok";
      m.textContent = `Parámetros «${nombre}» guardados.`;
      agregarEvento("i", "Parámetros modificados: " + nombre, "Tú", "user");
      actualizarPantalla();
      mostrarParametros();
    }
  });
  $("btnRestore").onclick = () => {
    const faltantes = Object.keys(PARAMETROS_FABRICA).filter((id) => !parametros[id]);
    for (const id of faltantes) parametros[id] = { ...PARAMETROS_FABRICA[id], builtin: true };
    const ordenadas = {};
    for (const id of Object.keys(PARAMETROS_FABRICA)) ordenadas[id] = parametros[id];
    for (const [id, r] of Object.entries(parametros)) if (!ordenadas[id]) ordenadas[id] = r;
    parametros = ordenadas;
    guardarParametros();
    $("profileMsg").className = "msg-ok";
    $("profileMsg").textContent = `Se restauraron ${faltantes.length} conjuntos de parámetros de fábrica.`;
    mostrarParametros();
  };
  $("btnNewProfile").onclick = () => {
    let n = 1,
      nombre;
    do {
      nombre = "Mis parámetros " + n++;
    } while (Object.values(parametros).some((x) => x.name === nombre));
    const id = "r" + Date.now();
    parametros[id] = { ...parametrosActuales(), name: nombre, builtin: false, src: "" };
    delete parametros[id].builtin;
    guardarParametros();
    editando = id;
    mostrarParametros();
    $("ed-name").select();
    $("profileMsg").className = "hint";
    $("profileMsg").textContent =
      `Nuevos parámetros creados a partir de ${parametrosActuales().name}. Asígnale el nombre del cultivo y ajusta sus valores.`;
  };
  $("sowDate").onchange = () => {
    fechaSiembra = $("sowDate").value || null;
    almacen.set("siembra", fechaSiembra);
    mostrarParametros();
    actualizarPantalla();
  };

  function aplicarTema(t) {
    if (t === "light" || t === "dark") document.documentElement.setAttribute("data-theme", t);
    else document.documentElement.removeAttribute("data-theme");
    document.querySelectorAll("#theme button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.th === t));
  }
  aplicarTema(almacen.get("theme", "system"));
  $("theme").addEventListener("click", (e) => {
    const b = e.target.closest("[data-th]");
    if (b) {
      aplicarTema(b.dataset.th);
      almacen.set("theme", b.dataset.th);
    }
  });

  const PESTANAS = ["monitoreo", "torres", "historial", "control", "configuracion"];
  const pestanaDelMenu = (tab) => (tab === "torres" ? "monitoreo" : tab);
  function mostrarPestana(tab) {
    vista.pestana = tab;
    document
      .querySelectorAll("nav.tabs button")
      .forEach((b) => b.setAttribute("aria-selected", b.dataset.tab === pestanaDelMenu(tab)));
    document.querySelectorAll("[data-view]").forEach((v) => (v.hidden = v.dataset.view !== tab));
    if (tab === "control") mostrarControl(true);
    if (tab === "configuracion") mostrarParametros();
    if (tab === "torres") mostrarTorres();
    actualizarPantalla();
    window.scrollTo(0, 0);
  }
  function irA(tab) {
    mostrarPestana(tab);
    // para que al recargar vuelva a la misma pestaña
    try {
      if (location.hash !== "#" + tab) history.replaceState(null, "", "#" + tab);
    } catch (e) {}
  }
  document.querySelectorAll("nav.tabs button").forEach((b) => (b.onclick = () => irA(b.dataset.tab)));
  const pestanaDeHash = () => {
    const h = location.hash.slice(1);
    return PESTANAS.includes(h) ? h : null;
  };
  window.addEventListener("hashchange", () => {
    const h = pestanaDeHash();
    if (h) mostrarPestana(h);
  });

  // Acceso de muestra: se compara aquí mismo porque no hay servidor. No usar así en el sistema real
  let rol = "administrador";
  const puedeOperar = () => rol === "administrador";
  $("formLogin").onsubmit = (e) => {
    e.preventDefault();
    const usuario = $("loginUsuario").value.trim().toLowerCase(),
      clave = $("loginClave").value;
    if (!usuario || !clave) {
      $("loginError").textContent = "Escribe tu usuario y tu contraseña.";
      return;
    }
    if (usuario !== "admin" || clave !== "admin") {
      $("loginError").textContent = "Usuario o contraseña incorrectos.";
      return;
    }
    $("loginError").textContent = "";
    $("loginClave").value = "";
    $("sesionCorreo").textContent = "admin";
    $("sesionRol").textContent = "Administrador · sin equipo conectado";
    $("pantallaLogin").hidden = true;
    document.querySelector(".shell").hidden = false;
    mostrarPestana(pestanaDeHash() || "monitoreo");
  };
  $("btnSalir").onclick = () => {
    cerrarPanel();
    document.querySelector(".shell").hidden = true;
    $("pantallaLogin").hidden = false;
    $("loginUsuario").focus();
  };
})();
