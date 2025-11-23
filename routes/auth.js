const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../database/config');

const JWT_SECRET = process.env.JWT_SECRET || 'sasinka_reciclados_secret_key_2024';

// ✅ MIDDLEWARE de autenticación (para usar en otras rutas)
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ 
            success: false, 
            error: 'Token de acceso requerido' 
        });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ 
                success: false, 
                error: 'Token inválido o expirado' 
            });
        }
        req.user = user;
        next();
    });
};

// ✅ Ruta de login (ACTUALIZADA con JWT)
router.post('/login', async (req, res) => {
    const { username, password } = req.body;
    
    if (!username || !password) {
        return res.status(400).json({ 
            success: false, 
            error: 'Usuario y contraseña son requeridos' 
        });
    }
    
    try {
        // Buscar usuario en PostgreSQL
        const result = await pool.query(
            'SELECT * FROM usuarios WHERE username = $1 AND activo = true',
            [username]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({ 
                success: false, 
                error: 'Usuario o contraseña incorrectos' 
            });
        }

        const user = result.rows[0];

        // Verificar contraseña
        const isValidPassword = await bcrypt.compare(password, user.password_hash);
        
        if (!isValidPassword) {
            return res.status(401).json({ 
                success: false, 
                error: 'Usuario o contraseña incorrectos' 
            });
        }

        // ✅ GENERAR TOKEN JWT (en lugar de sesión)
        const token = jwt.sign(
            { 
                id: user.id, 
                username: user.username,
                nombre: user.nombre_completo,
                rol: user.rol
            },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({ 
            success: true, 
            user: {
                id: user.id,
                username: user.username,
                nombre: user.nombre_completo,
                rol: user.rol
            },
            token: token // ✅ Agregar token a la respuesta
        });
        
    } catch (error) {
        console.error('Error en login:', error);
        res.status(500).json({ 
            success: false, 
            error: 'Error del servidor' 
        });
    }
});

// ✅ Ruta para crear nuevo usuario (ACTUALIZADA)
router.post('/crear-usuario', async (req, res) => {
    const { username, password, nombreCompleto, rol } = req.body;
    
    if (!username || !password || !nombreCompleto) {
        return res.status(400).json({ 
            success: false, 
            error: 'Usuario, contraseña y nombre son requeridos' 
        });
    }
    
    if (password.length < 4) {
        return res.status(400).json({ 
            success: false, 
            error: 'La contraseña debe tener al menos 4 caracteres' 
        });
    }
    
    try {
        // Verificar si el usuario ya existe
        const userExists = await pool.query(
            'SELECT id FROM usuarios WHERE username = $1',
            [username]
        );

        if (userExists.rows.length > 0) {
            return res.status(400).json({ 
                success: false, 
                error: 'El usuario ya existe' 
            });
        }

        // Hashear contraseña
        const saltRounds = 10;
        const passwordHash = await bcrypt.hash(password, saltRounds);

        // Insertar nuevo usuario
        const result = await pool.query(
            `INSERT INTO usuarios (username, password_hash, nombre_completo, rol) 
             VALUES ($1, $2, $3, $4) RETURNING id, username, nombre_completo, rol`,
            [username, passwordHash, nombreCompleto, rol || 'usuario']
        );

        res.json({ 
            success: true, 
            message: 'Usuario creado exitosamente',
            id: result.rows[0].id,
            user: result.rows[0]
        });
        
    } catch (error) {
        console.error('Error creando usuario:', error);
        res.status(500).json({ 
            success: false, 
            error: 'Error del servidor' 
        });
    }
});

// ✅ Ruta de logout (SIMPLIFICADA - el frontend elimina el token)
router.post('/logout', (req, res) => {
    // Con JWT, el logout es del lado del cliente (eliminar el token)
    res.json({ 
        success: true, 
        message: 'Sesión cerrada exitosamente' 
    });
});

// ✅ Verificar autenticación (ACTUALIZADA para JWT)
router.get('/check', authenticateToken, (req, res) => {
    // Si pasa el middleware authenticateToken, el usuario está autenticado
    res.json({ 
        authenticated: true, 
        user: req.user 
    });
});

// ✅ Ruta para verificar token específicamente
router.get('/verify-token', authenticateToken, (req, res) => {
    res.json({ 
        valid: true, 
        user: req.user 
    });
});

module.exports = router;
// ✅ EXPORTAR el middleware para usarlo en otras rutas
module.exports.authenticateToken = authenticateToken;