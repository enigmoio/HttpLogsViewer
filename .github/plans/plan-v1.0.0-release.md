# Plan de Versión 1.0.0: HTTP Logs Viewer

**Versión objetivo:** 1.0.0
**Fecha de planificación:** 2026-12-10
**Última revisión:** 2026-12-16
**Estado:** En desarrollo; la versión identifica el producto objetivo, no una publicación finalizada

---

## 1. Objetivo

Consolidar el desarrollo originalmente planteado como MVP y las funcionalidades
posteriores en una única primera versión coherente del producto. El objetivo es una
aplicación de escritorio fiable para abrir, inspeccionar y filtrar logs grandes de
Apache y otros servidores compatibles, con consumo de memoria controlado, navegación
completa, varios archivos abiertos y una experiencia estable.

La base técnica del antiguo plan 0.1.0 forma parte de esta versión y no constituye un
hito de producto independiente.

## 2. Base Técnica Consolidada

### Completado

- [x] Frontend sin Node.js ni NPM, con Vue 3 ESM y Tailwind CSS autónomo.
- [x] Backend Tauri v2 en módulos `models.rs`, `state.rs`, `geoip.rs`, `parser.rs`,
  `commands.rs` y `diagnostics.rs`.
- [x] Parseo CLF y Combined Log Format en Rust.
- [x] Indexación por offsets de bytes y lectura por fragmentos.
- [x] Caché acotada y prefetch de líneas visibles.
- [x] Virtualización básica con filas de 24 px y buffer superior/inferior.
- [x] Filtros por estado HTTP, IP, Request, User-Agent y Referer.
- [x] Selección visual y copia del registro completo o de la IP.
- [x] Visibilidad configurable de columnas.
- [x] GeoIP opcional mediante `GEOIP_DB_PATH`.
- [x] Registro de errores de apertura, lectura y filtros en el log de diagnóstico.
- [x] Fixtures sintéticos de acceso y error.
- [x] Exclusión de logs locales reales y bases GeoIP del repositorio.

### Pendiente del MVP Consolidado

- [x] Resolver la limitación del scroll virtual en archivos con millones de líneas.
- [ ] Añadir pruebas automatizadas de parser, filtros, GeoIP opcional e indexación.
- [x] Retirar el atajo anunciado `Ctrl+O` mientras no exista implementación.

## 3. Criterios de Entrega 1.0.0

- [x] El usuario puede llegar al primer y último registro de cualquier archivo admitido.
- [x] La virtualización funciona con millones de líneas y no depende de la altura máxima del DOM.
- [ ] Los filtros devuelven resultados coherentes por campo y por código HTTP.
- [ ] Los errores de apertura, indexación, filtrado y lectura son visibles y persistidos.
- [ ] El usuario puede trabajar con varios archivos mediante pestañas sin mezclar su estado.
- [ ] Los formatos principales admitidos tienen pruebas y fixtures.
- [ ] La interfaz no bloquea durante indexación o filtrado.
- [ ] La documentación describe el comportamiento realmente implementado.

---

## 4. Prioridades

### P0 — Fiabilidad y corrección

#### 1. Alcanzar el final real de archivos gigantes

**Problema:** a 24 px por fila, millones de registros generan una altura virtual
superior al límite práctico del DOM de Chromium. El scroll termina antes del último
registro.

**Solución implementada:**

- [x] Sustituir la altura absoluta `filas * 24px` por un índice lógico desacoplado del DOM.
- [x] Mantener controles exactos para llegar al inicio y al final.
- [x] Calcular rangos mediante offset lógico y no solo mediante `scrollTop / rowHeight`.
- [x] Conservar rueda, arrastre y teclado mediante el scrollbar nativo.

#### 2. Consolidar filtros y parser

- [ ] Añadir pruebas sobre filtros exactos, rangos `2xx`–`5xx` y búsquedas combinadas.
- [ ] Validar Request, IP, Referer y User-Agent como campos independientes.
- [ ] Garantizar que búsquedas concurrentes no sobrescriban resultados recientes.
- [ ] Definir sintaxis de búsqueda: literal, comodines o expresión regular, con ayuda visible.
- [ ] Mantener Rust como única fuente de verdad semántica del parser.

#### 3. Compatibilidad y errores

