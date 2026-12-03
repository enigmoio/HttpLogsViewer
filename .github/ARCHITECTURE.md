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

Expone tres comandos:

1. `open_and_index_file`: recorre un archivo con `BufReader`, guarda offsets de byte y actualiza `AppState`.
2. `get_log_lines`: usa `Seek` para leer un rango desde disco y parsearlo.
3. `parse_log_content_batch`: parsea un lote de líneas proporcionadas por el frontend.

Actualmente el selector visible usa `FileReader` en el frontend y `parse_log_content_batch` para cada rango. El flujo de offsets existe, pero todavía no se conecta al selector principal.

## Frontend MVVM

### `log-model.js`

Mantiene mediante `reactive`:

- Metadatos, líneas cargadas y total.
- Filtros activos.
- Fila seleccionada.
- Visibilidad de columnas.
- Estado de carga y mensajes.

### `log-service.js`

Centraliza la comunicación con `window.__TAURI__.core.invoke`. También separa el texto cargado en líneas no vacías; no contiene una segunda implementación del regex de logs.

### Componentes

- `menu-bar`: apertura y cierre de archivo, copiar fila/IP, visibilidad de columnas y diálogo Acerca de.
- `tool-bar`: formulario de filtros y restablecimiento.
- `log-table`: filtrado de índices, selección, virtualización y solicitud del rango visible a Rust.

Los templates viven en archivos HTML y se cargan desde `app.js` durante el arranque.

## Flujo Actual de Carga

1. El usuario selecciona un archivo sin restricción de extensión.
2. `FileReader` carga el texto completo en el frontend.
3. `logService.parseTextContentLocally` elimina líneas vacías.
4. `log-model.rawLines` conserva todas las líneas.
5. La tabla calcula los índices que superan los filtros.
6. Solo las líneas del rango virtual visible se envían a `parse_log_content_batch`.
7. Rust parsea el lote y `visibleRows` recibe las filas renderizables.

La virtualización limita el DOM, pero no evita que el frontend conserve el archivo completo. El flujo de offsets reduciría además esa carga de memoria cuando se conecte al selector.

## Virtualización

- Altura fija: `24px`.
- Buffer: 10 filas antes y después del viewport.
- Altura fantasma: `filasFiltradas * 24px`.
- Desplazamiento del bloque visible mediante `translateY`.
- Actualización del scroll coordinada con `requestAnimationFrame`.
