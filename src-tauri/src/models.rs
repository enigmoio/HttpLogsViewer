use serde::{Deserialize, Serialize};

// Estructura de fila de log serializable enviada como JSON al frontend de Vue
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LogRow {
    pub id: usize,
    pub ip: String,
    pub datetime: String,
    pub request: String,
    pub status: u16,
    pub size: u64,
    pub country: String,
    pub referer: String,
    pub user_agent: String,
}

// Respuesta de indexación de archivo devuelta a Tauri
#[derive(Serialize)]
pub struct IndexResult {
    pub success: bool,
    pub total_lines: usize,
    pub file_path: String,
    pub error: Option<String>,
}

// Bloque de filas paginadas y conteo total devueltos al frontend
#[derive(Serialize)]
pub struct LogsChunkResult {
    pub rows: Vec<LogRow>,
    pub total: usize,
}
