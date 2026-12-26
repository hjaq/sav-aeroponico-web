// Firmware del SAV. Va en un ESP32-DevKitC V4, en el Arduino IDE la placa es "ESP32 Dev Module"
#include <WiFi.h>
#include <Wire.h>
#include <Preferences.h>
#include <time.h>
#include <DHT.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include <Adafruit_ADS1X15.h>
#include <BH1750.h>
#include <ModbusMaster.h>
#include <Firebase_ESP_Client.h>
#include "addons/TokenHelper.h"

#include "configuracion.h"
#include "secretos.h"

DHT dht(PIN_DHT22, DHT22);
OneWire unHilo(PIN_DS18B20);
DallasTemperature sondaAgua(&unHilo);
Adafruit_ADS1115 ads;
BH1750 sensorLuz(0x23);

FirebaseData fbdo;
FirebaseAuth fbAuth;
FirebaseConfig fbConfig;

Preferences memoria;

// Ultimas lecturas. NAN quiere decir que el sensor no dio dato
float aguaTemp = NAN;
float aireTemp = NAN;
float aireHum  = NAN;
float phSol    = NAN;
float ceSol    = NAN;
float nivel    = NAN;
float luxActual = NAN;
float luzDiaria = 0;

struct Torre {
  int direccion;
  String nombre;
  bool activa;
  float humedad;
  float temperatura;
  unsigned long ultimaRespuesta;
  unsigned long bajaDesde;
  bool alarmaBaja;
  bool alarmaMuda;
};
Torre torres[TORRES_MAX];
int cantidadTorres = 0;

// Arranca con los valores de la lechuga, despues se cambian desde la web
String nombreCultivo = "Lechuga";
float phMin = 5.6, phMax = 6.2;
float ceMin = 0.8, ceMax = 1.2;
float aguaMin = 16, aguaMax = 24;
float aireMin = 10, aireMax = 27;
float dliMin = 13, dliMax = 17;
float heladaMin = 2;
int   riegoSeg = 15;
int   pausaDia = 180;
int   pausaNoche = 300;
// estos dos van en minutos: 6:00 y 18:00
int   inicioDia = 6 * 60;
int   finDia = 18 * 60;
float dosisCE = 2.0;
float dosisPH = 1.5;
int   mezclaMin = 10;

bool modoAutomatico = true;
bool bombaEncendida = false;
bool alarmaHelada = false;
String ultimaOrdenDosis = "";

unsigned long ultimaLectura = 0;
unsigned long ultimoEstado = 0;
unsigned long ultimoControl = 0;
unsigned long ultimosParametros = 0;
unsigned long ultimoHistorial = 0;
unsigned long ultimasTorres = 0;

void setup() {
  Serial.begin(115200);
  Serial.println();
  Serial.println("Sistema Aeroponico Vertical - arrancando");

  // Primero apago todos los reles, si no las bombas se prenden solas al arrancar
  int reles[] = {RELE_BOMBA, RELE_A, RELE_B, RELE_PH_MAS, RELE_PH_MENOS};
  for (int i = 0; i < 5; i++) {
    digitalWrite(reles[i], RELE_APAGADO);
    pinMode(reles[i], OUTPUT);
  }

  cargarParametrosGuardados();

  iniciarSensores();
  iniciarTorres();

  iniciarNube();

  registrarEvento("sistema", "El sistema se encendio");
  Serial.println("Listo. Inicia el riego.");
}

void loop() {
  unsigned long ahora = millis();

  if (ahora - ultimaLectura >= CADA_LECTURA) {
    unsigned long pasado = ahora - ultimaLectura;
    ultimaLectura = ahora;
    leerSensores();
    acumularLuz(pasado);
    revisarAlarmas();
    revisarTorres();
    if (modoAutomatico) decidirDosis();
  }

  leerTorres();
  atenderMonitorSerie();

  // El riego y las dosis van en cada vuelta, no pueden esperar a internet
  controlarRiego();
  atenderDosis();

  mantenerWiFi();
  if (hayNube()) {
    if (ahora - ultimoControl >= CADA_CONTROL) {
      ultimoControl = ahora;
      leerControl();
    }
    if (ahora - ultimosParametros >= CADA_PARAMETROS) {
      ultimosParametros = ahora;
      leerParametros();
    }
    if (ahora - ultimasTorres >= CADA_LISTA_TORRES) {
      ultimasTorres = ahora;
      leerListaDeTorres();
    }
    if (ahora - ultimoEstado >= CADA_ESTADO) {
      ultimoEstado = ahora;
      subirEstado();
      enviarEventosPendientes();
    }
    if (ahora - ultimoHistorial >= CADA_HISTORIAL) {
      ultimoHistorial = ahora;
      guardarHistorial();
    }
  }
}
