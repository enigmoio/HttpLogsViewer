/**
 * Componente Vue: Barra de Menús Superior.
 */
import { computed } from '../libs/vue.esm-browser.js';
import { logModel } from '../core/log-model.js';
import { logService } from '../core/log-service.js';

export const MenuBarComponent = {
    template: '#tmpl-menu-bar',
    setup() {
        // Abre el selector web estándar, sin dependencias de plugins.
        const triggerOpenDialog = () => {
            const input = document.querySelector('input[type="file"]');

            if (input) {
                input.click();
            }
        };

        // Registra y muestra un error de carga sin dejar el estado cargando.
        const handleLoadError = async (context, error, fileName = '') => {
            const message = error?.message || String(error);
            const diagnosticPath = await logService.reportError(context, message);
            const prefix = fileName ? `${fileName}: ` : '';
            const suffix = diagnosticPath ? ` Log: ${diagnosticPath}` : '';
            logModel.setLoadError(`${prefix}${message}.${suffix}`);
        };

        // Indexa todos los archivos con la misma estrategia fragmentada.
        const handleFileChange = async (event) => {
            const file = event.target.files[0];

            if (file) {
                logModel.isLoading = true;
                logModel.statusMessage = `Preparando ${file.name}...`;
                logService.clearIndexedFile();

                const indexed = await logService.indexFile(file, (processed, total) => {
                    const percent = total > 0 ? Math.floor((processed / total) * 100) : 100;
                    logModel.statusMessage = `Indexando ${file.name}... ${percent}%`;
                });

                if (indexed.success) {
                    logModel.setFileLoaded(file.name, file.name, indexed.total_lines);
                } else {
                    await handleLoadError('index_file', indexed.error, file.name);
                }
            }
        };

        const clearFile = () => {
            logService.clearIndexedFile();
            logModel.clearFile();
        };

        // Copia el registro original desde memoria o el modo fragmentado.
        const copySelectedRow = async () => {
            const rowId = logModel.selectedRowId;

            if (rowId !== null) {
                const line = await logService.getLogLine(rowId);

                if (line) {
                    await navigator.clipboard.writeText(line);
                }
            }
        };

        // Copia la IP del registro seleccionado.
        const copySelectedIp = async () => {
            const rowId = logModel.selectedRowId;

            if (rowId !== null) {
                const line = await logService.getLogLine(rowId);
                const parts = line.split(' ');

                if (parts[0]) {
                    await navigator.clipboard.writeText(parts[0]);
                }
            }
        };

        // Muestra versión y ubicación exacta del log de diagnóstico.
        const showAbout = async () => {
            const diagnosticPath = await logService.getDiagnosticLogPath();

            alert(
                `HTTP Logs Viewer v0.1.0\n` +
                `Construido con Tauri v2 + Vue 3 (ESM) + Tailwind CSS\n\n` +
                `Log de diagnóstico:\n${diagnosticPath}`
            );
        };

        const toggleColumn = (key) => {
            logModel.toggleColumnVisibility(key);
        };

        return {
            columns: computed(() => logModel.columns),
            toggleColumn,
            triggerOpenDialog,
            handleFileChange,
            clearFile,
            copySelectedRow,
            copySelectedIp,
            showAbout,
        };
    },
};
