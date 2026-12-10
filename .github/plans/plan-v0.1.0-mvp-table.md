# Plan de Versión 0.1.0: MVP Visor de Logs HTTP de Alto Rendimiento

**Versión objetivo:** 0.1.0  
**Fecha de planificación:** 2026-10-15  
**Última revisión:** 2026-12-03  
**Estado:** MVP funcional sin publicar; carga fragmentada unificada pendiente de pruebas de rendimiento

---

## 1. Motivación y Objetivos
- Construir una herramienta de escritorio ligera para inspeccionar registros de servidor web sin la sobrecarga ni el consumo excesivo de memoria de herramientas web pesadas.
- Alcanzar 60 FPS estables en la tabla mediante virtualización de filas fijas de 24px.
- Evitar por completo dependencias de Node.js o NPM en el frontend, usando módulos ES nativos y Tailwind autónomo.
- Crear un motor de indexación en Rust (Tauri v2) con lectura por offsets de bytes (`Seek`) para no saturar la memoria RAM con archivos grandes.

---

## 2. Decisiones de Diseño y Arquitectura

1. **Backend en Rust (Tauri v2)**:
   - Mantener el directorio estándar `src-tauri/`.
   - Indexar una sola vez las posiciones de salto de línea (`Vec<u64>`) en lugar de almacenar strings completos en la memoria de Rust.
   - Proveer comando de batch parsing (`parse_log_content_batch`) para procesar bloques de texto enviados por el frontend.

2. **Frontend Desacoplado**:
   - Residir en `src-frontend/` con importaciones ES Modules puras (`app.js`, `log-model.js`, `log-service.js`).
   - Modelo reactivo centralizado (`log-model.js`) mediante `reactive` de Vue 3 (patrón MVVM) para que la barra de herramientas, la tabla y los menús compartan estado sin acoplamiento ni suscripciones manuales.
   - Separar los templates HTML en archivos independientes dentro de `src-frontend/components/` para mantener limpio el código JavaScript.

3. **Scroll Virtual y Densidad Visual**:
   - Altura de fila fija a `24px`.
   - Buffer de 10 elementos por encima y por debajo del viewport.
   - Contenedor fantasma con altura total para barra de desplazamiento nativa y traslado vertical vía `transform: translateY()`.

4. **Regla de Estilo de Código Innegociable**:
   - Estructura de **retorno único** en funciones y métodos (tanto JS como Rust).
   - Uso de guards envolventes y acumuladores en bucles.

---

## 3. Fases de Desarrollo

### 🔹 FASE 1: Motor de Indexación y Parsing en Rust
- [x] Estructuras `LogRow`, `AppLogState` y `AppState`.
- [x] Lógica de lectura con `BufReader` y almacenamiento de offsets.
- [x] Comando de recuperación por rango `get_log_lines`.
- [x] Comando por lotes `parse_log_content_batch`.

### 🔹 FASE 2: Interfaz Visual y Tailwind Autónomo
- [x] Estructura base en `src-frontend/index.html`.
- [x] Estilos de escritorio clásicos, colores compactos y scrollbars en `style.css`.
- [x] Badges condicionales por código de estado (2xx, 3xx, 4xx, 5xx).

### 🔹 FASE 3: Componentes Modulares y Modelo Reactivo (MVVM)
- [x] Implementar `core/log-model.js` con reactividad nativa de Vue 3 (`reactive`).
- [x] Implementar `core/log-service.js` para comunicación centralizada con Tauri (Rust).
- [x] Componente `menu-bar.js`, `tool-bar.js` y `log-table.js`.
- [x] Modularizar templates en archivos independientes `components/*.html`.

### 🔹 FASE 4: Virtualización y Selección
- [x] Scroll virtual a 60 FPS con cálculo dinámico de `visibleRange`.
- [x] Resaltado de fila activa y acciones del portapapeles (Copiar fila, Copiar IP).

### 🔹 FASE 5: Corrección de Carga y Dataset Seguro
- [x] Crear datasets sintéticos de tamaños similares en `data/samples/access_log` y `data/samples/error_log`.
- [x] Excluir `data/logs/` de Git para no publicar logs reales o datos sensibles.
- [x] Abrir archivos mediante selector web de Tauri/HTML sin restricción de extensión.
- [x] Conservar líneas no vacías en el frontend y parsear el rango visible mediante Rust.
- [x] Eliminar la opción sintética de carga de ejemplo.

### 🔹 FASE 6: GeoIP Opcional
- [x] Añadir `maxminddb` y `dotenvy`.
- [x] Leer exclusivamente la ruta `GEOIP_DB_PATH`.
- [x] Resolver códigos ISO de país y mostrar `-` si no hay resultado.
- [x] Excluir `.env` y bases `.mmdb` de Git.

### 🔹 FASE 7: Modularización y Preparación para Repositorio
- [x] Separar modelos, estado, GeoIP, parser y comandos en módulos Rust.
- [x] Configurar workspace Cargo en la raíz.
- [x] Actualizar documentación técnica, funcional y de agentes.
- [x] Definir licencia MIT y preparar la primera publicación del repositorio.
- [ ] Añadir pruebas automatizadas de parser, GeoIP opcional e indexación.

### 🔹 MEJORAS POSTERIORES OPCIONALES (fuera del alcance obligatorio 0.1.0)
- [x] Unificar la carga en un modo fragmentado para evitar que cualquier archivo se cargue completo en memoria frontend.
- [x] Registrar errores de apertura y lectura en un log de diagnóstico visible desde Ayuda.
- [ ] Implementar o retirar la indicación `Ctrl+O` del menú, según se decida si habrá atajo global.
