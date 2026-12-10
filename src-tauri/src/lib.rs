pub mod commands;
pub mod diagnostics;
pub mod geoip;
pub mod models;
pub mod parser;
pub mod state;

use std::sync::Mutex;

// Configura plugins, estado y manejadores de comandos de Tauri
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let geoip_reader = geoip::init_geoip_reader();

    tauri::Builder::default()
        .manage(state::AppState {
            log_state: Mutex::new(state::AppLogState::default()),
            geoip_reader,
        })
        .invoke_handler(tauri::generate_handler![
            commands::open_and_index_file,
            commands::get_log_lines,
            commands::parse_log_content_batch,
            diagnostics::get_diagnostic_log_path,
            diagnostics::report_frontend_error
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
