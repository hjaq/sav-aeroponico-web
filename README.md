# SAV

Sistema para controlar un cultivo vertical de lechuga con un ESP32. Lo hice porque el riego, el pH y los nutrientes se revisaban a mano, y si algo fallaba no había nada que avisara.

Son 12 torres de PVC con 40 plantas cada una. El ESP32 lee los sensores, prende la bomba y pone las dosis, y en la página se ve cómo está todo desde el celular.

![captura](captura.png)

## Para ver la página

Descarga todo y abre `index.html`. Entras con usuario `admin` y contraseña `admin`.

Va a salir "Sin conexión" y los valores con `--`. Es normal, aquí la página no está conectada al cultivo. Preferí dejarla así antes que ponerle datos que no son.

## Firmware

Está en `firmware/sistema_aeroponico`, se abre con el Arduino IDE. Primero copia `secretos_ejemplo.h` con el nombre `secretos.h` y ponle tu WiFi y los datos de tu Firebase, si no, no compila.

Las librerías que usa son DHT sensor library, OneWire, DallasTemperature, Adafruit ADS1X15, BH1750, ModbusMaster y la de Firebase de Mobizt. La placa es ESP32 Dev Module.

Si cambias algún cable o vuelves a calibrar una sonda, eso está en `configuracion.h`.

## Base de datos

Es Realtime Database de Firebase. En la carpeta `firebase` están las reglas y los datos con los que arranca, que son los parámetros de cada cultivo y las torres. Las lecturas no están porque esas las sube el ESP32.

Las reglas se pegan en la consola y el otro archivo se importa. Cuidado con importarlo en una base que ya tenga datos porque los borra.

A cada cuenta hay que ponerle su rol en `aeroponia/usuarios`, con el UID: `administrador`, `tecnico` o `dispositivo`, que es el del ESP32. El técnico solo puede mirar.
