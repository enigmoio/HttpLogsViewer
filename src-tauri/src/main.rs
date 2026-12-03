#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

// Punto de entrada de la aplicación de escritorio
fn main() {
    // Inicia el runtime principal de Tauri
    log_viewer_lib::run();
}
