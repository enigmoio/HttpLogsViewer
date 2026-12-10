/**
 * Modelo de datos reactivo central (Model en MVVM).
 * Gestiona el estado observable del log, filtros y visualización mediante Vue 3 reactive.
 * Respeta la directriz de retorno único y 4 espacios de indentación.
 */
import { reactive } from '../libs/vue.esm-browser.js';

export const logModel = reactive({
    // Metadatos del archivo abierto
    filePath: null,
    fileName: 'Sin archivo cargado',
    totalLines: 0,

    // Fila seleccionada en la vista
    selectedRowId: null,

    // Criterios de filtrado activos
    filters: {
        status: 'ALL',
        ip: '',
        request: '',
        userAgent: '',
        referer: '',
    },

    // Columnas visibles en la tabla de logs
    columns: {
        lineNum: false,
        ip: true,
        datetime: true,
        status: true,
        size: true,
        geo: true,
        request: true,
        referer: true,
        userAgent: true,
    },

    // Estado del diálogo de Preferencias / Opciones
    showPreferencesModal: false,
    preferencesActiveTab: 'columns',

    // Preferencias y visualización
    showLineNumbers: false,
    isLoading: false,
    statusMessage: 'Listo',

    // Actualiza metadatos al cargar un nuevo archivo
    setFileLoaded(path, name, totalLines) {
        this.filePath = path;
        this.fileName = name;
        this.totalLines = totalLines;
        this.selectedRowId = null;
        this.isLoading = false;
        this.statusMessage = `Cargado: ${name} (${totalLines.toLocaleString()} registros)`;
    },

    // Restablece el modelo a su estado inicial sin archivo
    clearFile() {
        this.filePath = null;
        this.fileName = 'Sin archivo cargado';
        this.totalLines = 0;
        this.selectedRowId = null;
        this.isLoading = false;
        this.statusMessage = 'Archivo cerrado';
    },

    // Conserva el fallo visible y restablece el indicador de carga.
    setLoadError(message) {
        this.isLoading = false;
        this.statusMessage = `Error: ${message}`;
    },

    // Aplica o modifica filtros de búsqueda
    setFilters(newFilters) {
        if (newFilters) {
            this.filters = {
                ...this.filters,
                ...newFilters,
            };
        }
    },

    // Asigna el identificador de la fila activa
    setSelectedRow(rowId) {
        this.selectedRowId = rowId;
    },

    // Alterna la visualización de los números de línea
    toggleLineNumbers() {
        this.showLineNumbers = !this.showLineNumbers;
        this.columns.lineNum = this.showLineNumbers;
    },

    // Abre el diálogo modal de preferencias
    openPreferences(tab = 'columns') {
        this.preferencesActiveTab = tab;
        this.showPreferencesModal = true;
    },

    // Cierra el diálogo modal de preferencias
    closePreferences() {
        this.showPreferencesModal = false;
    },

    // Modifica o alterna la visibilidad de una columna
    toggleColumnVisibility(columnKey) {
        if (columnKey in this.columns) {
            this.columns[columnKey] = !this.columns[columnKey];
            if (columnKey === 'lineNum') {
                this.showLineNumbers = this.columns.lineNum;
            }
        }
    },

    // Modifica la visibilidad de una columna
    setColumnVisibility(columnKey, isVisible) {
        if (columnKey in this.columns) {
            this.columns[columnKey] = isVisible;
            if (columnKey === 'lineNum') {
                this.showLineNumbers = isVisible;
            }
        }
    },

    // Restablece las columnas a los valores predeterminados
    resetColumnsToDefault() {
        this.columns = {
            lineNum: false,
            ip: true,
            datetime: true,
            status: true,
            size: true,
            geo: true,
            request: true,
            referer: true,
            userAgent: true,
        };
        this.showLineNumbers = false;
    },
});
