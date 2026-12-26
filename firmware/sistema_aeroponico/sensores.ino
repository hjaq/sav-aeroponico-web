void iniciarSensores() {
  Wire.begin(PIN_SDA, PIN_SCL);

  dht.begin();

  sondaAgua.begin();
  // para no quedarse esperando los 750 ms que demora el DS18B20
  sondaAgua.setWaitForConversion(false);
  sondaAgua.requestTemperatures();

  if (ads.begin(0x48)) {
    ads.setGain(GAIN_ONE);
  } else {
    Serial.println("No se encontro el ADS1115");
  }

  if (!sensorLuz.begin(BH1750::CONTINUOUS_HIGH_RES_MODE)) {
    Serial.println("No se encontro el BH1750");
  }

  Serial2.begin(9600, SERIAL_8N1, PIN_NIVEL_RX, PIN_NIVEL_TX);
}

void leerSensores() {
  float t = sondaAgua.getTempCByIndex(0);
  if (t == DEVICE_DISCONNECTED_C || t < -10 || t > 60) aguaTemp = NAN;
  else aguaTemp = t;
  sondaAgua.requestTemperatures();

  aireTemp = dht.readTemperature();
  aireHum = dht.readHumidity();

  float voltiosPh = leerVoltiosPromedio(CANAL_PH);
  float voltiosCe = leerVoltiosPromedio(CANAL_CE);
  phSol = convertirPh(voltiosPh);
  ceSol = convertirCe(voltiosCe, aguaTemp);

  float distancia = leerDistanciaCm();
  nivel = convertirNivel(distancia);

  float lux = sensorLuz.readLightLevel();
  if (lux < 0) luxActual = NAN;
  else luxActual = lux;

  mostrarEnMonitor();
}

// Saco 10 muestras, boto la mayor y la menor y promedio las demas, porque la lectura varia
float leerVoltiosPromedio(int canal) {
  float muestras[10];
  for (int i = 0; i < 10; i++) {
    int16_t crudo = ads.readADC_SingleEnded(canal);
    muestras[i] = ads.computeVolts(crudo);
  }
  float suma = 0, mayor = muestras[0], menor = muestras[0];
  for (int i = 0; i < 10; i++) {
    suma += muestras[i];
    if (muestras[i] > mayor) mayor = muestras[i];
    if (muestras[i] < menor) menor = muestras[i];
  }
  return (suma - mayor - menor) / 8.0;
}

float convertirPh(float voltios) {
  if (voltios < 0.05 || voltios > 3.3) return NAN;
  float ph = 7.0 + (PH_VOLTIOS_EN_7 - voltios) / PH_VOLTIOS_POR_PH;
  if (ph < 0 || ph > 14) return NAN;
  return ph;
}

// Formula del sensor TDS, corregida por temperatura. 500 ppm = 1 mS/cm
float convertirCe(float voltios, float temperatura) {
  if (voltios < 0 || voltios > 2.4) return NAN;
  if (isnan(temperatura)) temperatura = 25.0;
  float v25 = voltios / (1.0 + 0.02 * (temperatura - 25.0));
  float tds = 0.5 * (133.42 * v25 * v25 * v25 - 255.86 * v25 * v25 + 857.39 * v25);
  return EC_FACTOR * tds / 500.0;
}

// El sensor de nivel manda 4 bytes: 0xFF, alto, bajo y la suma para verificar
float leerDistanciaCm() {
  float distancia = NAN;
  while (Serial2.available() >= 4) {
    if (Serial2.read() != 0xFF) continue;
    if (Serial2.available() < 3) break;
    int alto = Serial2.read();
    int bajo = Serial2.read();
    int suma = Serial2.read();
    if (((0xFF + alto + bajo) & 0xFF) == suma) {
      int milimetros = alto * 256 + bajo;
      distancia = milimetros / 10.0;
    }
  }
  return distancia;
}

float convertirNivel(float distancia) {
  static float ultimoNivel = NAN;
  static unsigned long ultimaVez = 0;
  if (!isnan(distancia)) {
    float n = (DEPOSITO_VACIO_CM - distancia) / (DEPOSITO_VACIO_CM - DEPOSITO_LLENO_CM) * 100.0;
    ultimoNivel = constrain(n, 0, 100);
    ultimaVez = millis();
  }
  if (millis() - ultimaVez > 10000UL) return NAN;
  return ultimoNivel;
}

void mostrarEnMonitor() {
  Serial.printf("Agua %.1f C | Aire %.1f C %.0f%% | pH %.2f | CE %.2f | Nivel %.0f%% | Luz %.0f lx | DLI %.2f\n",
                aguaTemp, aireTemp, aireHum, phSol, ceSol, nivel, luxActual, luzDiaria);
}
