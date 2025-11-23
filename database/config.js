// database/config.js
const { Pool } = require('pg');

// Configuración de la base de datos - AJUSTA ESTOS DATOS SEGÚN TU POSTGRESQL
const pool = new Pool({
    user: 'postgres',                    // Tu usuario de PostgreSQL
    host: 'localhost',                   // Tu host
    database: 'sasinka_metales1',      // Nombre de tu base de datos
    password: 'root',             // Tu contraseña de PostgreSQL
    port: 5434,                          // Puerto de PostgreSQL
    // CONFIGURACIÓN PARA MÚLTIPLES CONEXIONES:
    max: 20,                            // Máximo número de clientes en el pool
    idleTimeoutMillis: 30000,           // Tiempo máximo que un cliente puede estar idle
    connectionTimeoutMillis: 2000,      // Tiempo máximo para obtener conexión
    maxUses: 7500,                      // Máximo número de veces que se usa una conexión (previte memory leaks)
});

// Verificar conexión
pool.on('connect', () => {
    console.log('✅ Conectado a la base de datos PostgreSQL');
});

pool.on('error', (err) => {
    console.error('❌ Error de conexión a la base de datos:', err);
});

// EXPORTACIÓN:
module.exports = pool;