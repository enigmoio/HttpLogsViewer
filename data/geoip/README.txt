Coloca en este directorio tu base de datos MaxMind (.mmdb) descargada con una cuenta y licencia válidas.

Ejemplo recomendado:
data/geoip/GeoLite2-Country.mmdb

Copia .env.example como .env en la raíz y configura la ruta exacta:
GEOIP_DB_PATH=data/geoip/GeoLite2-Country.mmdb

La aplicación solo usa la ruta indicada por GEOIP_DB_PATH; no busca automáticamente otros ficheros o nombres.
Si falta el archivo, la configuración es inválida o no existe un país para la IP, la columna Geo muestra "-".

Los archivos .mmdb están excluidos de Git y no deben publicarse en el repositorio.