- [ ] Probar CLF, Combined y formatos extendidos reales.
- [ ] Mantener una política clara para líneas malformadas.
- [ ] Verificar que los errores dejan la interfaz en estado recuperable.

---

### P1 — Lectura y uso visual

#### 4. Formateo de columnas

- [ ] Mostrar la fecha numérica, por ejemplo `08/12/2026 07:32:55`.
- [ ] Aplicar correctamente la zona horaria del log al mostrar hora local o conservarla
  explícitamente, según una decisión de UX.
- [ ] Renombrar `Date / Time` a `Date`.
- [ ] Renombrar `Size (bytes)` a `Size`.
- [ ] Separar el puerto de la IP en una columna `Port`, oculta por defecto.

#### 5. Columnas redimensionables

- [ ] Permitir arrastrar los separadores de cabecera.
- [ ] Respetar anchos mínimos por tipo de columna.
- [ ] Persistir los anchos al cambiar entre archivos y, opcionalmente, entre sesiones.

#### 6. Indicadores de filtros y estados

- [ ] Mostrar de forma visible si existen filtros activos y cuántos.
- [ ] Aclarar la diferencia entre rangos y códigos exactos:
  - `5xx`: cualquier 500–599.
  - `500`: solo 500.
- [ ] Valorar puntos de color o iconos en el desplegable de estados.
- [ ] Ampliar solo después los códigos específicos más útiles, evitando un desplegable
  innecesariamente largo.

#### 7. Pestañas para varios archivos

- [ ] Cada archivo abierto mantiene sus filtros, selección, scroll, columnas y caché propios.
- [ ] Permitir cerrar una pestaña sin afectar a las demás.
- [ ] No mantener duplicado el contenido de los archivos; las pestañas comparten la misma
  estrategia de offsets y lectura por bloques.
- [ ] Incluir las pruebas necesarias para apertura, cambio, filtrado y cierre de pestañas.

---

### P2 — Flujos de trabajo

#### 8. Búsqueda con comodines

- [ ] Primera opción recomendada: coincidencia literal con `*` como comodín y escapado.
- [ ] Mantener las mayúsculas/minúsculas configurables o documentar que no se distinguen.
- [ ] No introducir expresiones regulares completas en la UI salvo que se añada un modo
  explícito y con ayuda.

#### 9. Atajos y pulido

- [x] Retirar la indicación `Ctrl+O` mientras no exista implementación.
- [ ] Revisar selección, copia de IP/registro, mensajes de progreso y cancelación.

---

### P3 — Compatibilidad ampliada

#### 10. Más formatos de logs

- [ ] Apache error log.
- [ ] `xferlog`.
- [ ] Nginx `proxy_access` y variantes configurables.
- [ ] PHP y PHP-FPM error logs.

Cada formato debe tener:

- [ ] Un parser identificable y comprobable.
- [ ] Columnas o vista adaptable.
- [ ] Fixtures sintéticos.
- [ ] Pruebas de líneas válidas, opcionales y malformadas.

No se debe ampliar el parser JavaScript como segunda fuente de verdad; cualquier
semántica compartida debe provenir de un módulo reutilizable o del backend Rust.

---

## 5. Pruebas Mínimas

- [x] Abrir y recorrer el inicio, centro y final de un archivo de más de 1,8 millones de
  líneas.
- [ ] Comprobar filtros exactos y por rango con resultados conocidos.
- [ ] Validar cancelación o sustitución de filtros al aplicar criterios consecutivos.
- [ ] Medir memoria y tiempos durante apertura, scroll y filtrado.
- [ ] Probar la apertura y cierre de pestañas sin pérdida ni mezcla de estado.
- [ ] Probar archivos pequeños, vacíos, con líneas largas, UTF-8 y líneas malformadas.
- [ ] Añadir pruebas automatizadas de parser, GeoIP opcional e indexación.
- [ ] Ejecutar `cargo check`, pruebas automatizadas y `git diff --check`.

---

## 6. Seguimiento de Versión

La versión `1.0.0` se usa desde el inicio de este plan para identificar el destino
técnico único del producto. Un número de versión de desarrollo no implica que todos
los criterios de entrega estén completos ni que se haya creado una publicación.

Las versiones de `src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json`, `package.json` y
la interfaz deben permanecer sincronizadas.
