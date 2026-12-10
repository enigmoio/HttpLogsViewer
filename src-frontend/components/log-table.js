/**
 * Componente Vue: Tabla con Scroll Virtual (60 FPS).
 * Renderiza solo las filas visibles y aplica colores según status HTTP.
 */
import { ref, computed, watch, onMounted } from '../libs/vue.esm-browser.js';
import { logModel } from '../core/log-model.js';
import { logService } from '../core/log-service.js';

export const LogTableComponent = {
    template: '#tmpl-log-table',
    setup() {
        const rowHeight = 24; // Altura fija en píxeles por fila
        const bufferCount = 10; // Margen de filas fuera de pantalla
        const viewportRef = ref(null);
        const scrollTop = ref(0);
        const viewportHeight = ref(600);
        const visibleRows = ref([]);
        const filteredCountValue = ref(0);

        // Visibilidad reactiva de números de línea y columnas
        const showLineNumbers = computed(() => {
            return logModel.showLineNumbers;
        });

        const columns = computed(() => {
            return logModel.columns;
        });

        let isTicking = false;

        // Conteo total de elementos filtrados
        const filteredCount = computed(() => {
            return filteredCountValue.value;
        });

        // Altura total del espaciador virtual para mantener la barra de scroll
        const totalSpacerHeight = computed(() => {
            return filteredCount.value * rowHeight;
        });

        // Ventana de índices y desplazamiento vertical de renderizado
        const visibleRange = computed(() => {
            let range = { start: 0, end: 0, offsetY: 0 };
            const count = filteredCount.value;

            if (count > 0) {
                const rawStart = Math.floor(scrollTop.value / rowHeight);
                const countVisible = Math.ceil(viewportHeight.value / rowHeight);

                const start = Math.max(0, rawStart - bufferCount);
                const end = Math.min(count, rawStart + countVisible + bufferCount);
                const offsetY = start * rowHeight;

                range = { start: start, end: end, offsetY: offsetY };
            }

            return range;
        });

        // Offset de traslación del bloque visible
        const scrollOffsetY = computed(() => {
            return visibleRange.value.offsetY;
        });

        // Solicita el lote de registros parseados correspondientes al rango visible
        const updateVisibleRows = async () => {
            const range = visibleRange.value;
            const count = range.end - range.start;
            let rowsResult = [];

            if (count > 0) {
                const chunk = await logService.getLogLines(range.start, count);

                if (chunk.error) {
                    await logService.reportError('get_log_lines', chunk.error);
                    logModel.setLoadError(chunk.error);
                } else {
                    rowsResult = chunk.rows;
                }
            }

            visibleRows.value = rowsResult;
        };

        // Controlador de scroll con rAF para garantizar 60 FPS fluidos
        const onScroll = () => {
            if (!isTicking) {
                isTicking = true;
                window.requestAnimationFrame(() => {
                    if (viewportRef.value) {
                        scrollTop.value = viewportRef.value.scrollTop;
                        viewportHeight.value = viewportRef.value.clientHeight || 600;
                        updateVisibleRows();
                    }
                    isTicking = false;
                });
            }
        };

        // Selecciona una fila al hacer clic
        const selectRow = (id) => {
            logModel.setSelectedRow(id);
        };

        // Genera clases dinámicas de fila (resaltado de selección y color por status)
        const getRowClass = (row, idx) => {
            let baseClass = 'log-row ';
            const isSelected = logModel.selectedRowId === row.id;

            if (isSelected) {
                baseClass += 'selected';
            } else {
                if (idx % 2 === 1) {
                    baseClass += 'row-even ';
                }
                const status = row.status || 0;
                if (status >= 200 && status < 300) {
                    baseClass += 'text-emerald-700 ';
                } else if (status >= 300 && status < 400) {
                    baseClass += 'text-sky-700 ';
                } else if (status >= 400 && status < 500) {
                    baseClass += 'text-red-600 ';
                } else if (status >= 500) {
                    baseClass += 'text-amber-600 ';
                } else {
                    baseClass += 'text-neutral-700 ';
                }
            }

            return baseClass;
        };

        // Genera clases del badge pequeño de status HTTP
        const getStatusBadgeClass = (status, isSelected) => {
            let badgeClass = 'status-badge ';

            if (isSelected) {
                badgeClass += 'badge-selected';
            } else if (status >= 200 && status < 300) {
                badgeClass += 'badge-2xx';
            } else if (status >= 300 && status < 400) {
                badgeClass += 'badge-3xx';
            } else if (status >= 400 && status < 500) {
                badgeClass += 'badge-4xx';
            } else if (status >= 500) {
                badgeClass += 'badge-5xx';
            } else {
                badgeClass += 'badge-default';
            }

            return badgeClass;
        };

        // Recorre el archivo por fragmentos para conservar filtros compatibles.
        const updateFilters = async () => {
            if (logModel.filePath) {
                logModel.isLoading = true;
                logModel.statusMessage = 'Aplicando filtros...';
                const result = await logService.applyFilters(
                    logModel.filters,
                    (processed, total) => {
                        const percent = Math.floor((processed / total) * 100);
                        logModel.statusMessage = `Filtrando... ${percent}%`;
                    }
                );

                if (result.error) {
                    const diagnosticPath = await logService.reportError(
                        'apply_filters',
                        result.error
                    );
                    logModel.setLoadError(
                        `${result.error}${diagnosticPath ? ` Log: ${diagnosticPath}` : ''}`
                    );
                } else if (!result.cancelled) {
                    filteredCountValue.value = result.total_lines;
                    logModel.isLoading = false;
                    logModel.statusMessage = `Cargado: ${logModel.fileName} (${logModel.totalLines.toLocaleString()} registros)`;
                    updateVisibleRows();
                }
            } else {
                filteredCountValue.value = 0;
                visibleRows.value = [];
            }
        };

        // Actualiza filas cuando cambia el rango visible.
        watch(visibleRange, () => {
            updateVisibleRows();
        });

        // El cambio de archivo y los filtros activan el recorrido fragmentado.
        watch(
            [() => logModel.filePath, () => logModel.filters],
            () => {
                filteredCountValue.value = logModel.totalLines;
                if (viewportRef.value) {
                    viewportRef.value.scrollTop = 0;
                }
                updateFilters();
            },
            { deep: true }
        );

        // Inicialización en montaje del componente
        onMounted(() => {
            if (viewportRef.value) {
                viewportHeight.value = viewportRef.value.clientHeight || 600;
            }
            filteredCountValue.value = logModel.totalLines;
            updateFilters();
        });

        return {
            rowHeight,
            viewportRef,
            visibleRows,
            filteredCount,
            totalSpacerHeight,
            scrollOffsetY,
            totalLines: computed(() => logModel.totalLines),
            selectedRowId: computed(() => logModel.selectedRowId),
            statusMessage: computed(() => logModel.statusMessage),
            showLineNumbers,
            columns,
            onScroll,
            selectRow,
            getRowClass,
            getStatusBadgeClass,
        };
    },
};
