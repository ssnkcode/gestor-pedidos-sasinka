// routes/materiales.js
const express = require('express');
const pool = require('../database/config');
const router = express.Router();

// GET - Obtener todos los materiales con precios actuales
router.get('/', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT * FROM vista_materiales_precios 
            ORDER BY categoria, nombre
        `);
        res.json(result.rows);
    } catch (error) {
        console.error('Error obteniendo materiales:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// PUT - Actualizar precio de un material
router.put('/:id/precio', async (req, res) => {
    const { id } = req.params;
    const { nuevo_precio } = req.body;

    try {
        await pool.query(
            'SELECT actualizar_precio_material($1, $2)',
            [id, nuevo_precio]
        );
        
        res.json({ 
            success: true, 
            message: `Precio del material actualizado a $${nuevo_precio}` 
        });
    } catch (error) {
        console.error('Error actualizando precio:', error);
        res.status(500).json({ error: 'Error actualizando precio' });
    }
});

// POST - Generar lista de precios en imagen JPG (FILTRADA)
router.post('/generar-lista-precios', async (req, res) => {
    try {
        const { materiales_nombres } = req.body;
        
        let result;
        
        // Si vienen materiales específicos, filtrar por nombres
        if (materiales_nombres && materiales_nombres.length > 0) {
            result = await pool.query(`
                SELECT * FROM vista_materiales_precios 
                WHERE nombre = ANY($1)
                ORDER BY nombre
            `, [materiales_nombres]);
        } else {
            // Si no vienen, traer todos
            result = await pool.query(`
                SELECT * FROM vista_materiales_precios 
                ORDER BY nombre
            `);
        }

        console.log(`📊 Generando lista con ${result.rows.length} materiales filtrados`);
        
        // Crear canvas para generar imagen
        const { createCanvas } = require('canvas');
        const canvas = createCanvas(600, 800);
        const ctx = canvas.getContext('2d');
        
        // Fondo blanco
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Título
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 24px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('LISTA DE PRECIOS', canvas.width / 2, 40);
        
        // Encabezados
        ctx.font = 'bold 18px Arial';
        ctx.textAlign = 'left';
        ctx.fillText('Material', 50, 80);
        ctx.textAlign = 'right';
        ctx.fillText('Precio', canvas.width - 50, 80);
        
        // Línea separadora
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(50, 90);
        ctx.lineTo(canvas.width - 50, 90);
        ctx.stroke();
        
        // Datos de materiales
        ctx.font = '16px Arial';
        ctx.textAlign = 'left';
        
        let yPos = 120;
        result.rows.forEach((item, index) => {
            // Alternar colores de fondo para las filas
            if (index % 2 === 0) {
                ctx.fillStyle = '#F0F0F0';
                ctx.fillRect(40, yPos - 15, canvas.width - 80, 25);
            }
            
            let materialNombre = item.nombre;

            // A LA MIERDA LOS NOMBRES LARGOS
            if (materialNombre.includes('Radiador')) {
                materialNombre = 'Radiador';
            }
            if (materialNombre.includes('Aluminio')) {
                materialNombre = 'Aluminio';
            }
            if (materialNombre.includes('Hierro')) {
                materialNombre = 'Hierro';
            }
            
            const precioActual = item.precio_actual;
            
            // Texto del material
            ctx.fillStyle = '#000000';
            ctx.fillText(materialNombre, 50, yPos);
            
            // Precio
            ctx.textAlign = 'right';
            ctx.fillText(`$${parseFloat(precioActual).toFixed(2)}`, canvas.width - 50, yPos);
            
            ctx.textAlign = 'left';
            yPos += 30;
        });
        
        // Configurar respuesta como imagen JPG
        res.setHeader('Content-Type', 'image/jpeg');
        res.setHeader('Content-Disposition', 'attachment; filename=lista_precios.jpg');
        
        // Enviar imagen
        const buffer = canvas.toBuffer('image/jpeg', { quality: 0.9 });
        res.send(buffer);
        
    } catch (error) {
        console.error('Error al generar lista de precios:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// GET - Generar lista de precios en imagen JPG (VERSIÓN ANTIGUA - mantener por compatibilidad)
router.get('/generar-lista-precios', async (req, res) => {
    try {
        // Obtener datos de materiales con precios actuales
        const result = await pool.query(`
            SELECT * FROM vista_materiales_precios 
            ORDER BY nombre
        `);
        
    } catch (error) {
        console.error('Error al generar lista de precios:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

module.exports = router;