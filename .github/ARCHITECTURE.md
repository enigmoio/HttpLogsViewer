# Arquitectura Técnica - HTTP Logs Viewer

## Visión General

Aplicación de escritorio construida con Tauri v2. El frontend usa Vue 3 mediante ES Modules y Tailwind CSS autónomo; el backend de Rust parsea registros, gestiona estado compartido, ofrece lectura indexada y realiza consultas GeoIP.

No se usan Node.js, NPM ni empaquetadores. Los archivos de `src-frontend/` se sirven directamente como `frontendDist` de Tauri.

## Estructura de Directorios

```text
LogViewer/
├── .github/
│   ├── plans/
│   ├── ARCHITECTURE.md
│   ├── CHANGELOG.md
│   ├── copilot-instructions.md
│   └── FUNCTIONALITY.md
├── data/
│   ├── geoip/
│   ├── samples/
│   │   ├── access_log
│   │   └── error_log
│   └── logs/
├── src-tauri/
│   ├── Cargo.toml
│   ├── tauri.conf.json
│   └── src/
│       ├── commands.rs
│       ├── geoip.rs
│       ├── lib.rs
│       ├── main.rs
│       ├── models.rs
│       ├── parser.rs
│       └── state.rs
└── src-frontend/
    ├── app.js
    ├── index.html
    ├── style.css
    ├── core/
    │   ├── log-model.js
    │   └── log-service.js
    ├── components/
    │   ├── log-table.js
    │   ├── log-table.html
    │   ├── menu-bar.js
    │   ├── menu-bar.html
    │   ├── tool-bar.js
    │   └── tool-bar.html
    └── libs/
        ├── tailwindcss.js
        └── vue.esm-browser.js
```

`data/samples/` conserva ejemplos sintéticos versionados. `data/logs/` se reserva
para logs locales no versionados y potencialmente sensibles.

## Backend Rust

### `lib.rs`

Declara los módulos, inicializa el lector GeoIP opcional, registra `AppState` y publica los comandos Tauri mediante `generate_handler![]`.

### `models.rs`

Define los datos serializables intercambiados con el frontend:

- `LogRow`: fila parseada con IP, fecha, request, estado, tamaño, país, referer y User-Agent.
- `IndexResult`: resultado de indexación de un archivo.
- `LogsChunkResult`: lote de filas y total indexado.

### `state.rs`

`AppState` contiene el estado global gestionado por Tauri:

- `AppLogState` protegido por `Mutex`, con la ruta activa y los offsets de línea.
- Un lector MaxMind compartido mediante `Arc`, presente solo si `GEOIP_DB_PATH` señala a una base válida.

Este estado es de infraestructura Tauri: mantiene datos entre invocaciones IPC y no participa en la reactividad de Vue o en el renderizado visual.

### `geoip.rs`

- Ejecuta `dotenvy::dotenv()` al iniciar.
- Lee exclusivamente `GEOIP_DB_PATH`.
- Abre el fichero `.mmdb` una vez y reutiliza el lector.
- Resuelve códigos ISO de país para direcciones IPv4/IPv6.
- Devuelve `-` si no existe lector, la IP no es válida o no hay resultado.

No se realiza detección automática de nombres o carpetas alternativas.

### `parser.rs`

Contiene `LOG_REGEX_PATTERN` y `parse_log_line`. Admite CLF y Combined Log Format, conserva la línea original como request si falla el parseo y usa valores neutros para campos no disponibles.

### `commands.rs`

Expone tres comandos de carga y parseo:

1. `open_and_index_file`: dispone de indexación nativa por offsets para usos futuros o llamadas externas.
2. `get_log_lines`: usa `Seek` para leer un rango del archivo indexado nativamente.
3. `parse_log_content_batch`: parsea el lote visible proporcionado por el frontend.

`diagnostics.rs` usa `app_log_dir()` de Tauri, registra fallos en `app.log` y expone
su ruta multiplataforma al frontend. Los ficheros abiertos por el usuario no se copian
a ese directorio.

## Frontend MVVM

### `log-model.js`

Mantiene mediante `reactive`:

- Metadatos, líneas cargadas y total.
- Filtros activos.
- Fila seleccionada.
- Visibilidad de columnas.
- Estado de carga y mensajes.

### `log-service.js`

Centraliza la comunicación con `window.__TAURI__.core.invoke`, la carga fragmentada común a cualquier tamaño y el reporte de errores. No contiene una segunda implementación del parser de logs.

### Componentes

- `menu-bar`: apertura y cierre de archivo, copiar fila/IP, visibilidad de columnas y diálogo Acerca de.
- `tool-bar`: formulario de filtros y restablecimiento.
- `log-table`: filtrado de índices, selección, virtualización y solicitud del rango visible a Rust.

Los templates viven en archivos HTML y se cargan desde `app.js` durante el arranque.

## Flujo Actual de Carga

1. El usuario selecciona un archivo mediante el selector web.
2. Todos los archivos se recorren por bloques y conservan offsets y longitudes compactos.
3. La tabla solicita únicamente el rango virtual visible y Rust lo parsea.
4. Una caché limitada precarga líneas cercanas para suavizar el scroll.
5. Al aplicar filtros, el frontend recorre el archivo por bloques y conserva solo índices coincidentes.

La estrategia única evita duplicar lógica y no copia el contenido completo a un `rawLines` del modelo.

## Virtualización

- Altura fija: `24px`.
- Buffer: 10 filas antes y después del viewport.
- El espaciador conserva la altura real hasta un límite seguro del DOM.
- Para archivos mayores, el scrollbar nativo traduce proporcionalmente su posición a un índice lógico.
- Desplazamiento del bloque visible mediante `translateY`.
- Rueda, arrastre y teclado usan el scroll nativo; `Inicio`/`Final` permiten saltos exactos.
- `ResizeObserver` adapta la ventana al tamaño actual del viewport.
- Las respuestas antiguas de lectura se descartan cuando llega una ventana más reciente.
