# Funcionalidad de HTTP Logs Viewer

## Propósito General

Visor de escritorio para abrir, inspeccionar, filtrar y copiar registros HTTP de servidores web compatibles con Common Log Format o Combined Log Format.

## Formatos Admitidos

### Common Log Format

```text
%h %l %u %t "%r" %>s %b
127.0.0.1 - frank [10/Oct/2000:13:55:36 -0700] "GET /apache_pb.gif HTTP/1.0" 200 2326
```

### Combined Log Format

```text
%h %l %u %t "%r" %>s %b "%{Referer}i" "%{User-agent}i"
192.168.1.10 - - [19/Oct/2026:06:25:11 +0000] "GET /style.css HTTP/1.1" 200 1205 "http://127.0.0.1/" "Mozilla/5.0 (...)"
```

- Admite IPv4 e IPv6. La geolocalización solo produce país cuando la dirección se puede interpretar como `IpAddr`.
- Un tamaño no numérico, como `-`, se convierte en `0` y se muestra como `-` en la tabla.
- Los campos opcionales no disponibles quedan con `-`.
- Una línea que no coincide con la expresión regular se conserva como fila, con `request` igual a la línea original y los demás campos en valor neutro.
- El selector no restringe extensiones, por lo que también admite archivos sin extensión.
- Todos los archivos se indexan y leen por fragmentos mediante la misma estrategia; la caché limitada y el prefetch priorizan la fluidez.

## Barra de Menús

### Archivo

- `Abrir archivo de log...`: abre el selector y carga el contenido como texto.
- `Cerrar archivo`: limpia líneas, filtros no aplicados, selección y metadatos de archivo.

No existe actualmente una opción de carga de ejemplo desde el menú.

### Editar

- `Copiar registro`: copia la línea original de la fila seleccionada.
- `Copiar IP`: copia el primer campo de esa línea.

Ambas acciones trabajan con las líneas cargadas mediante el selector actual. Al cargar mediante una ruta indexada futura, deberá preservarse o calcularse la línea original de forma equivalente.

### Ver

`Ver > Columnas` permite alternar individualmente:

- Número de línea.
- IP Address.
- Date / Time.
- Status.
- Size.
- Geo.
- Request.
- Referer.
- User Agent.

La marca de selección aparece a la izquierda de cada opción. Por defecto se muestran todas las columnas salvo el número de línea.

### Ayuda

`Acerca de...` muestra la versión y las tecnologías principales mediante un cuadro informativo del navegador.
`Ruta del log de diagnóstico...` muestra la ruta multiplataforma donde se registran
errores de apertura, filtros y lectura. Tauri la resuelve mediante `app_log_dir()`;
en Windows corresponde a `AppData\Local\com.logviewer.app\logs\app.log`.

## Filtros

Los criterios se editan en la barra y se aplican al pulsar `Aplicar Filtro` o `Enter`.

- **Status:** todos, rangos `2xx` a `5xx` o códigos `200`, `403`, `404` y `500`.
- **IP:** búsqueda textual sin distinguir mayúsculas/minúsculas.
- **Request:** búsqueda textual solo dentro del request HTTP.
- **User Agent:** búsqueda textual solo dentro del User-Agent.
- **Referer:** búsqueda textual solo dentro del Referer.

Los rangos `2xx`–`5xx` comparan el prefijo del código y los códigos como `500` son
exactos. `Limpiar` restablece todos los controles.

## Tabla

- Altura de fila fija de `24px`.
- Renderizado virtual del rango visible con 10 filas de buffer por cada lado.
- Cabecera fija.
- Selección visual de fila.
- Distintivo visual para códigos 2xx, 3xx, 4xx y 5xx.
- Columnas controlables desde el menú `Ver`.
- Barra inferior con mensaje y conteo filtrado respecto al total.

## Geolocalización

La columna `Geo` muestra el código ISO de país obtenido con MaxMind cuando:

1. Existe una base válida indicada por `GEOIP_DB_PATH`.
2. La IP tiene un formato reconocido.
3. La base contiene un país para esa dirección.

En cualquier otro caso se muestra `-`. No existe todavía una advertencia visual por configuración ausente o fichero inválido.

## Limitaciones Actuales

- La indexación conserva offsets compactos por línea, por lo que consume memoria proporcional al número de registros, pero no al tamaño completo de su contenido.
- Con millones de registros, la altura virtual actual puede alcanzar el límite del DOM de Chromium y no permitir llegar al último registro; está planificada como corrección P0 para 1.0.0.
- No hay persistencia de filtros, columnas ni último archivo.
- No hay reportes ni agregaciones de estadísticas.
- No hay implementación de atajos globales; aunque el menú muestra `Ctrl+O`, la asociación real no está implementada.
- Servir solo `src-frontend/` en el navegador permite abrir archivos, pero el parseo requiere el runtime IPC de Tauri.

## Datos de Prueba

`data/samples/access_log` es un archivo sintético versionado que cubre CLF, Combined,
IPv4, IPv6, códigos de varios rangos, valores `-` y una línea malformada. No se carga
automáticamente ni se muestra como opción de la interfaz. `data/samples/error_log`
aporta 320 eventos Apache de distintos niveles y módulos; ambos ejemplos tienen 320
registros. Los logs locales reales se conservan fuera de Git en `data/logs/`.
