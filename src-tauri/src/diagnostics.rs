use std::fs::{create_dir_all, OpenOptions};
use std::io::Write;
use std::path::PathBuf;
use std::time::SystemTime;
use tauri::{AppHandle, Manager, Runtime};

// Usa el directorio de logs gestionado por Tauri para cada sistema operativo.
pub fn diagnostic_log_path<R: Runtime>(app: &AppHandle<R>) -> Result<PathBuf, String> {
    app.path()
        .app_log_dir()
        .map(|directory| directory.join("app.log"))
        .map_err(|error| format!("No se pudo resolver el directorio de logs: {}", error))
}

// Registra fallos de Rust y del frontend con una marca de tiempo.
pub fn write_diagnostic<R: Runtime>(app: &AppHandle<R>, level: &str, context: &str, message: &str) -> Result<String, String> {
    let path_result = diagnostic_log_path(app);
    let path = path_result?;
    let parent = path.parent();
    let mut result = Ok(path.to_string_lossy().into_owned());

    if let Some(directory) = parent {
        if create_dir_all(directory).is_ok() {
            let open_result = OpenOptions::new().create(true).append(true).open(&path);

            if let Ok(mut file) = open_result {
                let timestamp = SystemTime::now()
                    .duration_since(SystemTime::UNIX_EPOCH)
                    .map(|duration| duration.as_secs())
                    .unwrap_or(0);
                let line = format!(
                    "[{}] [{}] [{}] {}\n",
                    timestamp,
                    level,
                    context,
                    message.replace('\n', " ")
                );

                if let Err(error) = file.write_all(line.as_bytes()) {
                    result = Err(format!(
                        "No se pudo escribir el log de diagnóstico: {}",
                        error
                    ));
                }
            } else if let Err(error) = open_result {
                result = Err(format!("No se pudo abrir el log de diagnóstico: {}", error));
            }
        } else {
            result = Err("No se pudo crear el directorio del log de diagnóstico".to_string());
        }
    } else {
        result = Err("La ruta del log de diagnóstico no tiene directorio padre".to_string());
    }

    result
}

#[tauri::command]
pub fn get_diagnostic_log_path(app: AppHandle) -> Result<String, String> {
    diagnostic_log_path(&app).map(|path| path.to_string_lossy().into_owned())
}

#[tauri::command]
pub fn report_frontend_error(app: AppHandle, context: String, message: String) -> Result<String, String> {
    write_diagnostic(&app, "ERROR", &context, &message)
}
