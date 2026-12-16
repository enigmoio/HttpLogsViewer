# HTTP Logs Viewer

**Versión objetivo:** 1.0.0
**Última modificación:** 2026-12-16
**Estado:** En desarrollo activo / Primera versión funcional en progreso
**Plataforma/Core:** Tauri v2 (Rust) + Vue 3 ESM + Tailwind CSS autónomo

> Visor de logs HTTP de escritorio con tabla densa y virtualización para inspeccionar Apache/Nginx CLF y Combined Log Format, sin Node.js ni NPM en el frontend.

---

## 🔥 REGLAS DE ESTILO PRIORITARIAS — LEER SIEMPRE ANTES DE ESCRIBIR CÓDIGO

**Evitar early returns siempre que sea posible.** En los métodos y funciones de este proyecto (tanto en JavaScript como en Rust):
- Usar **guards if-envolventes** (`if (condicionOK) { ...lógica... }`) en lugar de `if (!ok) return;`
- Usar **acumuladores** en bucles con `break` para salir al encontrar el resultado, en lugar de retornar anticipadamente dentro del bucle.
- Un solo `return` al final de funciones o métodos que devuelven valor.
- **Excepción permitida:** solo en la primera línea para verificaciones críticas básicas (ej. puntero nulo o parámetro undefined) si el código resultante es estrictamente más legible o por lógica.

**Sin Node.js / Sin NPM en el Frontend:**
- El frontend en `src-frontend/` utiliza exclusivamente archivos planos e importaciones nativas del navegador (`ES Modules`).
- Prohibido instalar empaquetadores (Vite, Webpack, Parcel) o dependencias de Node.js.

**Reutilizar funciones existentes siempre que sea posible**, extendiendo o adaptando su comportamiento en lugar de duplicar lógica.

**Indentación de 4 espacios (Indentation: 4 spaces):**
- En todo el código fuente del proyecto (JavaScript, Rust, CSS, HTML y JSON de configuración), la indentación debe ser obligatoriamente de **4 espacios** por nivel (nunca 2 espacios ni tabulaciones).

**Comentarios explicativos concisos:**
- En **JavaScript** y **Rust**: incluir comentarios explicativos cortos, directos y sencillos que aclaren el propósito de funciones, bloques de lógica no triviales y decisiones clave, sin redundancia ni verborrea.
- En **HTML** y **CSS**: mantener comentarios mínimos y directos, limitados a marcar bloques, secciones principales o estructuras de componentes.

**Preservación estricta de cambios manuales del usuario:**
- Antes de aplicar cualquier cambio en cualquier fichero, revisarlo siempre previamente.
- Si el usuario ha ajustado espaciados, saltos de línea o indentaciones, **no se tocan y se respetan estrictamente** para cualquier nuevo código que se inserte o modifique.
- En caso de ajustes en la sintaxis o estructura de código hechos por el usuario, **no se tocan y se replican tal cual**, salvo que afecten negativamente al funcionamiento, rendimiento o seguridad.

**Autorización antes de ejecutar cambios:**
- Las consultas de análisis, diagnóstico, diseño, investigación o revisión deben terminar con opciones y una recomendación, sin modificar código ni ficheros hasta recibir autorización explícita.
- La autorización para una propuesta concreta solo habilita su ejecución; no implica aprobar cambios adicionales, refactorizaciones ni mejoras no solicitadas.
- No crear commits, hacer push ni publicar cambios en Git hasta recibir una instrucción explícita posterior de publicación.

**Actualización controlada de documentación:**
- No actualizar `.md`, changelog ni planes continuamente con cada edición de código.
- La documentación se actualizará cuando el usuario indique expresamente que documente o al final de una entrega ya revisada y aprobada.
- Si el usuario solicita una regla operativa permanente, puede incorporarse directamente en `AGENTS.md` para revisión posterior.

**HTML y CSS limpios (evitar sobrecarga de clases utilitarias):**
- Evitar acumular largas cadenas de clases utilitarias en línea en el HTML. Extraer bloques visuales y layouts complejos a clases semánticas directas en `src-frontend/style.css` para mantener el DOM del inspector limpio y legible.
- **Uso pragmático de utilidades puntuales:** No es estrictamente necesario que cada elemento tenga solo una clase única. Se permite y recomienda combinar una clase semántica base (ej. `.table-header-row`, `.table-cell`) con clases utilitarias de Tailwind si aportan modificaciones específicas o compartidas puntuales (por ejemplo, `shadow-xs`, colores condicionales o espaciados ligeros), evitando duplicar reglas CSS triviales.

