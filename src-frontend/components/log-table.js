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

        // Visibilidad reactiva de números de línea y columnas
        const showLineNumbers = computed(() => {
            return logModel.showLineNumbers;
        });

        const columns = computed(() => {
            return logModel.columns;
        });

        let isTicking = false;

        // Calcula índices de líneas que superan todos los filtros activos
        const filteredIndices = computed(() => {
            let indices = [];
            const lines = logModel.rawLines;
            const filters = logModel.filters;

            const hasStatusFilter = filters.status && filters.status !== 'ALL';
            const hasIpFilter = filters.ip && filters.ip.length > 0;
            const hasRequestFilter = filters.request && filters.request.length > 0;
            const hasUaFilter = filters.userAgent && filters.userAgent.length > 0;
            const hasRefererFilter = filters.referer && filters.referer.length > 0;

            for (let i = 0; i < lines.length; i += 1) {
                let matches = true;
                const line = lines[i];

                if (hasStatusFilter) {
                    if (filters.status === '2xx' && !line.includes(' 2')) matches = false;
                    else if (filters.status === '3xx' && !line.includes(' 3')) matches = false;
                    else if (filters.status === '4xx' && !line.includes(' 4')) matches = false;
                    else if (filters.status === '5xx' && !line.includes(' 5')) matches = false;
                    else if (filters.status.length === 3 && !line.includes(` ${filters.status} `)) matches = false;
                }

                if (matches && hasIpFilter && !line.toLowerCase().includes(filters.ip.toLowerCase())) {
                    matches = false;
                }

                if (matches && hasRequestFilter && !line.toLowerCase().includes(filters.request.toLowerCase())) {
                    matches = false;
                }

                if (matches && hasUaFilter && !line.toLowerCase().includes(filters.userAgent.toLowerCase())) {
                    matches = false;
                }

                if (matches && hasRefererFilter && !line.toLowerCase().includes(filters.referer.toLowerCase())) {
                    matches = false;
                }

                if (matches) {
                    indices.push(i);
                }
            }

            return indices;
        });

        // Conteo total de elementos filtrados
        const filteredCount = computed(() => {
            return filteredIndices.value.length;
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
                const indices = filteredIndices.value.slice(range.start, range.end);
                const lines = indices.map((idx) => logModel.rawLines[idx]);
                const chunk = await logService.getLogLines(0, lines.length, lines);
                
                // Asocia el índice original exacto de cada línea
                rowsResult = chunk.rows.map((row, i) => ({
                    ...row,
                    id: indices[i],
                }));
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

        // Actualiza filas cuando cambian las líneas base o el rango visible
        watch([() => logModel.rawLines, visibleRange], () => {
            updateVisibleRows();
        });

        // Inicialización en montaje del componente
        onMounted(() => {
            if (viewportRef.value) {
                viewportHeight.value = viewportRef.value.clientHeight || 600;
            }
            updateVisibleRows();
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
