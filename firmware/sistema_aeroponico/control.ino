bool bombaManual = false;
bool primerRiego = true;
bool depositoBajo = false;
unsigned long inicioFase = 0;

void ponerBomba(bool encender) {
  if (encender == bombaEncendida) return;
  bombaEncendida = encender;
  digitalWrite(RELE_BOMBA, encender ? RELE_ENCENDIDO : RELE_APAGADO);
}

bool esDeDia() {
  int minutos = minutosDelDia();
  if (minutos >= 0) return minutos >= inicioDia && minutos < finDia;
  // si no hay hora de internet me guio por la luz
  if (isnan(luxActual)) return true;
  return luxActual > 50;
}

void controlarRiego() {
  // Sin agua no se prende la bomba, ni en manual
  if (depositoBajo) {
    ponerBomba(false);
    return;
  }

  if (!modoAutomatico) {
    ponerBomba(bombaManual);
    return;
  }

  unsigned long ahora = millis();
  if (primerRiego) {
    primerRiego = false;
    ponerBomba(true);
    inicioFase = ahora;
    return;
  }

  if (bombaEncendida) {
    if (ahora - inicioFase >= (unsigned long)riegoSeg * 1000UL) {
      ponerBomba(false);
      inicioFase = ahora;
    }
  } else {
    int pausa = esDeDia() ? pausaDia : pausaNoche;
    if (ahora - inicioFase >= (unsigned long)pausa * 1000UL) {
      ponerBomba(true);
      inicioFase = ahora;
    }
  }
}

// Las dosis van en cola para no prender dos bombas a la vez
int colaRele[4];
float colaSegundos[4];
int enCola = 0;
int releDosificando = -1;
unsigned long finDosis = 0;
unsigned long ultimaDosisTermino = 0;
bool yaHuboDosis = false;

void pedirDosis(int rele, float segundos) {
  if (enCola >= 4) return;
  colaRele[enCola] = rele;
  colaSegundos[enCola] = segundos;
  enCola++;
}

void atenderDosis() {
  unsigned long ahora = millis();

  if (releDosificando != -1 && ahora >= finDosis) {
    digitalWrite(releDosificando, RELE_APAGADO);
    releDosificando = -1;
    ultimaDosisTermino = ahora;
    yaHuboDosis = true;
  }

  if (releDosificando == -1 && enCola > 0) {
    releDosificando = colaRele[0];
    finDosis = ahora + (unsigned long)(colaSegundos[0] * 1000);
    digitalWrite(releDosificando, RELE_ENCENDIDO);
    for (int i = 1; i < enCola; i++) {
      colaRele[i - 1] = colaRele[i];
      colaSegundos[i - 1] = colaSegundos[i];
    }
    enCola--;
  }
}

bool dosificando() {
  return releDosificando != -1 || enCola > 0;
}

bool esperandoMezcla() {
  if (!yaHuboDosis) return false;
  return millis() - ultimaDosisTermino < (unsigned long)mezclaMin * 60000UL;
}

void decidirDosis() {
  if (dosificando() || esperandoMezcla() || depositoBajo) return;

  // Primero la CE y despues el pH, porque los nutrientes tambien mueven el pH.
  // A y B van separados, si se juntan se cortan
  if (!isnan(ceSol) && ceSol < ceMin) {
    pedirDosis(RELE_A, dosisCE);
    pedirDosis(RELE_B, dosisCE);
    registrarEvento("dosis", "CE baja (" + String(ceSol, 2) + " mS/cm): dosis de A y B");
    return;
  }

  if (!isnan(phSol) && phSol > phMax) {
    pedirDosis(RELE_PH_MENOS, dosisPH);
    registrarEvento("dosis", "pH alto (" + String(phSol, 2) + "): dosis de pH-");
  } else if (!isnan(phSol) && phSol < phMin) {
    pedirDosis(RELE_PH_MAS, dosisPH);
    registrarEvento("dosis", "pH bajo (" + String(phSol, 2) + "): dosis de pH+");
  }
}

