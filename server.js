// server.js - CON AUTENTICACIÓN (VERSIÓN CORREGIDA)
const express = require('express');
const path = require('path');
const cors = require('cors');
require('dotenv').config();

// Importar rutas
const materialesRoutes = require('./routes/materiales');
const pedidosRoutes = require('./routes/pedidos');
const authRoutes = require('./routes/auth');
const whatsappRoutes = require('./routes/whatsapp'); // ✅ AGREGAR ESTA LÍNEA

// Importar middleware de autenticación
const { authenticateToken } = require('./routes/auth');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// ✅ RUTAS PÚBLICAS (sin autenticación)
app.use('/auth', authRoutes);

// Servir el login (público)
app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

// ✅ RUTAS PROTEGIDAS (requieren autenticación)
app.use('/api/pedidos', authenticateToken, pedidosRoutes);
app.use('/api/materiales', authenticateToken, materialesRoutes);
app.use('/api/whatsapp', authenticateToken, whatsappRoutes); // ✅ NUEVA RUTA WHATSAPP  

// ✅ Ruta principal - redirige al login
app.get('/', (req, res) => {
    res.redirect('/login');
});

// ✅ Ruta de la aplicación principal (PROTEGIDA)
app.get('/app', authenticateToken, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ✅ Ruta para verificar autenticación (NUEVA - PROTEGIDA)
app.get('/verify-auth', authenticateToken, (req, res) => {
    res.json({ 
        authenticated: true, 
        user: req.user 
    });
});

// ✅ Ruta de salud de la API (NUEVA - PÚBLICA)
app.get('/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        message: 'SASINKA RECICLADOS API funcionando',
        timestamp: new Date().toISOString()
    });
});

// Manejar rutas no encontradas
app.use((req, res) => {
    res.status(404).json({ error: 'Ruta no encontrada' });
});

// Manejo de errores global
app.use((error, req, res, next) => {
    console.error('Error del servidor:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
});

// Iniciar servidor
app.listen(PORT, () => {
    console.log(`🚀 Servidor corriendo en: http://localhost:${PORT}`);
    console.log(`📱 Login: http://localhost:${PORT}/login`);
    console.log(`🔐 App principal: http://localhost:${PORT}/app`);
    console.log(`📊 API disponible en: http://localhost:${PORT}/api`);
    console.log(`❤️  Health check: http://localhost:${PORT}/health`);
});