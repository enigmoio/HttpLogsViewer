use crate::models::{IndexResult, LogRow, LogsChunkResult};
use crate::parser::{parse_log_line, LOG_REGEX_PATTERN};
use crate::state::AppState;
use regex::Regex;
use std::fs::File;
use std::io::{BufRead, BufReader, Seek, SeekFrom};
use tauri::State;

// Indexa los offsets de byte de cada salto de línea de un archivo en disco.
// Esto permite que archivos gigantes de gigabytes no se carguen en RAM de golpe:
// solo guardamos en memoria un array de enteros u64 (las posiciones del puntero de archivo).
#[tauri::command]
pub fn open_and_index_file(file_path: String, state: State<'_, AppState>) -> IndexResult {
    let mut result = IndexResult {
        success: false,
        total_lines: 0,
        file_path: file_path.clone(),
        error: None,
    };

    let file_res = File::open(&file_path);

    if let Ok(file) = file_res {
        let mut reader = BufReader::new(file);
        let mut offsets: Vec<u64> = Vec::new();
        let mut current_offset: u64 = 0;
        let mut line_buffer = String::new();

        // Recorre el archivo midiendo cuántos bytes ocupa cada línea para guardar el puntero de inicio
        loop {
            let read_bytes = reader.read_line(&mut line_buffer);

            match read_bytes {
                Ok(0) => break, // Fin de archivo (EOF)
                Ok(bytes) => {
                    offsets.push(current_offset);
                    current_offset += bytes as u64;
                    line_buffer.clear();
                }
                Err(e) => {
                    result.error = Some(e.to_string());
                    break;
                }
            }
        }

        // Si se indexó sin errores, guarda el array de posiciones en el estado compartido
        if result.error.is_none() {
            result.total_lines = offsets.len();
            result.success = true;

            if let Ok(mut lock) = state.log_state.lock() {
                lock.file_path = Some(file_path);
                lock.line_offsets = offsets;
            } else {
                result.success = false;
                result.error = Some("No se pudo obtener el bloqueo del estado".to_string());
            }
        }
    } else if let Err(e) = file_res {
        result.error = Some(e.to_string());
    }

    result
}

// Lee y parsea bajo demanda un rango de filas usando Seek directo al offset.
// En lugar de leer desde la línea 1, salta instantáneamente (fseek) a la posición en disco.
#[tauri::command]
pub fn get_log_lines(
    start_line: usize,
    count: usize,
    state: State<'_, AppState>,
) -> LogsChunkResult {
    let mut result = LogsChunkResult {
        rows: Vec::new(),
        total: 0,
    };

    let log_regex = Regex::new(LOG_REGEX_PATTERN);

    if let Ok(regex) = log_regex {
        if let Ok(lock) = state.log_state.lock() {
            result.total = lock.line_offsets.len();

            let has_file = lock.file_path.is_some();
            let is_in_range = start_line < lock.line_offsets.len();

            if has_file && is_in_range {
                let path = lock.file_path.as_ref().unwrap();
                if let Ok(file) = File::open(path) {
                    let mut reader = BufReader::new(file);
                    let start_offset = lock.line_offsets[start_line];
                    let seek_ok = reader.seek(SeekFrom::Start(start_offset)).is_ok();

                    if seek_ok {
                        let end_line = (start_line + count).min(lock.line_offsets.len());
                        let mut rows = Vec::with_capacity(end_line - start_line);
                        let mut line_buf = String::new();

                        // Lee únicamente el lote visible (ej. 40 líneas) y las parsea
                        for idx in start_line..end_line {
                            line_buf.clear();
                            if reader.read_line(&mut line_buf).unwrap_or(0) > 0 {
                                let trimmed = line_buf.trim_end_matches(&['\r', '\n'][..]);
                                let parsed = parse_log_line(
                                    trimmed,
                                    idx,
                                    &regex,
                                    state.geoip_reader.as_ref(),
                                );
                                rows.push(parsed);
                            }
                        }
                        result.rows = rows;
                    }
                }
            }
        }
    }

    result
}

// Parsea un lote de líneas provisto como cadenas en memoria desde el frontend
#[tauri::command]
pub fn parse_log_content_batch(
    lines: Vec<String>,
    start_index: usize,
    state: State<'_, AppState>,
) -> Vec<LogRow> {
    let mut output: Vec<LogRow> = Vec::with_capacity(lines.len());
    let log_regex = Regex::new(LOG_REGEX_PATTERN);

    if let Ok(regex) = log_regex {
        for (i, line) in lines.iter().enumerate() {
            let parsed = parse_log_line(line, start_index + i, &regex, state.geoip_reader.as_ref());
            output.push(parsed);
        }
    }

    output
}