---

## Documentación del proyecto (leer según la tarea)

| Archivo | Contenido | Cuándo leerlo |
|---|---|---|
| [.github/FUNCTIONALITY.md](.github/FUNCTIONALITY.md) | Funcionalidades en detalle, filtros, virtualización, formatos de log | Cambios de comportamiento o lógica core |
| [.github/ARCHITECTURE.md](.github/ARCHITECTURE.md) | Estructura de archivos, comandos Tauri, Modelo reactivo (MVVM), log-service y templates | Cambios estructurales, comunicación Rust-JS, rendimiento |
| [.github/CHANGELOG.md](.github/CHANGELOG.md) | Historial de modificaciones por versión y bugs resueltos | Contexto de por qué el código está como está |
| [.github/plans/](.github/plans/) | Un plan por versión (decisiones, fases, checklist) | Retomar o revisar un desarrollo |

---

## Puntos Críticos a Recordar

### ⚠️ Si se modifica la estructura del Backend (Rust / Tauri)
- Mantener siempre el directorio oficial `src-tauri/` (no renombrar a `src-backend`).
- `lib.rs` solo registra módulos, estado, plugins y comandos; no concentrar lógica de negocio en ese archivo.
- Los modelos están en `models.rs`, el estado en `state.rs`, GeoIP en `geoip.rs`, el parseo en `parser.rs` y los comandos IPC en `commands.rs`.
- Validar siempre con `cargo check` tras cada cambio relevante en Rust.
- Al crear un comando, definirlo en `commands.rs`, registrarlo en `generate_handler![]` dentro de `lib.rs` y añadir su llamada en `src-frontend/core/log-service.js`.

### ⚠️ Si se modifica la interfaz o componentes Frontend
- Los templates HTML de cada componente viven en archivos `.html` independientes dentro de `src-frontend/components/` (ej. `menu-bar.html`, `tool-bar.html`, `log-table.html`).
- Al crear un componente nuevo, registrar la carga de su template en `src-frontend/app.js`.
- Mantener la altura de fila de la tabla fija (`24px`) y sincronizar el cálculo del espaciador vertical con el scroll virtual.

### ⚠️ Datos, GeoIP y carga actual
- `data/samples/access_log` y `data/samples/error_log` son ejemplos sintéticos versionados. No existe actualmente una opción de carga de ejemplo visible en la aplicación.
- `data/logs/` está excluido de Git y se reserva para logs locales reales; puede contener datos sensibles y no debe publicarse.
- Todos los archivos se indexan por offsets en el frontend y se leen por fragmentos mediante una única estrategia.
- Los filtros se procesan por bloques, conservando solo los índices coincidentes.
- Los errores se registran mediante `app_log_dir()` de Tauri (`com.logviewer.app/logs/app.log` en Windows); no se almacenan en esta carpeta los ficheros HTTP que abre el usuario.
- La ruta GeoIP se obtiene exclusivamente de `GEOIP_DB_PATH`. No añadir detección automática de nombres o carpetas sin una decisión explícita.
- No subir `.env`, archivos `*.mmdb` ni `target/`; usar `.env.example` como plantilla pública.

### ✅ Cambios seguros
- Ajustar estilos CSS compactos en `src-frontend/style.css`.
- Añadir opciones predefinidas de filtro en `src-frontend/components/tool-bar.html` y mantener sincronizada la lógica en `log-service.js`.
- Ampliar `LOG_REGEX_PATTERN` o `parse_log_line` en Rust; no introducir un segundo parser JavaScript.

---

## Notas de Desarrollo

- **🔥 Reglas de código:** Ver sección de reglas prioritarias arriba.
- **Sincronización de versiones:** Mantener alineadas las versiones en `src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json` y `package.json`.
- **Servidor local para desarrollo ágil:** `python -m http.server 4173 --directory src-frontend`
- **Ejecución nativa de escritorio:** `cargo run`
- **Verificación Rust:** `cargo check`
- **Mantenimiento continuo:** Cada vez que se complete un cambio relevante, actualizar inmediatamente [.github/CHANGELOG.md](.github/CHANGELOG.md) y el plan correspondiente en [.github/plans/](.github/plans/).