void dosisManual(String tipo) {
  if (dosificando()) return;
  if (tipo == "nutrientes") {
    pedirDosis(RELE_A, dosisCE);
    pedirDosis(RELE_B, dosisCE);
  } else if (tipo == "phMas") {
    pedirDosis(RELE_PH_MAS, dosisPH);
  } else if (tipo == "phMenos") {
    pedirDosis(RELE_PH_MENOS, dosisPH);
  } else {
    return;
  }
  registrarEvento("dosis", "Dosis manual: " + tipo);
}

int diaDeLaCuenta = -1;

// Luz del dia: se suma cada lectura y a la medianoche vuelve a cero. 54 lux = 1 umol con luz de sol
void acumularLuz(unsigned long milisegundos) {
  int dia = diaDelAnio();
  if (dia >= 0) {
    if (diaDeLaCuenta == -1) diaDeLaCuenta = dia;
    if (dia != diaDeLaCuenta) {
      revisarLuzDelDia();
      luzDiaria = 0;
      diaDeLaCuenta = dia;
    }
  }
  if (!isnan(luxActual)) {
    luzDiaria += (luxActual / 54.0) * (milisegundos / 1000.0) / 1000000.0;
  }
}

void revisarLuzDelDia() {
  if (luzDiaria < dliMin) {
    registrarEvento("aviso", "Luz del dia baja: " + String(luzDiaria, 1) + " mol/m2");
  } else if (luzDiaria > dliMax) {
    registrarEvento("aviso", "Luz del dia alta: " + String(luzDiaria, 1) + " mol/m2");
  }
}

void revisarAlarmas() {
  bool bajo = !isnan(nivel) && nivel < NIVEL_MINIMO;
  if (bajo && !depositoBajo) registrarEvento("grave", "Deposito casi vacio: bomba apagada");
  if (!bajo && depositoBajo) registrarEvento("sistema", "Deposito con agua: vuelve el riego");
  depositoBajo = bajo;

  if (!isnan(aireTemp)) {
    if (!alarmaHelada && aireTemp <= heladaMin) {
      alarmaHelada = true;
      registrarEvento("grave", "Riesgo de helada: " + String(aireTemp, 1) + " C");
    } else if (alarmaHelada && aireTemp > heladaMin + HISTERESIS_HELADA) {
      alarmaHelada = false;
      registrarEvento("sistema", "Paso el riesgo de helada");
    }
  }
}

String avisosActivos() {
  String lista = "";
  if (depositoBajo) lista += "deposito_bajo,";
  if (alarmaHelada) lista += "helada,";
  if (!isnan(aguaTemp) && (aguaTemp < aguaMin || aguaTemp > aguaMax)) lista += "temp_agua,";
  if (!isnan(aireTemp) && aireTemp > aireMax) lista += "temp_aire_alta,";
  if (!isnan(ceSol) && ceSol > ceMax) lista += "ce_alta,";
  if (!isnan(phSol) && (phSol < phMin - 0.5 || phSol > phMax + 0.5)) lista += "ph_muy_desajustado,";
  if (torresConHumedadBaja() > 0) lista += "torre_humedad_baja,";
  if (isnan(aguaTemp) || isnan(aireTemp) || isnan(phSol) || isnan(ceSol) || isnan(nivel) || isnan(luxActual) || algunaTorreMuda())
    lista += "sensor_sin_respuesta,";
  if (lista.length() > 0) lista.remove(lista.length() - 1);
  return lista;
}

// Si no hay internet guarda hasta 12 eventos y los manda cuando vuelve
String eventoTipo[MAX_EVENTOS];
String eventoTexto[MAX_EVENTOS];
unsigned long eventoHora[MAX_EVENTOS];
int eventosGuardados = 0;

void registrarEvento(String tipo, String texto) {
  Serial.println("[" + tipo + "] " + texto);
  if (eventosGuardados == MAX_EVENTOS) {
    for (int i = 1; i < MAX_EVENTOS; i++) {
      eventoTipo[i - 1] = eventoTipo[i];
      eventoTexto[i - 1] = eventoTexto[i];
      eventoHora[i - 1] = eventoHora[i];
    }
    eventosGuardados--;
  }
  eventoTipo[eventosGuardados] = tipo;
  eventoTexto[eventosGuardados] = texto;
  eventoHora[eventosGuardados] = horaActual();
  eventosGuardados++;
}
