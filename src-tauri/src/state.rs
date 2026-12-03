use std::sync::{Arc, Mutex};

// Estado en memoria: almacena la ruta del archivo abierto y el offset en bytes de cada línea
// Permite acceso aleatorio O(1) a cualquier línea sin cargar archivos gigantes en memoria
#[derive(Default)]
pub struct AppLogState {
    pub file_path: Option<String>,
    pub line_offsets: Vec<u64>,
}

// Estado global de la aplicación gestionado por Tauri, envuelto en un Mutex para concurrencia segura
pub struct AppState {
    pub log_state: Mutex<AppLogState>,
    pub geoip_reader: Option<Arc<maxminddb::Reader<Vec<u8>>>>,
}
