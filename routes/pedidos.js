// routes/pedidos.js
const express = require('express');
const pool = require('../database/config');
const { authenticateToken } = require('./auth');
const router = express.Router();
router.use(authenticateToken);

// GET - Obtener todos los pedidos
router.get('/', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT * FROM vista_pedidos_completos 
            ORDER BY fecha_creacion DESC
        `);
        res.json(result.rows);
    } catch (error) {
        console.error('Error obteniendo pedidos:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// GET - Obtener detalles de un pedido específico
router.get('/:id', async (req, res) => {
    const { id } = req.params;
    
    try {
        const pedidoResult = await pool.query(
            'SELECT * FROM pedido WHERE id_pedido = $1',
            [id]
        );
        
        const materialesResult = await pool.query(`
            SELECT 
                m.nombre,
                m.unidad_medida,
                dp.cantidad,
                dp.precio_unitario,
                dp.subtotal,
                dp.comentarios, 
                CASE WHEN dp.cantidad IS NULL OR dp.cantidad = 0 THEN true ELSE false END as marcado_sin_cantidad
            FROM detalle_pedido dp
            JOIN material m ON dp.id_material = m.id_material
            WHERE dp.id_pedido = $1
        `, [id]);
        
        if (pedidoResult.rows.length === 0) {
            return res.status(404).json({ error: 'Pedido no encontrado' });
        }
        
        const pedido = {
            ...pedidoResult.rows[0],
            materiales: materialesResult.rows
        };
        
        res.json(pedido);
    } catch (error) {
        console.error('Error obteniendo pedido:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// POST - Crear nuevo pedido
router.post('/', async (req, res) => {
    const { 
        fecha_retiro, 
        nombre_persona, 
        telefono,  // ← ESTE FALTABA
        ciudad, 
        calle, 
        altura, 
        observaciones,
        materiales 
    } = req.body;

    console.log('📦 DATOS RECIBIDOS PARA NUEVO PEDIDO:', req.body);  // ← AGREGAR ESTO

    const client = await pool.connect();
    
    try {
        await client.query('BEGIN');
        
        // 1. Crear el pedido (AGREGAR TELEFONO)
        const pedidoResult = await client.query(
            `INSERT INTO pedido (fecha_retiro, nombre_persona, telefono, ciudad, calle, altura, observaciones) 
             VALUES ($1, $2, $3, $4, $5, $6, $7) 
             RETURNING id_pedido`,
            [fecha_retiro, nombre_persona, telefono, ciudad, calle, altura, observaciones]  // ← AGREGAR $3 y telefono
        );
        
        const idPedido = pedidoResult.rows[0].id_pedido;
        
        // 2. Agregar materiales al pedido CON COMENTARIOS
        for (const material of materiales) {
            await client.query(
                `INSERT INTO detalle_pedido (id_pedido, id_material, cantidad, precio_unitario, subtotal, comentarios) 
                VALUES ($1, $2, $3, 
                (SELECT precio FROM precio_material WHERE id_material = $2 ORDER BY fecha_actualizacion DESC LIMIT 1),
                $3 * (SELECT precio FROM precio_material WHERE id_material = $2 ORDER BY fecha_actualizacion DESC LIMIT 1), $4)`,
                [idPedido, material.id_material, material.cantidad || 0, material.comentarios || '']
            );
        }
        
        await client.query('COMMIT');
        
        res.json({ 
            success: true, 
            id_pedido: idPedido,
            message: `Pedido #${idPedido} creado exitosamente` 
        });
        
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('❌ ERROR DETALLADO creando pedido:', error);
        console.error('❌ STACK TRACE:', error.stack);
        res.status(500).json({ error: 'Error creando pedido: ' + error.message });
    } finally {
        client.release();
    }
});

// PUT - Marcar pedido como realizado
router.put('/:id/realizado', async (req, res) => {
    const { id } = req.params;
    const { realizado } = req.body;
    
    try {
        await pool.query(
            'UPDATE pedido SET estado = $1 WHERE id_pedido = $2',
            [realizado ? 'completado' : 'pendiente', id]
        );
        
        res.json({ 
            success: true, 
            message: `Pedido #${id} ${realizado ? 'marcado como realizado' : 'marcado como pendiente'}` 
        });
    } catch (error) {
        console.error('Error actualizando pedido:', error);
        res.status(500).json({ error: 'Error actualizando pedido' });
    }
});

// DELETE - Eliminar pedido
router.delete('/:id', async (req, res) => {
    const { id } = req.params;
    
    const client = await pool.connect();
    
    try {
        await client.query('BEGIN');
        
        // 1. Primero eliminar los materiales del pedido (detalle_pedido)
        await client.query('DELETE FROM detalle_pedido WHERE id_pedido = $1', [id]);
        
        // 2. Luego eliminar el pedido
        await client.query('DELETE FROM pedido WHERE id_pedido = $1', [id]);
        
        await client.query('COMMIT');
        
        res.json({ 
            success: true,
            message: 'Pedido eliminado correctamente' 
        });
        
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Error eliminando pedido:', error);
        res.status(500).json({ error: 'Error eliminando pedido' });
    } finally {
        client.release();
    }
});

module.exports = router;