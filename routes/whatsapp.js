// routes/whatsapp.js - VERSIÓN COMPLETAMENTE CORREGIDA
const express = require('express');
const pool = require('../database/config');
const router = express.Router();

// POST - Generar y enviar lista específica de precios por WhatsApp
router.post('/enviar-lista-precios', async (req, res) => {
    try {
        const { telefono } = req.body;

        console.log(`📱 Solicitando envío de lista específica a: ${telefono}`);

        // Validar número de teléfono
        if (!telefono || !/^\d{10,15}$/.test(telefono)) {
            return res.status(400).json({
                error: 'Número de WhatsApp inválido. Debe contener solo números (10-15 dígitos)'
            });
        }

        // Obtener todos los materiales con precios actuales
        const result = await pool.query(`
            SELECT * FROM vista_materiales_precios 
            ORDER BY nombre
        `);

        console.log(`📊 Obtenidos ${result.rows.length} materiales de la base de datos`);

        // ===== FILTRAR SOLO LOS MATERIALES DE TU IMAGEN =====
        const materialesEspecificos = [
            'Aluminio', 'Bateria', 'Bateria Moto', 'Bocha', 
            'Bronce', 'Carton', 'Cobre', 'Hierro', 'Plomo', 'Radiador'
        ];

        let materialesFiltrados = [];

        // Buscar cada material específico en la base de datos
        materialesEspecificos.forEach(materialBuscado => {
            const materialEncontrado = result.rows.find(item => 
                item.nombre.toLowerCase().includes(materialBuscado.toLowerCase())
            );

            if (materialEncontrado) {
                materialesFiltrados.push({
                    nombre: materialBuscado,
                    precio: materialEncontrado.precio_actual,
                    unidad: materialEncontrado.unidad_medida
                });
                
            } else {
                console.log(`⚠️ Material no encontrado: ${materialBuscado}`);
            }
        });

        console.log(`✅ Materiales filtrados: ${materialesFiltrados.length}`);

        // ===== CREAR MENSAJE DE WHATSAPP =====
        let mensaje = `*LISTA DE PRECIOS ACTUALIZADA*\n`;
        mensaje += `*SASINKA RECICLADOS*\n\n`;

        // Agrupar por tipo de material
        mensaje += `*METALES*\n`;

        const metalesNoFerrosos = materialesFiltrados.filter(m => 
            ['Aluminio', 'Cobre', 'Bronce', 'Plomo'].includes(m.nombre)
        );
        metalesNoFerrosos.forEach(material => {
            mensaje += `• ${material.nombre}: $${parseFloat(material.precio).toLocaleString('es-ES')}\n`;
        });

        mensaje += `\n*BATERIAS*\n`;
        const baterias = materialesFiltrados.filter(m => 
            m.nombre.includes('Bateria')
        );
        baterias.forEach(material => {
            mensaje += `• ${material.nombre}: $${parseFloat(material.precio).toLocaleString('es-ES')}\n`;
        });

        mensaje += `\n*OTROS MATERIALES*\n`;
        const otros = materialesFiltrados.filter(m => 
            !['Aluminio', 'Cobre', 'Bronce', 'Plomo'].includes(m.nombre) && 
            !m.nombre.includes('Bateria')
        );
        otros.forEach(material => {
            mensaje += `• ${material.nombre}: $${parseFloat(material.precio).toLocaleString('es-ES')}\n`;
        });

        mensaje += `\nSanta María de Punilla, Córdoba\n`;
        mensaje += `Consultas: +54 9 3541682310\n\n`;
        mensaje += `¡Gracias por confiar en nosotros!`;

        console.log('📝 Mensaje generado para WhatsApp:');
        console.log(mensaje);

        // Crear URL de WhatsApp
        const mensajeCodificado = encodeURIComponent(mensaje);
        const whatsappUrl = `https://wa.me/${telefono}?text=${mensajeCodificado}`;

        res.json({
            success: true,
            message: 'Lista de precios específica generada exitosamente',
            data: {
                telefono: telefono,
                materialesCount: materialesFiltrados.length,
                whatsappUrl: whatsappUrl,
                mensajePreview: mensaje, 
                materialesEnviados: materialesFiltrados
            }
        });

    } catch (error) {
        console.error('❌ Error al generar lista específica para WhatsApp:', error);
        res.status(500).json({
            error: 'Error interno del servidor al generar la lista de precios'
        });
    }
});

module.exports = router;