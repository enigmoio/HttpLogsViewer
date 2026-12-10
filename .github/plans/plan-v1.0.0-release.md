# Plan de Versión 1.0.0: Primera Versión Pública

**Versión objetivo:** 1.0.0
**Fecha de planificación:** 2026-12-10
**Última revisión:** 2026-12-10
**Estado:** Planificación; el MVP 0.1.0 sirve como base técnica

---

## 1. Objetivo

Convertir el MVP en una aplicación de escritorio fiable para abrir, inspeccionar y
filtrar logs grandes de Apache y otros servidores compatibles, con consumo de memoria
controlado, navegación completa y una experiencia estable.

## 2. Criterios de Publicación

- El usuario puede llegar al primer y último registro de cualquier archivo admitido.
- La virtualización funciona con millones de líneas y no depende de la altura máxima del DOM.
- Los filtros devuelven resultados coherentes por campo y por código HTTP.
- Los errores de apertura, indexación, filtrado y lectura son visibles y persistidos.
- Los formatos principales admitidos tienen pruebas y fixtures.
- La interfaz no bloquea durante indexación o filtrado.
- La documentación describe el comportamiento realmente implementado.

---

## 3. Prioridades

### P0 — Fiabilidad y corrección

#### 1. Alcanzar el final real de archivos gigantes

**Problema:** a 24 px por fila, millones de registros generan una altura virtual
superior al límite práctico del DOM de Chromium. El scroll termina antes del último
registro.

**Solución a diseñar:**

- Sustituir la altura absoluta `filas * 24px` por un mapa de scroll segmentado o una
  posición virtual desacoplada.
- Mantener una mini barra o un control que permita llegar de forma exacta al final.
- Calcular rangos mediante offset lógico y no solo mediante `scrollTop / rowHeight`.

#### 2. Consolidar filtros y parser

- Añadir pruebas sobre filtros exactos, rangos `2xx`–`5xx` y búsquedas combinadas.
- Validar Request, IP, Referer y User-Agent como campos independientes.
- Garantizar que búsquedas concurrentes no sobrescriban resultados recientes.
- Definir sintaxis de búsqueda: literal, comodines o expresión regular, con ayuda visible.

#### 3. Compatibilidad y errores

- Probar CLF, Combined y formatos extendidos reales.
- Mantener una política clara para líneas malformadas.
- Verificar que los errores dejan la interfaz en estado recuperable.

---

### P1 — Lectura y uso visual

#### 4. Formateo de columnas

- Mostrar la fecha numérica, por ejemplo `08/12/2026 07:32:55`.
- Aplicar correctamente la zona horaria del log al mostrar hora local o conservarla
  explícitamente, según una decisión de UX.
- Renombrar `Date / Time` a `Date`.
- Renombrar `Size (bytes)` a `Size`.
- Separar el puerto de la IP en una columna `Port`, oculta por defecto.

#### 5. Columnas redimensionables

- Permitir arrastrar los separadores de cabecera.
- Respetar anchos mínimos por tipo de columna.
- Persistir los anchos al cambiar entre archivos y, opcionalmente, entre sesiones.

#### 6. Indicadores de filtros y estados

- Mostrar de forma visible si existen filtros activos y cuántos.
- Aclarar la diferencia entre rangos y códigos exactos:
  - `5xx`: cualquier 500–599.
  - `500`: solo 500.
- Valorar puntos de color o iconos en el desplegable de estados.
- Ampliar solo después los códigos específicos más útiles, evitando un desplegable
  innecesariamente largo.

---

### P2 — Flujos de trabajo

#### 7. Pestañas para varios archivos

- Cada archivo abierto mantiene sus filtros, selección, scroll, columnas y caché propios.
- Permitir cerrar una pestaña sin afectar a las demás.
- No mantener duplicado el contenido de los archivos; las pestañas comparten la misma
  estrategia de offsets y lectura por bloques.

#### 8. Búsqueda con comodines

- Primera opción recomendada: coincidencia literal con `*` como comodín y escapado.
- Mantener las mayúsculas/minúsculas configurables o documentar que no se distinguen.
- No introducir expresiones regulares completas en la UI salvo que se añada un modo
  explícito y con ayuda.

#### 9. Atajos y pulido

- Implementar o retirar la indicación `Ctrl+O`.
- Revisar selección, copia de IP/registro, mensajes de progreso y cancelación.

---

### P3 — Compatibilidad ampliada

#### 10. Más formatos de logs

- Apache error log.
- `xferlog`.
- Nginx `proxy_access` y variantes configurables.
- PHP y PHP-FPM error logs.

Cada formato debe tener:

- Un parser identificable y comprobable.
- Columnas o vista adaptable.
- Fixtures sintéticos.
- Pruebas de líneas válidas, opcionales y malformadas.

No se debe ampliar el parser JavaScript como segunda fuente de verdad; cualquier
semántica compartida debe provenir de un módulo reutilizable o del backend Rust.

---

## 4. Pruebas Mínimas Antes de 1.0.0

- Abrir y recorrer el inicio, centro y final de un archivo de más de 1,8 millones de
  líneas.
- Comprobar filtros exactos y por rango con resultados conocidos.
- Validar cancelación o sustitución de filtros al aplicar criterios consecutivos.
- Medir memoria y tiempos durante apertura, scroll y filtrado.
- Probar archivos pequeños, vacíos, con líneas largas, UTF-8 y líneas malformadas.
- Ejecutar `cargo check`, pruebas automatizadas y `git diff --check`.

---

## 5. Relación con 0.1.0

`plan-v0.1.0-mvp-table.md` se conserva como histórico del MVP y sus decisiones.
Este plan recoge el trabajo necesario hasta la primera versión pública 1.0.0.
