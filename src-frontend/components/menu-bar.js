/**
 * Componente Vue: Barra de Menús Superior.
 * Proporciona opciones clásicas de escritorio: Archivo, Editar, Ver y Ayuda.
 * Respeta la directriz de retorno único.
 */
import { computed } from '../libs/vue.esm-browser.js';
import { logModel } from '../core/log-model.js';
import { logService } from '../core/log-service.js';

export const MenuBarComponent = {
    template: '#tmpl-menu-bar',
    setup() {
        // Dispara el diálogo nativo de selección de archivos
        const triggerOpenDialog = () => {
            const input = document.querySelector('input[type="file"]');
            
            if (input) {
                input.click();
            }
        };

        // Procesa la selección de archivo y extrae las líneas
        const handleFileChange = (e) => {
            const file = e.target.files[0];

            if (file) {
                logModel.isLoading = true;
                logModel.statusMessage = `Cargando ${file.name}...`;

                const reader = new FileReader();
                reader.onload = (event) => {
                    const text = event.target.result;
                    const lines = logService.parseTextContentLocally(text);
                    logModel.setFileLoaded(file.name, file.name, lines.length, lines);
                };
                reader.readAsText(file);
            }
        };

        // Restablece el visor a estado inicial sin archivo
        const clearFile = () => {
            logModel.clearFile();
        };

        // Copia el registro de log completo al portapapeles
        const copySelectedRow = () => {
            const rowId = logModel.selectedRowId;

            if (rowId !== null && logModel.rawLines[rowId]) {
                navigator.clipboard.writeText(logModel.rawLines[rowId]);
            }
        };

        // Copia únicamente la dirección IP al portapapeles
        const copySelectedIp = () => {
            const rowId = logModel.selectedRowId;

            if (rowId !== null && logModel.rawLines[rowId]) {
                const line = logModel.rawLines[rowId];
                const parts = line.split(' ');

                if (parts[0]) {
                    navigator.clipboard.writeText(parts[0]);
                }
            }
        };

        // Ventana modal de información general
        const showAbout = () => {
            alert('HTTP Logs Viewer v0.1.0\nConstruido con Tauri v2 + Vue 3 (ESM) + Tailwind CSS');
        };

        // Alterna la visibilidad de una columna directamente desde el submenú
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
