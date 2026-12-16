# HTTP Logs Viewer

Visor de escritorio para inspeccionar registros HTTP en formato Common Log Format (CLF) o Combined Log Format. La aplicación combina una tabla densa con virtualización en el frontend y un backend nativo Rust/Tauri para el parseo de líneas y la geolocalización de IP.

**Stack:** Tauri v2 + Rust, Vue 3 ESM y Tailwind CSS autónomo, sin herramienta de empaquetado ni dependencias NPM en el frontend.

## Estado Actual

- Primera versión funcional en desarrollo activo, versión objetivo `1.0.0`.
- Todos los archivos se indexan y leen por fragmentos para evitar reservar su contenido completo en memoria.
- Una caché acotada y prefetch de líneas mantiene fluido el scroll virtual.
- Las filas visibles se virtualizan mediante una altura fija de `24px` y un buffer superior/inferior.
- Las columnas se pueden mostrar u ocultar desde `Ver > Columnas`.
- La geolocalización es opcional: si la base MaxMind no está disponible, la columna muestra `-`.
- Los errores de apertura y lectura se guardan en un log de diagnóstico accesible desde `Ayuda > Ruta del log de diagnóstico...`.

## Características

- Tabla de escritorio compacta con cabecera fija y selección de filas.
- Filtros por estado HTTP, IP, request, User-Agent y Referer.
- Rango `5xx` o código exacto `500`, con filtros combinados por campo.
- Visualización por rangos 2xx, 3xx, 4xx y 5xx.
- Copia de registro completo o IP desde el menú `Editar`.
- Soporte para CLF, Combined Log Format, IPv4 e IPv6.
- Resolución opcional de país ISO mediante MaxMind GeoLite2/GeoIP2 `.mmdb`.
- Frontend compuesto por módulos y templates independientes, sin Node.js ni NPM.

## Requisitos

- Rust estable con Cargo.
- Dependencias nativas requeridas por Tauri v2 en el sistema operativo.
- Python solo si se desea servir el frontend directamente en un navegador durante el desarrollo.

## Configuración GeoIP

1. Copiar `.env.example` como `.env`.
2. Descargar la base MaxMind con una cuenta/licencia válida.
3. Ajustar `GEOIP_DB_PATH` en `.env`:

```ini
GEOIP_DB_PATH=data/geoip/GeoLite2-Country.mmdb
```

La ruta indicada en `.env` es la única ruta consultada. No hay detección automática de otros nombres o carpetas. Los archivos `.env` y `*.mmdb` están excluidos de Git; sí se conserva `.env.example` como plantilla.

## Estructura del Proyecto

```text
LogViewer/
├── .github/                  # Arquitectura, funcionalidad, changelog y planes
├── data/
│   ├── geoip/                # Ubicación local recomendada para el .mmdb
│   ├── samples/              # Logs dummy y seguros, incluidos en Git
│   └── logs/                 # Logs locales reales, excluidos de Git
├── src-tauri/                # Backend Rust/Tauri
│   └── src/
│       ├── commands.rs       # Comandos IPC expuestos a Tauri
│       ├── geoip.rs          # Carga y consultas MaxMind
│       ├── models.rs         # DTO y respuestas serializables
│       ├── parser.rs         # Regex y parseo de líneas
│       ├── state.rs          # Estado compartido de la aplicación
│       ├── lib.rs            # Registro de módulos y arranque de Tauri
│       └── main.rs           # Entrada del ejecutable
└── src-frontend/             # Frontend con ES Modules nativos
    ├── app.js
    ├── index.html
    ├── style.css
    ├── core/                 # Modelo reactivo y servicio Tauri
    ├── components/           # Componentes Vue y templates HTML
    └── libs/                 # Vue ESM y Tailwind autónomos
```

`data/samples/access_log` y `data/samples/error_log` son ejemplos sintéticos y seguros
incluidos en Git, con 320 registros cada uno.
`data/logs/` está reservado para archivos locales y queda excluido porque puede
contener tráfico real o datos sensibles.

## Desarrollo

Los comandos se ejecutan desde la raíz. El workspace de Cargo está configurado en `Cargo.toml`.

| Acción | Comando | Tarea VS Code |
|---|---|---|
| Ejecutar aplicación | `cargo run` | `App: Ejecutar Nativa (Tauri Desktop)` |
| Verificar Rust | `cargo check` | - |
| Compilar debug | `cargo build` | `Build: Compilar Debug` |
| Compilar release | `cargo build --release` | `Build: Compilar Release (Producción)` |
| Ejecutar binario compilado | `.\target\debug\log-viewer.exe` | `App: Lanzar Binario Ya Compilado` |
| Servir solo el frontend | `python -m http.server 4173 --directory src-frontend` | `Frontend: Servidor Dev Rápido (Python)` |
| Limpiar artefactos | `cargo clean` | `Clean: Liberar Espacio (cargo clean)` |

El modo navegador puede cargar y mostrar la interfaz, pero las funciones de parseo que llaman a Tauri no estarán disponibles.

## Documentación para Desarrollo

- `AGENTS.md`: reglas obligatorias y guía para agentes.
- `.github/ARCHITECTURE.md`: estructura, módulos y flujo de datos.
- `.github/FUNCTIONALITY.md`: comportamiento visible y formatos admitidos.
- `.github/CHANGELOG.md`: historial de cambios.
- `.github/plans/`: decisiones y estado de cada versión.

## Licencia

Distribuido bajo la licencia MIT. Consulta `LICENSE` para conocer el texto completo.

## Limpieza de Cachés

Para limpiar solo los artefactos de compilación de este repositorio:

```powershell
cargo clean
```

Para revisar y limpiar periódicamente las cachés globales de Cargo con
`cargo-cache`:

```powershell
cargo cache
cargo cache -a
```

El primer comando muestra el tamaño ocupado; el segundo elimina checkouts de
fuentes y repositorios Git que se pueden reconstruir. Para previsualizar cualquier
autolimpieza:

```powershell
cargo cache -a -n
```

Para eliminar crates que no aparecen referenciados por ningún `Cargo.toml`:

```powershell
cargo cache clean-unref
```

Si `cargo-cache` no está instalado:

```powershell
cargo install cargo-cache
```

Como último recurso, se pueden borrar manualmente los paquetes descargados en
Windows:

```powershell
Remove-Item -Recurse -Force "$env:USERPROFILE\.cargo\registry\cache"
Remove-Item -Recurse -Force "$env:USERPROFILE\.cargo\registry\src"
```

La limpieza global afecta a todos los proyectos Rust del equipo. Cargo volverá a
descargar lo necesario durante la próxima compilación, por lo que `cargo clean` es
la opción habitual para este proyecto.
