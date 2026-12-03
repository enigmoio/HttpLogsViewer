/**
 * Componente Vue: Barra de Filtros.
 * Permite filtrar en tiempo real por status, IP, URL/request, User Agent y Referer.
 * Sigue rigurosamente la regla del retorno único.
 */
import { ref } from '../libs/vue.esm-browser.js';
import { logModel } from '../core/log-model.js';

export const ToolBarComponent = {
    template: '#tmpl-tool-bar',
    setup() {
        // Estado reactivo de campos de filtro en formulario
        const localFilters = ref({
            status: 'ALL',
            ip: '',
            request: '',
            userAgent: '',
            referer: '',
        });

        // Envía los criterios de filtro al modelo central
        const applyFilters = () => {
            logModel.setFilters({
                status: localFilters.value.status,
                ip: localFilters.value.ip.trim(),
                request: localFilters.value.request.trim(),
                userAgent: localFilters.value.userAgent.trim(),
                referer: localFilters.value.referer.trim(),
            });
        };

        // Restablece todos los filtros a sus valores por defecto
        const resetFilters = () => {
            localFilters.value = {
                status: 'ALL',
                ip: '',
                request: '',
                userAgent: '',
                referer: '',
            };
            
            applyFilters();
        };

        return {
            localFilters,
            applyFilters,
            resetFilters,
        };
    },
};
