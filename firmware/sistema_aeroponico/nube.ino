bool estabaConectado = false;
unsigned long ultimoIntentoWiFi = 0;

void iniciarNube() {
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_NOMBRE, WIFI_CLAVE);

  configTime(ZONA_HORARIA_SEG, 0, SERVIDOR_NTP);

  fbConfig.api_key = FIREBASE_API_KEY;
  fbConfig.database_url = FIREBASE_URL;
  fbAuth.user.email = ESP32_CORREO;
  fbAuth.user.password = ESP32_CLAVE;
  fbConfig.token_status_callback = tokenStatusCallback;
  fbConfig.timeout.serverResponse = 10 * 1000;

  Firebase.begin(&fbConfig, &fbAuth);
  Firebase.reconnectWiFi(true);
}

// Si se cae el WiFi reintenta cada 30 s, mientras tanto el riego sigue normal
void mantenerWiFi() {
  bool conectado = WiFi.status() == WL_CONNECTED;
  if (conectado && !estabaConectado) {
    Serial.print("WiFi conectado, IP: ");
    Serial.println(WiFi.localIP());
    registrarEvento("sistema", "Conexion a internet recuperada");
  }
  if (!conectado && estabaConectado) {
    registrarEvento("aviso", "Se perdio la conexion a internet");
  }
  estabaConectado = conectado;

  if (!conectado && millis() - ultimoIntentoWiFi > 30000UL) {
    ultimoIntentoWiFi = millis();
    WiFi.reconnect();
  }
}

bool hayNube() {
  return WiFi.status() == WL_CONNECTED && Firebase.ready();
}

unsigned long horaActual() {
  time_t t = time(nullptr);
  if (t < 1600000000) return 0;
  return (unsigned long)t;
}

int minutosDelDia() {
  if (horaActual() == 0) return -1;
  struct tm fecha;
  getLocalTime(&fecha, 10);
  return fecha.tm_hour * 60 + fecha.tm_min;
}

int diaDelAnio() {
  if (horaActual() == 0) return -1;
  struct tm fecha;
  getLocalTime(&fecha, 10);
  return fecha.tm_yday;
}

void agregarMediciones(FirebaseJson &json) {
  if (!isnan(aguaTemp))  json.set("aguaTemp", aguaTemp);
  if (!isnan(aireTemp))  json.set("aireTemp", aireTemp);
  if (!isnan(aireHum))   json.set("aireHum", aireHum);
  if (!isnan(phSol))     json.set("ph", phSol);
  if (!isnan(ceSol))     json.set("ce", ceSol);
  if (!isnan(nivel))     json.set("nivel", nivel);
  if (!isnan(luxActual)) json.set("lux", luxActual);
  json.set("dli", luzDiaria);
}

void agregarTorres(FirebaseJson &json) {
  for (int i = 0; i < cantidadTorres; i++) {
    Torre &t = torres[i];
    if (!t.activa || isnan(t.humedad)) continue;
    String ruta = "torres/t" + String(t.direccion);
    json.set(ruta + "/hum", t.humedad);
    json.set(ruta + "/temp", t.temperatura);
  }
}

void subirEstado() {
  FirebaseJson json;
  agregarMediciones(json);
  agregarTorres(json);
  json.set("reles/bomba", bombaEncendida);
  json.set("reles/a", releDosificando == RELE_A);
  json.set("reles/b", releDosificando == RELE_B);
  json.set("reles/phMas", releDosificando == RELE_PH_MAS);
  json.set("reles/phMenos", releDosificando == RELE_PH_MENOS);
  json.set("avisos", avisosActivos());
  json.set("modo", modoAutomatico ? "automatico" : "manual");
  json.set("parametros", nombreCultivo);
  json.set("ultimaOrdenDosis", ultimaOrdenDosis);
  json.set("hora", (int)horaActual());

  if (!Firebase.RTDB.setJSON(&fbdo, String(RAIZ) + "/estado", &json)) {
    Serial.println("No se pudo subir el estado: " + fbdo.errorReason());
  }
}

void guardarHistorial() {
  unsigned long hora = horaActual();
  // sin hora no sirve guardar el punto
  if (hora == 0) return;
  FirebaseJson json;
  agregarMediciones(json);
  agregarTorres(json);
  String ruta = String(RAIZ) + "/historial/" + String(hora);
  if (!Firebase.RTDB.setJSON(&fbdo, ruta, &json)) {
    Serial.println("No se pudo guardar el historial: " + fbdo.errorReason());
  }
}

