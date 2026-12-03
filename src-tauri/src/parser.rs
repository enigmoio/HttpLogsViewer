use crate::geoip::lookup_country_code;
use crate::models::LogRow;
use regex::Regex;
use std::sync::Arc;

// Expresión regular estándar para Common Log Format (CLF) y Combined Log Format
pub const LOG_REGEX_PATTERN: &str = r#"^(?P<ip>\S+)\s+\S+\s+\S+\s+\[(?P<time>[^\]]+)\]\s+"(?P<req>[^"]*)"\s+(?P<status>\d{3})\s+(?P<size>\S+)(?:\s+"(?P<referer>[^"]*)"\s+"(?P<ua>[^"]*)")?"#;

// Parsea una línea cruda mediante expresión regular (CLF / Combined Log Format)
pub fn parse_log_line(
    line: &str,
    line_idx: usize,
    regex: &Regex,
    geoip_reader: Option<&Arc<maxminddb::Reader<Vec<u8>>>>,
) -> LogRow {
    // Fila por defecto con campos limpios en caso de fallo de coincidencia
    let mut row = LogRow {
        id: line_idx,
        ip: "-".to_string(),
        datetime: "-".to_string(),
        request: line.to_string(),
        status: 0,
        size: 0,
        country: "-".to_string(),
        referer: "-".to_string(),
        user_agent: "-".to_string(),
    };

    // Extrae los grupos capturados por nombre (?P<nombre>...)
    if let Some(caps) = regex.captures(line) {
        let ip_val = caps.name("ip").map_or("-", |m| m.as_str()).to_string();

        row.country = lookup_country_code(&ip_val, geoip_reader);
        row.ip = ip_val;
        row.datetime = caps.name("time").map_or("-", |m| m.as_str()).to_string();
        row.request = caps.name("req").map_or("-", |m| m.as_str()).to_string();
        // Parsea el status a entero u16
        row.status = caps
            .name("status")
            .and_then(|m| m.as_str().parse::<u16>().ok())
            .unwrap_or(0);
        // Parsea el tamaño en bytes a u64
        row.size = caps
            .name("size")
            .and_then(|m| m.as_str().parse::<u64>().ok())
            .unwrap_or(0);

        // Campos opcionales del formato Combined
        if let Some(r) = caps.name("referer") {
            row.referer = r.as_str().to_string();
        }
        if let Some(ua) = caps.name("ua") {
            row.user_agent = ua.as_str().to_string();
        }
    }

    row
}
