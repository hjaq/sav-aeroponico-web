#pragma once

// Pines de los sensores
#define PIN_DHT22        4
#define PIN_DS18B20      5
#define PIN_NIVEL_RX     16   // va al TX del A02YYUW
#define PIN_NIVEL_TX     17
#define PIN_SDA          21   // ADS1115 y BH1750
#define PIN_SCL          22
#define PIN_RS485_RX     18
#define PIN_RS485_TX     19

// Reles
#define RELE_BOMBA       26   // mueve el contactor, no la bomba directo
#define RELE_A           23
#define RELE_B           25
#define RELE_PH_MAS      33
#define RELE_PH_MENOS    32

// el modulo de reles trabaja al reves: prende con LOW
#define RELE_ENCENDIDO   LOW
#define RELE_APAGADO     HIGH

// Canales del ADS1115
#define CANAL_PH         0
#define CANAL_CE         1

// Calibracion. Cambia con cada sonda, hay que volver a medir si se reemplaza
const float PH_VOLTIOS_EN_7   = 1.68;
const float PH_VOLTIOS_POR_PH = 0.12;
const float EC_FACTOR         = 1.04;
const float DEPOSITO_VACIO_CM = 62.0;
const float DEPOSITO_LLENO_CM = 18.0;

// Cada cuanto se hace cada cosa, en milisegundos
const unsigned long CADA_LECTURA    = 2000UL;
const unsigned long CADA_ESTADO     = 10000UL;
const unsigned long CADA_CONTROL    = 5000UL;
const unsigned long CADA_PARAMETROS = 60000UL;
const unsigned long CADA_HISTORIAL  = 300000UL;
const unsigned long CADA_TORRE      = 1000UL;
const unsigned long CADA_LISTA_TORRES = 30000UL;
const unsigned long TIEMPO_TORRE_BAJA = 180000UL;

const float NIVEL_MINIMO     = 10.0;
const float HISTERESIS_HELADA = 1.0;
const int   MAX_EVENTOS      = 12;

#define TORRES_MAX 12
const float HUMEDAD_RAIZ_MIN = 85.0;   // falta ajustarlo en campo

// Hora de Peru
const long  ZONA_HORARIA_SEG = -5 * 3600;
const char* SERVIDOR_NTP     = "pool.ntp.org";

#define RAIZ "/aeroponia"