void enviarEventosPendientes() {
  while (eventosGuardados > 0) {
    FirebaseJson json;
    json.set("hora", (int)(eventoHora[0] > 0 ? eventoHora[0] : horaActual()));
    json.set("tipo", eventoTipo[0]);
    json.set("mensaje", eventoTexto[0]);
    if (!Firebase.RTDB.pushJSON(&fbdo, String(RAIZ) + "/eventos", &json)) {
      return;
    }
    for (int i = 1; i < eventosGuardados; i++) {
      eventoTipo[i - 1] = eventoTipo[i];
      eventoTexto[i - 1] = eventoTexto[i];
      eventoHora[i - 1] = eventoHora[i];
    }
    eventosGuardados--;
  }
}

float leerNumero(FirebaseJson &json, const char *clave, float valorActual) {
  FirebaseJsonData dato;
  json.get(dato, clave);
  if (dato.success) return dato.to<float>();
  return valorActual;
}

String leerTexto(FirebaseJson &json, const char *clave, String valorActual) {
  FirebaseJsonData dato;
  json.get(dato, clave);
  if (dato.success) return dato.to<String>();
  return valorActual;
}

int textoAMinutos(String hora, int valorActual) {
  int dosPuntos = hora.indexOf(':');
  if (dosPuntos < 1) return valorActual;
  return hora.substring(0, dosPuntos).toInt() * 60 + hora.substring(dosPuntos + 1).toInt();
}

void leerControl() {
  if (!Firebase.RTDB.getJSON(&fbdo, String(RAIZ) + "/control")) return;
  FirebaseJson &json = fbdo.to<FirebaseJson>();

  String modo = leerTexto(json, "modo", modoAutomatico ? "automatico" : "manual");
  bool nuevoAutomatico = (modo != "manual");
  if (nuevoAutomatico != modoAutomatico) {
    modoAutomatico = nuevoAutomatico;
    registrarEvento("modo", modoAutomatico ? "Control automatico" : "Control manual");
    if (modoAutomatico) primerRiego = true;
  }

  FirebaseJsonData dato;
  json.get(dato, "reles/bomba");
  if (dato.success) bombaManual = dato.to<bool>();

  String id = leerTexto(json, "dosis/id", "");
  String tipo = leerTexto(json, "dosis/tipo", "");
  // cada orden trae un id, asi no se repite la misma dosis
  if (id != "" && id != ultimaOrdenDosis) {
    ultimaOrdenDosis = id;
    dosisManual(tipo);
  }
}

void leerParametros() {
  if (!Firebase.RTDB.getJSON(&fbdo, String(RAIZ) + "/parametros")) return;
  FirebaseJson &json = fbdo.to<FirebaseJson>();

  nombreCultivo = leerTexto(json, "name", nombreCultivo);
  phMin = leerNumero(json, "phMin", phMin);
  phMax = leerNumero(json, "phMax", phMax);
  ceMin = leerNumero(json, "ecMin", ceMin);
  ceMax = leerNumero(json, "ecMax", ceMax);
  aguaMin = leerNumero(json, "aguaMin", aguaMin);
  aguaMax = leerNumero(json, "aguaMax", aguaMax);
  aireMin = leerNumero(json, "aireMin", aireMin);
  aireMax = leerNumero(json, "aireMax", aireMax);
  dliMin = leerNumero(json, "dliMin", dliMin);
  dliMax = leerNumero(json, "dliMax", dliMax);
  heladaMin = leerNumero(json, "heladaMin", heladaMin);
  riegoSeg = (int)leerNumero(json, "riegoSeg", riegoSeg);
  pausaDia = (int)leerNumero(json, "pausaDia", pausaDia);
  pausaNoche = (int)leerNumero(json, "pausaNoche", pausaNoche);
  dosisCE = leerNumero(json, "dosisCE", dosisCE);
  dosisPH = leerNumero(json, "dosisPH", dosisPH);
  mezclaMin = (int)leerNumero(json, "mezcla", mezclaMin);
  inicioDia = textoAMinutos(leerTexto(json, "diaIni", ""), inicioDia);
  finDia = textoAMinutos(leerTexto(json, "diaFin", ""), finDia);

  guardarParametrosSiCambio();
}

