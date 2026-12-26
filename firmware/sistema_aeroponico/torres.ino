ModbusMaster sensorTorre;
int torreEnTurno = 0;
unsigned long ultimaConsultaTorre = 0;
bool alarmaVariasTorres = false;

// Son 12 torres fijas, la bomba y las mangueras estan hechas para esa cantidad
void torresDeFabrica() {
  cantidadTorres = 0;
  for (int d = 1; d <= TORRES_MAX; d++) agregarTorre(d, "Torre " + String(d), true);
}

void agregarTorre(int direccion, String nombre, bool activa) {
  if (cantidadTorres >= TORRES_MAX) return;
  Torre &t = torres[cantidadTorres];
  t.direccion = direccion;
  t.nombre = nombre;
  t.activa = activa;
  t.humedad = NAN;
  t.temperatura = NAN;
  t.ultimaRespuesta = 0;
  t.bajaDesde = 0;
  t.alarmaBaja = false;
  t.alarmaMuda = false;
  cantidadTorres++;
}

int buscarTorre(int direccion) {
  for (int i = 0; i < cantidadTorres; i++) {
    if (torres[i].direccion == direccion) return i;
  }
  return -1;
}

void iniciarTorres() {
  Serial1.begin(9600, SERIAL_8N1, PIN_RS485_RX, PIN_RS485_TX);
  cargarTorresGuardadas();
  Serial.println("Torres configuradas: " + String(cantidadTorres));
}

// Lee una torre por segundo para no trabar lo demas, o sea cada torre se lee cada 12 s
void leerTorres() {
  if (cantidadTorres == 0) return;
  if (millis() - ultimaConsultaTorre < CADA_TORRE) return;
  ultimaConsultaTorre = millis();

  int vueltas = 0;
  do {
    torreEnTurno = (torreEnTurno + 1) % cantidadTorres;
    vueltas++;
  } while (!torres[torreEnTurno].activa && vueltas <= cantidadTorres);
  Torre &t = torres[torreEnTurno];
  if (!t.activa) return;

  sensorTorre.begin(t.direccion, Serial1);
  // registro 1 temperatura, registro 2 humedad, los dos vienen multiplicados por 10
  uint8_t resultado = sensorTorre.readInputRegisters(0x0001, 2);
  if (resultado == sensorTorre.ku8MBSuccess) {
    t.temperatura = (int16_t)sensorTorre.getResponseBuffer(0) / 10.0;
    t.humedad = sensorTorre.getResponseBuffer(1) / 10.0;
    t.ultimaRespuesta = millis();
  }

  if (millis() - t.ultimaRespuesta > 3UL * CADA_TORRE * cantidadTorres) {
    t.humedad = NAN;
    t.temperatura = NAN;
  }
}

void revisarTorres() {
  bool nieblaDetenida = depositoBajo || (!modoAutomatico && !bombaManual);
  int activas = 0, bajas = 0;

  for (int i = 0; i < cantidadTorres; i++) {
    Torre &t = torres[i];
    if (!t.activa) continue;
    activas++;

    bool muda = isnan(t.humedad);
    if (muda && !t.alarmaMuda) registrarEvento("aviso", t.nombre + ": el sensor de humedad no responde");
    if (!muda && t.alarmaMuda) registrarEvento("sistema", t.nombre + ": el sensor de humedad volvio a responder");
    t.alarmaMuda = muda;

    bool baja = !muda && !nieblaDetenida && t.humedad < HUMEDAD_RAIZ_MIN;
    if (!baja) t.bajaDesde = 0;
    else if (t.bajaDesde == 0) t.bajaDesde = millis();
    bool confirmada = baja && millis() - t.bajaDesde >= TIEMPO_TORRE_BAJA;
    if (confirmada) bajas++;

    if (confirmada && !t.alarmaBaja)
      registrarEvento("grave", t.nombre + ": humedad de raices baja (" + String(t.humedad, 0) + " %). Revisar nebulizadores");
    if (!baja && t.alarmaBaja)
      registrarEvento("sistema", t.nombre + ": la humedad de raices volvio a la normalidad");
    t.alarmaBaja = confirmada;
  }

  // Si baja la mitad o mas, ya no es una boquilla tapada sino la bomba o el filtro
  bool varias = activas >= 3 && bajas * 2 >= activas;
  if (varias && !alarmaVariasTorres)
    registrarEvento("grave", "Varias torres con humedad baja: revisar bomba, filtro y manguera principal");
  alarmaVariasTorres = varias;
}

int torresConHumedadBaja() {
  int n = 0;
  for (int i = 0; i < cantidadTorres; i++) if (torres[i].activa && torres[i].alarmaBaja) n++;
  return n;
}

bool algunaTorreMuda() {
  for (int i = 0; i < cantidadTorres; i++) if (torres[i].activa && torres[i].alarmaMuda) return true;
  return false;
}

void guardarTorresSiCambio() {
  uint32_t activas = 0;
  for (int i = 0; i < cantidadTorres; i++) {
    if (torres[i].activa) activas |= 1UL << torres[i].direccion;
  }
  memoria.begin("torres", false);
  if (!memoria.isKey("activas") || memoria.getUInt("activas", 0) != activas) {
    memoria.putUInt("activas", activas);
  }
  memoria.end();
}

void cargarTorresGuardadas() {
  memoria.begin("torres", true);
  bool hayDato = memoria.isKey("activas");
  uint32_t activas = memoria.getUInt("activas", 0);
  memoria.end();
  torresDeFabrica();
  if (!hayDato) return;
  for (int i = 0; i < cantidadTorres; i++) {
    torres[i].activa = activas & (1UL << torres[i].direccion);
  }
}

// Todos los sensores vienen de fabrica con la direccion 1. Se conecta uno solo
// y en el Monitor serie se escribe: direccion 5
void atenderMonitorSerie() {
  if (!Serial.available()) return;
  String linea = Serial.readStringUntil('\n');
  linea.trim();
  if (!linea.startsWith("direccion ")) return;
  int nueva = linea.substring(10).toInt();
  if (nueva < 1 || nueva > TORRES_MAX) {
    Serial.println("La direccion debe ir de 1 a " + String(TORRES_MAX));
    return;
  }
  sensorTorre.begin(1, Serial1);
  if (sensorTorre.writeSingleRegister(0x0101, nueva) == sensorTorre.ku8MBSuccess) {
    Serial.println("Listo: el sensor ahora tiene la direccion " + String(nueva) + ". Reinicia su alimentacion.");
  } else {
    Serial.println("No respondio ningun sensor con la direccion 1");
  }
}
