# SAV - Sistema Aeropónico Vertical

Este es el sistema que hice para un cultivo vertical de lechuga. Aquí están la aplicación web, el programa del ESP32 y la base de datos. Son 12 torres de PVC, cada una con 2 nebulizadores y 40 plantas, y la idea es que el técnico pueda ver desde su celular cómo está el cultivo sin tener que revisar torre por torre.

![Pantalla de monitoreo](captura.png)

## Qué se puede ver

- Temperatura y humedad del aire, y la luz que reciben las plantas en el día
- Nivel del depósito, pH, conductividad y temperatura de la solución
- La humedad de cada torre, para saber si le está llegando la niebla
- Historial, avisos y los parámetros de cada cultivo (lechuga, albahaca, espinaca, perejil y fresa)

## Para probarla

Descargas los archivos y abres `index.html`, no hay que instalar nada.

Usuario: `admin`  
Contraseña: `admin`

Ojo, la aplicación de este repositorio no está conectada a nada, por eso todo sale con `--` y dice "Sin conexión". No le puse datos de ejemplo para que no se confundan con lecturas de verdad.

Los parámetros sí se pueden editar, pero se guardan solo en tu navegador.

## El programa del ESP32

Está en `firmware/sistema_aeroponico`. Lee los sensores, maneja el riego y las dosis, y sigue trabajando aunque se caiga el internet.

Se abre con el Arduino IDE, con la placa "ESP32 Dev Module" (núcleo 2.0.x) y estas librerías:

- DHT sensor library
- OneWire y DallasTemperature
- Adafruit ADS1X15
- BH1750
- ModbusMaster
- Firebase Arduino Client Library for ESP8266 and ESP32 (Mobizt)

Antes de compilar hay que copiar `secretos_ejemplo.h` como `secretos.h` y poner ahí el WiFi y los datos de Firebase. Los pines y la calibración están en `configuracion.h`.

## La base de datos

Usé Realtime Database de Firebase. En la carpeta `firebase` hay dos archivos:

- `reglas.json`: quién puede leer y escribir cada parte
- `datos_iniciales.json`: los parámetros de cada cultivo y las 12 torres

Todo va dentro de `aeroponia`:

| Rama | Quién escribe | Qué guarda |
|---|---|---|
| `estado` | ESP32 | La última lectura, cada 10 segundos |
| `historial` | ESP32 | Un punto cada 5 minutos |
| `eventos` | ESP32 | Avisos, dosis y cambios de modo |
| `control` | Administrador | Modo automático o manual y las órdenes |
| `parametros` | Administrador | Los parámetros que está usando el ESP32 |
| `perfiles` | Administrador | Los parámetros de todos los cultivos |
| `torres` | Administrador | Nombre de cada torre y si está activa |
| `usuarios` | Solo desde la consola | El rol de cada cuenta |

`estado`, `historial` y `eventos` no vienen en el archivo porque los crea el ESP32 cuando empieza a trabajar.

Para armarla en un proyecto nuevo:

1. Crear la base de datos en Firebase y activar el acceso con correo y contraseña.
2. Pegar `reglas.json` en la pestaña Reglas.
3. Importar `datos_iniciales.json` desde la raíz. Ojo, importar borra lo que haya antes.
4. Crear las cuentas y agregar cada una en `aeroponia/usuarios` con su UID y su `rol`: `administrador`, `tecnico` o `dispositivo` (la del ESP32).