void leerListaDeTorres() {
  if (!Firebase.RTDB.getJSON(&fbdo, String(RAIZ) + "/torres")) return;
  FirebaseJson &json = fbdo.to<FirebaseJson>();
  FirebaseJsonData dato;

  for (int i = 0; i < cantidadTorres; i++) {
    Torre &t = torres[i];
    String id = "t" + String(t.direccion);
    json.get(dato, id + "/activa");
    if (!dato.success) continue;
    bool activa = dato.to<bool>();
    t.nombre = leerTexto(json, (id + "/nombre").c_str(), t.nombre);
    if (t.activa && !activa) registrarEvento("sistema", t.nombre + " desactivada: ya no se vigila");
    if (!t.activa && activa) registrarEvento("sistema", t.nombre + " activada de nuevo");
    t.activa = activa;
    if (!activa) {
      t.alarmaBaja = false;
      t.alarmaMuda = false;
      t.bajaDesde = 0;
    }
  }
  guardarTorresSiCambio();
}

String firmaParametros() {
  return nombreCultivo + phMin + phMax + ceMin + ceMax + aguaMin + aguaMax + aireMin + aireMax +
         dliMin + dliMax + heladaMin + riegoSeg + pausaDia + pausaNoche + dosisCE + dosisPH +
         mezclaMin + inicioDia + finDia;
}

// Se guardan en la memoria del ESP32 para que despues de un corte de luz siga con los mismos
void guardarParametrosSiCambio() {
  memoria.begin("parametros", false);
  String firma = firmaParametros();
  if (memoria.getString("firma", "") != firma) {
    memoria.putString("nombre", nombreCultivo);
    memoria.putFloat("phMin", phMin);     memoria.putFloat("phMax", phMax);
    memoria.putFloat("ceMin", ceMin);     memoria.putFloat("ceMax", ceMax);
    memoria.putFloat("aguaMin", aguaMin); memoria.putFloat("aguaMax", aguaMax);
    memoria.putFloat("aireMin", aireMin); memoria.putFloat("aireMax", aireMax);
    memoria.putFloat("dliMin", dliMin);   memoria.putFloat("dliMax", dliMax);
    memoria.putFloat("helada", heladaMin);
    memoria.putInt("riego", riegoSeg);
    memoria.putInt("pausaDia", pausaDia); memoria.putInt("pausaNoche", pausaNoche);
    memoria.putFloat("dosisCE", dosisCE); memoria.putFloat("dosisPH", dosisPH);
    memoria.putInt("mezcla", mezclaMin);
    memoria.putInt("inicioDia", inicioDia); memoria.putInt("finDia", finDia);
    memoria.putString("firma", firma);
    registrarEvento("sistema", "Parametros actualizados: " + nombreCultivo);
  }
  memoria.end();
}

void cargarParametrosGuardados() {
  memoria.begin("parametros", true);
  if (memoria.isKey("firma")) {
    nombreCultivo = memoria.getString("nombre", nombreCultivo);
    phMin = memoria.getFloat("phMin", phMin);     phMax = memoria.getFloat("phMax", phMax);
    ceMin = memoria.getFloat("ceMin", ceMin);     ceMax = memoria.getFloat("ceMax", ceMax);
    aguaMin = memoria.getFloat("aguaMin", aguaMin); aguaMax = memoria.getFloat("aguaMax", aguaMax);
    aireMin = memoria.getFloat("aireMin", aireMin); aireMax = memoria.getFloat("aireMax", aireMax);
    dliMin = memoria.getFloat("dliMin", dliMin);   dliMax = memoria.getFloat("dliMax", dliMax);
    heladaMin = memoria.getFloat("helada", heladaMin);
    riegoSeg = memoria.getInt("riego", riegoSeg);
    pausaDia = memoria.getInt("pausaDia", pausaDia); pausaNoche = memoria.getInt("pausaNoche", pausaNoche);
    dosisCE = memoria.getFloat("dosisCE", dosisCE); dosisPH = memoria.getFloat("dosisPH", dosisPH);
    mezclaMin = memoria.getInt("mezcla", mezclaMin);
    inicioDia = memoria.getInt("inicioDia", inicioDia); finDia = memoria.getInt("finDia", finDia);
    Serial.println("Parametros recuperados de la memoria: " + nombreCultivo);
  }
  memoria.end();
}
