/**
 * Servicio de datos de logs.
 * Centraliza la comunicación con el motor nativo de Tauri (Rust)
 * para indexación, lectura de rangos y parseo de registros.
 * Respeta la directriz de retorno único y 4 espacios de indentación.
 */

export const logService = {
    // Comprueba si la aplicación está ejecutándose dentro del entorno Tauri
    isTauri() {
        let result = false;
        if (window.__TAURI__ && window.__TAURI__.core && typeof window.__TAURI__.core.invoke === 'function') {
            result = true;
        }
        
        return result;
    },

    // Solicita a Rust indexar por offsets de byte un archivo en disco
    async openAndIndexFile(filePath) {
        let res = { success: false, total_lines: 0, file_path: filePath, error: null };

        if (this.isTauri()) {
            try {
                res = await window.__TAURI__.core.invoke('open_and_index_file', { filePath: filePath });
            } catch (err) {
                res.error = String(err);
            }
        } else {
            res.error = 'Tauri no disponible';
        }

        return res;
    },

    // Obtiene y parsea un rango de filas de log ejecutando el motor Rust
    async getLogLines(startLine, count, rawLines = []) {
        let result = { rows: [], total: rawLines.length };

        if (this.isTauri()) {
            try {
                if (rawLines && rawLines.length > 0) {
                    // Parsea lote de líneas en memoria usando la regex optimizada en Rust
                    const sliceLines = rawLines.slice(startLine, startLine + count);
                    const backendRows = await window.__TAURI__.core.invoke('parse_log_content_batch', {
                        lines: sliceLines,
                        startIndex: startLine,
                    });
                    result = {
                        rows: backendRows,
                        total: rawLines.length,
                    };
                } else {
                    // Consulta directa por offset de bytes sobre el archivo indexado en disco
                    result = await window.__TAURI__.core.invoke('get_log_lines', {
                        startLine: startLine,
                        count: count,
                    });
                }
            } catch (err) {
                console.error('Error al invocar Rust en getLogLines:', err);
            }
        }

        return result;
    },

    // Separa el contenido de texto en líneas individuales no vacías
    parseTextContentLocally(textContent) {
        let output = [];

        if (textContent && typeof textContent === 'string') {
            const lines = textContent.split(/\r?\n/);
            output = lines.filter((l) => l.trim().length > 0);
        }

        return output;
    },
};
