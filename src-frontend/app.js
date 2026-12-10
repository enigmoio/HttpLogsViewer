/**
 * Inicializador principal de Vue 3 (ES Modules en Navegador).
 * Carga los templates HTML modularizados por componente y monta la aplicación.
 */
import { createApp } from './libs/vue.esm-browser.js';
import { MenuBarComponent } from './components/menu-bar.js';
import { ToolBarComponent } from './components/tool-bar.js';
import { LogTableComponent } from './components/log-table.js';
import { logService } from './core/log-service.js';

// Carga asíncrona de plantillas HTML externas e inicialización de Vue
async function initApp() {
    // Definición de plantillas a inyectar en el DOM
    const componentTemplates = [
        { id: 'tmpl-menu-bar', url: './components/menu-bar.html' },
        { id: 'tmpl-tool-bar', url: './components/tool-bar.html' },
        { id: 'tmpl-log-table', url: './components/log-table.html' },
    ];

    try {
        const container = document.createElement('div');
        container.id = 'templates-container';

        // Descarga e inserción de cada template de componente
        for (let i = 0; i < componentTemplates.length; i += 1) {
            const item = componentTemplates[i];
            const resp = await fetch(item.url);
            if (resp.ok) {
                const html = await resp.text();
                const tpl = document.createElement('template');
                tpl.id = item.id;
                tpl.innerHTML = html;
                container.appendChild(tpl);
            }
        }

        document.body.appendChild(container);
    } catch (err) {
        console.error('Error cargando templates HTML de componentes:', err);
    }

    // Instanciación y registro de componentes raíz
    const app = createApp({
        components: {
            MenuBar: MenuBarComponent,
            ToolBar: ToolBarComponent,
            LogTable: LogTableComponent,
        },
    });

    // Montaje en el contenedor principal
    app.mount('#app');
}

// Inicialización al cargar el DOM completo
window.addEventListener('DOMContentLoaded', () => {
    initApp();
});

window.addEventListener('error', (event) => {
    logService.reportError('window.error', event.error || event.message);
});

window.addEventListener('unhandledrejection', (event) => {
    logService.reportError('unhandledrejection', event.reason);
});
