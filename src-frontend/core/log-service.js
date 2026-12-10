/**
 * Servicio de datos de logs.
 * Centraliza comunicación Tauri y carga indexada por fragmentos.
 */

const INDEX_CHUNK_SIZE = 2 * 1024 * 1024;
const FILTER_CHUNK_SIZE = 2 * 1024 * 1024;
const LINE_CACHE_LIMIT = 5000;
const PREFETCH_LINE_COUNT = 100;
const LOG_LINE_PATTERN = /^(\S+)\s+\S+\s+\S+\s+\[([^\]]+)\]\s+"([^"]*)"\s+(\d{3})\s+(\S+)(?:\s+"([^"]*)"\s+"([^"]*)")?/;

let indexedFile = null;
let indexedOffsets = null;
let indexedLengths = null;
let filteredIndices = null;
let indexedLineCache = new Map();
let filterVersion = 0;

// Concatena bloques de offsets y longitudes en arrays tipados compactos.
function compactNumberBlocks(blocks, total, ArrayType) {
    const result = new ArrayType(total);
    let destinationOffset = 0;

    for (let blockIndex = 0; blockIndex < blocks.length; blockIndex += 1) {
        result.set(blocks[blockIndex], destinationOffset);
        destinationOffset += blocks[blockIndex].length;
    }

    return result;
}

// Extrae los campos necesarios sin duplicar el parser completo de Rust.
function parseFilterFields(line) {
    let result = null;
    const match = line.match(LOG_LINE_PATTERN);

    if (match) {
        result = {
            ip: match[1] || '',
            request: match[3] || '',
            status: match[4] || '',
            referer: match[6] || '',
            userAgent: match[7] || '',
        };
    }

    return result;
}

// Compara cada filtro únicamente contra su campo lógico.
function lineMatchesFilters(line, filters) {
    let matches = true;
    const fields = parseFilterFields(line);

    if (fields) {
        const lowerRequest = fields.request.toLowerCase();
        const lowerIp = fields.ip.toLowerCase();
        const lowerUserAgent = fields.userAgent.toLowerCase();
        const lowerReferer = fields.referer.toLowerCase();

        if (filters.status && filters.status !== 'ALL') {
            if (filters.status.endsWith('xx')) {
                matches = fields.status[0] === filters.status[0];
            } else {
                matches = fields.status === filters.status;
            }
        }

        if (matches && filters.ip && !lowerIp.includes(filters.ip.toLowerCase())) {
            matches = false;
        }
        if (matches && filters.request && !lowerRequest.includes(filters.request.toLowerCase())) {
            matches = false;
        }
        if (matches && filters.userAgent && !lowerUserAgent.includes(filters.userAgent.toLowerCase())) {
            matches = false;
        }
        if (matches && filters.referer && !lowerReferer.includes(filters.referer.toLowerCase())) {
            matches = false;
        }
    } else {
        matches = false;
    }

    return matches;
}

