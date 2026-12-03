use maxminddb::geoip2;
use std::net::IpAddr;
use std::path::Path;
use std::sync::Arc;

// Inicializa el lector de base de datos MaxMind GeoIP desde la ruta configurada en GEOIP_DB_PATH
pub fn init_geoip_reader() -> Option<Arc<maxminddb::Reader<Vec<u8>>>> {
    let _ = dotenvy::dotenv();
    let mut reader_arc: Option<Arc<maxminddb::Reader<Vec<u8>>>> = None;

    if let Ok(db_path) = std::env::var("GEOIP_DB_PATH") {
        let path = Path::new(&db_path);
        if path.exists() {
            if let Ok(reader) = maxminddb::Reader::open_readfile(path) {
                reader_arc = Some(Arc::new(reader));
            }
        }
    }

    reader_arc
}

// Resuelve el código ISO de 2 letras de un país dada una dirección IP utilizando la base de datos MaxMind
pub fn lookup_country_code(
    ip_str: &str,
    geoip_reader: Option<&Arc<maxminddb::Reader<Vec<u8>>>>,
) -> String {
    let mut country_code = "-".to_string();

    if let Some(reader) = geoip_reader {
        if let Ok(ip_addr) = ip_str.parse::<IpAddr>() {
            let lookup_res = reader.lookup::<geoip2::Country>(ip_addr);
            if let Ok(country) = lookup_res {
                if let Some(iso) = country.country.and_then(|c| c.iso_code) {
                    country_code = iso.to_string();
                }
            }
        }
    }

    country_code
}
