# Registro de Cambios - HTTP Logs Viewer

Todos los cambios notables en este proyecto serán documentados en este archivo.

El formato se basa en [Keep a Changelog](https://keepachangelog.com/es-ES/1.0.0/)
y este proyecto se adhiere a [Semantic Versioning](https://semver.org/lang/es/).

---

## [Sin publicar] - Objetivo 0.1.0
### Añadido
- Refactorización del backend en Rust: separación en `models.rs`, `state.rs`, `geoip.rs`, `parser.rs` y `commands.rs`, dejando `lib.rs` como punto de configuración y arranque.
- Configuración GeoIP mediante `GEOIP_DB_PATH` en `.env` y dependencia `dotenvy`.
- Integración opcional con bases MaxMind GeoLite2/GeoIP2 `.mmdb` para resolver códigos ISO de país.
- Valor `-` en la columna Geo cuando falta el lector, la IP es inválida o la base no contiene un país.
- Submenú `Ver > Columnas` con marcas a la izquierda para controlar todas las columnas de la tabla.
- Workspace Cargo raíz para ejecutar `cargo run`, `cargo check`, `cargo build` y `cargo clean` sin `--manifest-path`.
- `.gitignore` para excluir artefactos de compilación, configuración local y bases `.mmdb`.
- Licencia MIT en `LICENSE` y metadatos de licencia sincronizados en Cargo y `package.json`.
- Adopción del patrón MVVM en el frontend mediante `src-frontend/core/log-model.js` con reactividad nativa de Vue 3 (`reactive`), eliminando el gestor Pub/Sub manual de suscripciones.
- Servicio de datos desacoplado `src-frontend/core/log-service.js` para centralizar la comunicación asíncrona con el motor nativo de Tauri v2.
- Convención de estilo con indentación obligatoria de 4 espacios y comentarios explicativos concisos en `AGENTS.md` y memoria de repositorio.
- Menú "Ver" en la barra de herramientas para alternar la visibilidad de la columna de números de línea (`#`).
- Coloración semántica completa del texto de las filas por rangos de código de estado HTTP.
- Cabecera fija vertical y sincronizada en horizontal dentro del viewport con `sticky top-0`.
- Motor de indexación por offsets de bytes (`BufReader`, `Seek`) en Rust para archivos de log masivos.
- Comandos Tauri `open_and_index_file`, `get_log_lines` y `parse_log_content_batch`.
- Interfaz nativa tipo tabla densa con Vue 3 ESM autónomo y Tailwind CSS sin dependencias de Node.js ni NPM.
- Virtualización con scroll a 60 FPS mediante cálculo dinámico de filas visibles y espaciador fantasma.
- Sistema de filtros en tiempo real para códigos HTTP (2xx, 3xx, 4xx, 5xx, específicos), IP, Request, User-Agent y Referer.
- Modularización de plantillas HTML independientes por componente en `src-frontend/components/` (`menu-bar.html`, `tool-bar.html`, `log-table.html`).
- Fixtures sintéticos, seguros y representativos de 320 registros en `data/samples/access_log` y `data/samples/error_log`.
- Exclusión de `data/logs/` para mantener fuera de Git logs locales potencialmente sensibles.
- Visibilidad condicional de opciones y logs de prueba restringida a Modo Debug (`?debug=1`, `debug=true` o localhost).
- Documentación completa para agentes y desarrolladores en `AGENTS.md`, `.github/ARCHITECTURE.md`, `.github/FUNCTIONALITY.md` y `.github/plans/`.

### Cambiado
- El flujo actual del selector usa `FileReader`, almacena líneas no vacías en el modelo frontend y parsea en Rust únicamente el rango visible.
- `open_and_index_file` y `get_log_lines` permanecen disponibles como flujo de indexación por offsets, pero todavía no están conectados al selector principal.
- Los ejemplos compartidos se mantienen en `data/samples/`; `data/logs/` queda reservado para archivos reales locales.
- Documentación de limpieza local con `cargo clean`, limpieza global con `cargo-cache` y borrado manual de emergencia en Windows.

### Corregido
- GeoIP usa `std::net::IpAddr`, por lo que IPv4 e IPv6 inválidas no provocan desbordamientos ni fallos de slicing.
- El selector no aplica filtro de extensión, permitiendo abrir archivos como `access_log`.

### Eliminado
- Eliminado archivo `src-frontend/core/store.js` y el sistema manual de suscripciones (`subscribe`/`unsubscribe`/`notify`).
- Eliminado archivo y módulo obsoleto `src-frontend/core/ipc.js` y el motor de expresiones regulares duplicado en JS, unificando todo el parseo en el backend de Rust.
- Eliminada la opción sintética "Cargar log de ejemplo" (`loadSample`) y la referencia a `demo_access.log` para operar exclusivamente con archivos reales.
- Eliminado archivo obsoleto `src-frontend/templates.html` y su fallback en `src-frontend/app.js` tras la migración a templates modulares en `components/`.
- Eliminado archivo vacío `package-lock.json` y el directorio desusado `src-tauri/src/bin/`.