export const logService = {
    // Comprueba si la aplicación está ejecutándose dentro del entorno Tauri.
    isTauri() {
        let result = false;

        if (window.__TAURI__ && window.__TAURI__.core && typeof window.__TAURI__.core.invoke === 'function') {
            result = true;
        }

        return result;
    },

    // Indexa offsets leyendo fragmentos, sin conservar el contenido completo.
    async indexFile(file, onProgress = () => {}) {
        let result = { success: false, total_lines: 0, error: null };
        const offsetBlocks = [];
        const lengthBlocks = [];
        let blockOffsets = [];
        let blockLengths = [];
        let totalLines = 0;
        let lineStart = 0;
        let lineHasContent = false;
        let currentOffset = 0;

        if (file.size <= 0xffffffff) {
            try {
                while (currentOffset < file.size) {
                    const endOffset = Math.min(file.size, currentOffset + INDEX_CHUNK_SIZE);
                    const buffer = await file.slice(currentOffset, endOffset).arrayBuffer();
                    const bytes = new Uint8Array(buffer);

                    for (let index = 0; index < bytes.length; index += 1) {
                        const byte = bytes[index];

                        if (byte === 10) {
                            if (lineHasContent) {
                                blockOffsets.push(lineStart);
                                blockLengths.push(currentOffset + index - lineStart);
                                totalLines += 1;
                            }
                            lineStart = currentOffset + index + 1;
                            lineHasContent = false;
                        } else if (byte !== 13 && byte !== 32 && byte !== 9) {
                            lineHasContent = true;
                        }
                    }

                    if (blockOffsets.length >= 100000) {
                        offsetBlocks.push(new Uint32Array(blockOffsets));
                        lengthBlocks.push(new Uint32Array(blockLengths));
                        blockOffsets = [];
                        blockLengths = [];
                    }

                    currentOffset = endOffset;
                    onProgress(currentOffset, file.size);
                    await new Promise((resolve) => window.setTimeout(resolve, 0));
                }

                if (lineHasContent) {
                    blockOffsets.push(lineStart);
                    blockLengths.push(file.size - lineStart);
                    totalLines += 1;
                }
                if (blockOffsets.length > 0) {
                    offsetBlocks.push(new Uint32Array(blockOffsets));
                    lengthBlocks.push(new Uint32Array(blockLengths));
                }

                indexedFile = file;
                indexedOffsets = compactNumberBlocks(offsetBlocks, totalLines, Uint32Array);
                indexedLengths = compactNumberBlocks(lengthBlocks, totalLines, Uint32Array);
                filteredIndices = null;
                result = { success: true, total_lines: totalLines, error: null };
            } catch (error) {
                this.clearIndexedFile();
                result.error = String(error);
            }
        } else {
            result.error = 'El archivo supera el límite de 4 GB del modo indexado';
        }

        return result;
    },

    // Borra el archivo fragmentado retenido por el servicio.
    clearIndexedFile() {
        indexedFile = null;
        indexedOffsets = null;
        indexedLengths = null;
        filteredIndices = null;
        indexedLineCache = new Map();
        filterVersion += 1;
    },

    // Aplica filtros recorriendo el archivo por bloques y guarda solo índices.
    async applyFilters(filters, onProgress = () => {}) {
        let result = { total_lines: indexedOffsets ? indexedOffsets.length : 0, error: null };
        const currentVersion = filterVersion + 1;
        filterVersion = currentVersion;
        const isFiltered = filters.status !== 'ALL'
            || filters.ip.length > 0
            || filters.request.length > 0
            || filters.userAgent.length > 0
            || filters.referer.length > 0;

        if (indexedFile && isFiltered) {
            const matches = [];
            const decoder = new TextDecoder();
            let buffer = '';
            let recordIndex = 0;
            let processedBytes = 0;

            try {
                while (processedBytes < indexedFile.size && currentVersion === filterVersion) {
                    const endOffset = Math.min(indexedFile.size, processedBytes + FILTER_CHUNK_SIZE);
                    const chunk = await indexedFile.slice(processedBytes, endOffset).arrayBuffer();
                    buffer += decoder.decode(chunk, { stream: true });
                    const lines = buffer.split(/\r?\n/);
                    buffer = lines.pop() || '';

                    for (let index = 0; index < lines.length; index += 1) {
                        const line = lines[index];

                        if (line.trim().length > 0) {
                            if (lineMatchesFilters(line, filters)) {
                                matches.push(recordIndex);
                            }
                            recordIndex += 1;
                        }
                    }

                    processedBytes = endOffset;
                    onProgress(processedBytes, indexedFile.size);
                    await new Promise((resolve) => window.setTimeout(resolve, 0));
                }

                if (currentVersion === filterVersion) {
                    buffer += decoder.decode();
                    if (buffer.trim().length > 0) {
                        if (lineMatchesFilters(buffer, filters)) {
                            matches.push(recordIndex);
                        }
                    }

                    filteredIndices = new Uint32Array(matches);
                    result.total_lines = filteredIndices.length;
                } else {
                    result.cancelled = true;
                }
            } catch (error) {
                result.error = String(error);
            }
        } else {
            if (currentVersion === filterVersion) {
                filteredIndices = null;
            }
        }

        return result;
    },

    // Obtiene y parsea un rango desde el archivo indexado.
    async getLogLines(startLine, count) {
        let result = { rows: [], total: 0, error: null };

        if (this.isTauri()) {
            try {
                if (indexedFile && indexedOffsets) {
                    const total = filteredIndices ? filteredIndices.length : indexedOffsets.length;
                    const end = Math.min(total, startLine + count);
                    const selectedIndices = [];
                    const lines = [];

                    for (let visibleIndex = startLine; visibleIndex < end; visibleIndex += 1) {
                        const sourceIndex = filteredIndices
                            ? filteredIndices[visibleIndex]
                            : visibleIndex;
                        selectedIndices.push(sourceIndex);
                        lines.push(this.readIndexedLine(sourceIndex));
                    }

                    const resolvedLines = await Promise.all(lines);
                    const backendRows = await window.__TAURI__.core.invoke('parse_log_content_batch', {
                        lines: resolvedLines,
                        startIndex: 0,
                    });
                    result = {
                        rows: backendRows.map((row, index) => ({
                            ...row,
                            id: selectedIndices[index],
                        })),
                        total: total,
                        error: null,
                    };
                    this.prefetchIndexedLines(end, Math.min(total, end + PREFETCH_LINE_COUNT));
                }
            } catch (error) {
                result.error = String(error);
            }
        }

        return result;
    },

    // Lee una única línea desde el modo indexado.
    async readIndexedLine(lineIndex) {
        let result = indexedLineCache.get(lineIndex) || '';

        if (!result && indexedFile && indexedOffsets && indexedLengths) {
            const start = indexedOffsets[lineIndex];
            const length = indexedLengths[lineIndex];
            const buffer = await indexedFile.slice(start, start + length).arrayBuffer();
            result = new TextDecoder().decode(buffer).replace(/\r$/, '');
            indexedLineCache.set(lineIndex, result);

            if (indexedLineCache.size > LINE_CACHE_LIMIT) {
                indexedLineCache.clear();
            }
        }

        return result;
    },

    // Precarga líneas cercanas sin bloquear el lote que está renderizando.
    prefetchIndexedLines(startLine, endLine) {
        if (indexedFile) {
            for (let visibleIndex = startLine; visibleIndex < endLine; visibleIndex += 1) {
                const sourceIndex = filteredIndices
                    ? filteredIndices[visibleIndex]
                    : visibleIndex;
                this.readIndexedLine(sourceIndex).catch((error) => {
                    this.reportError('prefetch_indexed_line', error);
                });
            }
        }
    },

    // Obtiene la línea original para copiarla.
    async getLogLine(lineIndex) {
        let result = '';

        if (indexedFile) {
            try {
                result = await this.readIndexedLine(lineIndex);
            } catch (error) {
                await this.reportError('read_indexed_line', error);
            }
        }

        return result;
    },

    // Devuelve la ruta del log de diagnóstico.
    async getDiagnosticLogPath() {
        let result = 'No disponible';

        if (this.isTauri()) {
            try {
                result = await window.__TAURI__.core.invoke('get_diagnostic_log_path');
            } catch (error) {
                result = `No disponible: ${String(error)}`;
            }
        }

        return result;
    },

    // Persiste errores del frontend sin requerir dependencias adicionales.
    async reportError(context, error) {
        let result = null;

        if (this.isTauri()) {
            try {
                result = await window.__TAURI__.core.invoke('report_frontend_error', {
                    context: context,
                    message: String(error),
                });
            } catch (reportError) {
                console.error('No se pudo guardar el error de diagnóstico:', reportError);
            }
        } else {
            console.error(`[${context}]`, error);
        }

        return result;
    },

};
