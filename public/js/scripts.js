// public/js/scripts.js - VERSIÓN CORREGIDA CON CERRAR SESIÓN

let materiales = [];
let pedidos = [];

// FUNCIÓN PARA CERRAR SESIÓN
function cerrarSesion() {
    if (confirm('¿Estás seguro de que quieres cerrar sesión?')) {
        // Limpiar localStorage
        localStorage.removeItem('authToken');
        localStorage.removeItem('user');
        
        // Redirigir al login
        window.location.href = '/login.html';
    }
}

// Inicializar la aplicación
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Iniciando Sistema Sasinka Reciclados...');
    
    // Verificar autenticación al cargar
    const token = localStorage.getItem('authToken');
    if (!token) {
        window.location.href = '/login.html';
        return;
    }
    
    inicializarNavegacion();
    cargarMaterialesDesdeAPI();
    cargarPedidosDesdeAPI();
    
    // Configurar eventos
    document.getElementById('form-pedido').addEventListener('submit', crearPedido);
    document.getElementById('btn-descargar-resumenes').addEventListener('click', descargarResumenesPendientes);
    
    // AGREGAR ESTA LÍNEA NUEVA SECTION WHATSAPP
    document.getElementById('btn-enviar-whatsapp').addEventListener('click', enviarResumenWhatsApp);

    // AGREGAR BOTÓN DE CERRAR SESIÓN
    const btnCerrarSesion = document.getElementById('btn-cerrar-sesion');
    if (btnCerrarSesion) {
        btnCerrarSesion.addEventListener('click', cerrarSesion);
    }

    // Configurar modal
    document.querySelector('.close-modal').addEventListener('click', cerrarModal);
    document.getElementById('modal-detalle-pedido').addEventListener('click', function(e) {
        if (e.target === this) cerrarModal();
    });
});

// ========== FUNCIONES DE API ==========

// Cargar materiales desde la API
async function cargarMaterialesDesdeAPI() {
    try {
        console.log('📦 Cargando materiales desde la API...');
        
        const response = await fetch('/api/materiales', {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            throw new Error(`Error HTTP: ${response.status}`);
        }
        
        materiales = await response.json();
        console.log(`✅ ${materiales.length} materiales cargados`);
        
        cargarMaterialesPedido();
        cargarPrecios();
        cargarInventario();
        
    } catch (error) {
        console.error('❌ Error cargando materiales:', error);
        mostrarAlerta('Error al cargar los materiales desde el servidor', 'error');
    }
}

async function cargarPedidosDesdeAPI() {
    try {
        console.log('📋 Cargando pedidos desde la API...');
        const response = await fetch('/api/pedidos', {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            throw new Error(`Error HTTP: ${response.status}`);
        }
        
        const data = await response.json();
        pedidos = Array.isArray(data) ? data : [];
        
        // ⭐⭐ DEBUG PARA VER LOS TELÉFONOS ⭐⭐
        console.log('🔍 DEBUG - Pedidos cargados:', pedidos);
        console.log('📞 INFORMACIÓN DE TELÉFONOS:');
        pedidos.forEach(pedido => {
            console.log(`Pedido #${pedido.id_pedido}:`, {
                telefono: pedido.telefono,
                nombre: pedido.nombre_persona,
                telefonoTipo: typeof pedido.telefono,
                telefonoEsNull: pedido.telefono === null,
                telefonoEsUndefined: pedido.telefono === undefined,
                telefonoEsStringNull: pedido.telefono === 'null',
                telefonoVacio: pedido.telefono === '',
                telefonoTrimVacio: pedido.telefono ? pedido.telefono.trim() === '' : 'n/a'
            });
        });
        
        console.log(`✅ ${pedidos.length} pedidos cargados`);
        
        // ⭐⭐ CARGAR MATERIALES PARA CADA PEDIDO ⭐⭐
        for (let pedido of pedidos) {
            try {
                const detalleResponse = await fetch(`/api/pedidos/${pedido.id_pedido}`, {
                    headers: {
                        'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
                        'Content-Type': 'application/json'
                    }
                });
                if (detalleResponse.ok) {
                    const detalle = await detalleResponse.json();
                    pedido.materiales = detalle.materiales || [];
                    console.log(`📦 Pedido #${pedido.id_pedido}: ${pedido.materiales.length} materiales cargados`);
                }
            } catch (error) {
                console.error(`Error cargando materiales del pedido ${pedido.id_pedido}:`, error);
                pedido.materiales = [];
            }
        }
        
        cargarPedidos();
        
    } catch (error) {
        console.error('❌ Error cargando pedidos:', error);
        mostrarAlerta('Error al cargar los pedidos desde el servidor', 'error');
    }
}

async function crearPedido(e) {
    e.preventDefault();
    
    console.log('🔍 DEBUG: Iniciando creación de pedido...');
    
    // Recoger datos del formulario
    const nombrePersona = document.getElementById('nombre-persona').value;
    const telefono = document.getElementById('telefono').value;
    const fechaRetiro = document.getElementById('fecha-retiro').value;
    const ciudad = document.getElementById('ciudad').value;
    const calle = document.getElementById('calle').value;
    const altura = document.getElementById('altura').value;
    const observaciones = document.getElementById('observaciones').value;
    
    console.log('🔍 DEBUG: Datos del formulario:', {
        nombrePersona, telefono, fechaRetiro, ciudad, calle, altura, observaciones
    });
    
    // Recoger materiales seleccionados
    const materialesPedido = [];
    
    materiales.forEach(material => {
        const cantidadInput = document.getElementById(`cantidad-${material.id_material}`);
        const checkboxVisto = document.getElementById(`visto-${material.id_material}`);
        const cantidad = parseFloat(cantidadInput.value);
        const marcadoSinCantidad = checkboxVisto.checked;
        
        if ((cantidad && cantidad > 0) || marcadoSinCantidad) {
            materialesPedido.push({
                id_material: material.id_material,
                cantidad: cantidad || 0,
                marcado_sin_cantidad: marcadoSinCantidad,
                comentarios: document.getElementById(`comentarios-${material.id_material}`).value || ''
            });
        }
    });

    console.log('🔍 DEBUG: Materiales seleccionados:', materialesPedido);
    
    // Validar que se haya seleccionado al menos un material
    if (materialesPedido.length === 0) {
        mostrarAlerta('Por favor, selecciona al menos un material', 'error');
        return;
    }
    
    try {
        console.log('🆕 Enviando nuevo pedido a la API...');
        
        // CREAR EL OBJETO pedidoData QUE FALTA
        const pedidoData = {
            fecha_retiro: fechaRetiro || null,
            nombre_persona: nombrePersona || null,
            telefono: telefono || null,
            ciudad: ciudad || null,
            calle: calle || null,
            altura: altura || null,
            observaciones: observaciones || null,
            materiales: materialesPedido
        };
        
        console.log('🔍 DEBUG: Datos a enviar al servidor:', pedidoData);
        
        const response = await fetch('/api/pedidos', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(pedidoData)
        });
        
        console.log('🔍 DEBUG: Respuesta del servidor status:', response.status);
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Error del servidor');
        }
        
        const result = await response.json();
        console.log('🔍 DEBUG: Pedido creado exitosamente:', result);
        
        // Limpiar formulario
        document.getElementById('form-pedido').reset();
        materiales.forEach(material => {
            document.getElementById(`cantidad-${material.id_material}`).value = '';
            document.getElementById(`visto-${material.id_material}`).checked = false;
            document.getElementById(`cantidad-${material.id_material}`).disabled = false;
            document.getElementById(`material-${material.id_material}`).classList.remove('material-marcado');
        });
        
        // Recargar pedidos desde la API
        await cargarPedidosDesdeAPI();
        
        mostrarAlerta(result.message, 'success');
        
    } catch (error) {
        console.error('❌ Error creando pedido:', error);
        mostrarAlerta(`Error al crear el pedido: ${error.message}`, 'error');
    }
}

// Actualizar precio via API 
async function actualizarPrecio(idMaterial) {
    const nuevoPrecioInput = document.getElementById(`nuevo-precio-${idMaterial}`);
    const nuevoPrecio = parseFloat(nuevoPrecioInput.value);
    
    if (isNaN(nuevoPrecio) || nuevoPrecio < 0) {
        mostrarAlerta('Por favor, ingresa un precio válido', 'error');
        return;
    }
    
    try {
        console.log(`💰 Actualizando precio del material ${idMaterial}...`);
        
        // OBTENER TOKEN
        const token = localStorage.getItem('authToken');
        if (!token) {
            throw new Error('Token de autenticación no encontrado');
        }
        
        const response = await fetch(`/api/materiales/${idMaterial}/precio`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`, // ✅ AGREGAR TOKEN
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                nuevo_precio: nuevoPrecio
            })
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Error del servidor');
        }
        
        const result = await response.json();
        
        // Recargar materiales para obtener precios actualizados
        await cargarMaterialesDesdeAPI();
        
        mostrarAlerta(result.message, 'success');
        
    } catch (error) {
        console.error('❌ Error actualizando precio:', error);
        mostrarAlerta(`Error al actualizar precio: ${error.message}`, 'error');
    }
}

// Marcar pedido como realizado via API
async function marcarRealizado(idPedido) {
    const checkbox = document.getElementById(`realizado-${idPedido}`);
    const realizado = checkbox.checked;
    
    try {
        console.log(`🔄 Actualizando estado del pedido ${idPedido}...`);
        
        // OBTENER TOKEN
        const token = localStorage.getItem('authToken');
        if (!token) {
            throw new Error('Token de autenticación no encontrado');
        }
        
        const response = await fetch(`/api/pedidos/${idPedido}/realizado`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`, // ✅ AGREGAR TOKEN
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                realizado: realizado
            })
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Error del servidor');
        }
        
        const result = await response.json();
        
        // Recargar pedidos para ver el cambio
        await cargarPedidosDesdeAPI();
        
        mostrarAlerta(result.message, 'success');
        
    } catch (error) {
        console.error('❌ Error actualizando pedido:', error);
        mostrarAlerta(`Error al actualizar pedido: ${error.message}`, 'error');
        
        // Revertir el checkbox si hay error
        checkbox.checked = !realizado;
    }
}

// Ver detalles de un pedido via API - CORREGIDA CON TOKEN
async function verDetallesPedido(idPedido) {
    try {
        console.log(`🔍 Cargando detalles del pedido ${idPedido}...`);
        
        // OBTENER TOKEN
        const token = localStorage.getItem('authToken');
        if (!token) {
            throw new Error('Token de autenticación no encontrado');
        }
        
        const response = await fetch(`/api/pedidos/${idPedido}`, {
            headers: {
                'Authorization': `Bearer ${token}` // ✅ AGREGAR TOKEN
            }
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Error del servidor');
        }
        
        const pedido = await response.json();
        
        const modalContent = document.getElementById('modal-detalle-contenido');
        
        // CORRECCIÓN: Manejo seguro de subtotal
        const materialesHTML = pedido.materiales.map(material => {
            const subtotal = material.subtotal || 0;
            const subtotalFormateado = typeof subtotal === 'number' ? subtotal.toFixed(2) : '0.00';
            
            return `
                <div class="material-detalle">
                    <div>
                        <span>${material.nombre} ${material.marcado_sin_cantidad ? '<span style="color: var(--success);">(✓ Sin cantidad especificada)</span>' : ''}</span>
                        ${material.comentarios ? `<div style="margin-top: 5px;"><span style="color: #343a40; font-size: 1em; font-weight: bolder;">Comentarios:</span> ${material.comentarios}</div>` : ''}
                    </div>
                    <span>${material.marcado_sin_cantidad ? '' : `${material.cantidad} ${material.unidad_medida} x $${material.precio_unitario} = $${subtotalFormateado}`}</span>
                </div>
            `;
        }).join('');
        
        // CORRECCIÓN: Formato de fecha seguro
        const fechaCreacion = pedido.fecha_creacion ? 
            new Date(pedido.fecha_creacion).toLocaleString('es-ES') : 
            'No especificada';
            
        const fechaRetiro = pedido.fecha_retiro ? 
            new Date(pedido.fecha_retiro).toLocaleString('es-ES') : 
            'No especificada';
        
        // CORRECCIÓN: Cálculo seguro del total
        const totalPedido = pedido.materiales.reduce((sum, material) => {
            const subtotal = material.subtotal || 0;
            return sum + (typeof subtotal === 'number' ? subtotal : parseFloat(subtotal) || 0);
        }, 0);
        
        modalContent.innerHTML = `
            <div class="detalle-item"><strong>ID del Pedido:</strong> #${pedido.id_pedido}</div>
            <div class="detalle-item"><strong>Fecha de Creación:</strong> ${fechaCreacion}</div>
            <div class="detalle-item"><strong>Fecha de Retiro:</strong> ${fechaRetiro}</div>
            <div class="detalle-item"><strong>Cliente:</strong> ${pedido.nombre_persona || 'No especificado'}</div>
            <div class="detalle-item"><strong>Teléfono:</strong> ${pedido.telefono || 'No especificado'}</div>
            <div class="detalle-item"><strong>Ubicación:</strong> ${pedido.ciudad || 'No especificada'} ${pedido.calle || ''} ${pedido.altura || ''}</div>
            <div class="detalle-item"><strong>Estado:</strong> <span class="status-badge status-${pedido.estado}">${pedido.estado}</span></div>
            <div class="detalle-item"><strong>Realizado:</strong> ${pedido.estado === 'completado' ? 'Sí' : 'No'}</div>
            ${pedido.observaciones ? `<div class="detalle-item"><strong>Observaciones:</strong> ${pedido.observaciones}</div>` : ''}
            
            <div class="materiales-lista-detalle">
                <h4>Materiales:</h4>
                ${materialesHTML}
            </div>
            
            <div class="total-detalle">
                <strong>TOTAL: $${totalPedido.toFixed(2)}</strong>
            </div>
        `;
        
        // Mostrar el modal
        document.getElementById('modal-detalle-pedido').style.display = 'flex';
        
    } catch (error) {
        console.error('❌ Error cargando detalles del pedido:', error);
        mostrarAlerta(`Error al cargar detalles: ${error.message}`, 'error');
    }
}

// ========== FUNCIONES DE INTERFAZ ==========

// Navegación entre secciones
function inicializarNavegacion() {
    const navLinks = document.querySelectorAll('.nav-link');
    
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            
            // Remover clase active de todos los enlaces
            navLinks.forEach(l => l.classList.remove('active'));
            
            // Agregar clase active al enlace clickeado
            this.classList.add('active');
            
            // Ocultar todas las secciones
            const sections = document.querySelectorAll('.section');
            sections.forEach(section => section.classList.remove('active'));
            
            // Mostrar la sección correspondiente
            const target = this.getAttribute('data-target');
            document.getElementById(target).classList.add('active');
        });
    });
}

// Cargar materiales para el formulario de pedido
function cargarMaterialesPedido() {
    const ferrososContainer = document.getElementById('materiales-ferrosos');
    const noFerrososKgContainer = document.getElementById('materiales-no-ferrosos-kg');
    const unidadContainer = document.getElementById('materiales-unidad');
    
    // Limpiar contenedores
    ferrososContainer.innerHTML = '';
    noFerrososKgContainer.innerHTML = '';
    unidadContainer.innerHTML = '';
    
    materiales.forEach(material => {
        const materialElement = document.createElement('div');
        materialElement.className = 'material-item';
        materialElement.id = `material-${material.id_material}`;
        materialElement.innerHTML = `
            <div>
                <strong>${material.nombre}</strong> (${material.codigo})
                <br><small>Precio actual: <span class="precio-actual" id="precio-actual-${material.id_material}">$${material.precio_actual}</span> / ${material.unidad_medida}</small>
            </div>
            <div class="material-controls">
                <div class="controls-row">
                    <div class="form-group" style="margin: 0; flex: 1;">
                        <label for="cantidad-${material.id_material}">Cantidad (${material.unidad_medida})</label>
                        <input type="number" id="cantidad-${material.id_material}" class="cantidad-input" step="0.01" min="0" data-material-id="${material.id_material}">
                    </div>
                    
                    <div class="comentarios-section" style="flex: 1;">
                        <label for="comentarios-${material.id_material}">Comentarios <span class="optional">(opcional)</span></label>
                        <textarea id="comentarios-${material.id_material}" rows="2" placeholder="Agregar comentarios sobre este material..."></textarea>
                    </div>
                </div>
                
                <div class="checkbox-visto">
                    <input type="checkbox" id="visto-${material.id_material}" data-material-id="${material.id_material}">
                    <span>Marcar sin cantidad</span>
                </div>
            </div>
        `;
        
        // Agregar a la categoría correspondiente
        if (material.categoria === 'Ferroso') {
            ferrososContainer.appendChild(materialElement);
        } else if (material.unidad_medida === 'kg') {
            noFerrososKgContainer.appendChild(materialElement);
        } else {
            unidadContainer.appendChild(materialElement);
        }
        
        // Configurar evento para el checkbox de "marcar sin cantidad"
        const checkbox = document.getElementById(`visto-${material.id_material}`);
        checkbox.addEventListener('change', function() {
            const materialId = this.getAttribute('data-material-id');
            const cantidadInput = document.getElementById(`cantidad-${materialId}`);
            const materialElement = document.getElementById(`material-${materialId}`);
            
            if (this.checked) {
                cantidadInput.disabled = true;
                cantidadInput.value = '';
                materialElement.classList.add('material-marcado');
            } else {
                cantidadInput.disabled = false;
                materialElement.classList.remove('material-marcado');
            }
        });
        
        // Configurar evento para el input de cantidad
        const cantidadInput = document.getElementById(`cantidad-${material.id_material}`);
        cantidadInput.addEventListener('input', function() {
            const materialId = this.getAttribute('data-material-id');
            const checkbox = document.getElementById(`visto-${materialId}`);
            const materialElement = document.getElementById(`material-${materialId}`);
            
            if (this.value && this.value > 0) {
                checkbox.checked = false;
                materialElement.classList.remove('material-marcado');
            }
        });
    });
}

// Cargar precios para la gestión de precios
function cargarPrecios() {
    const preciosFerrosos = document.getElementById('precios-ferrosos');
    const preciosNoFerrososKg = document.getElementById('precios-no-ferrosos-kg');
    const preciosUnidad = document.getElementById('precios-unidad');
    
    // Limpiar contenedores
    preciosFerrosos.innerHTML = '';
    preciosNoFerrososKg.innerHTML = '';
    preciosUnidad.innerHTML = '';
    
    materiales.forEach(material => {
        const precioElement = document.createElement('div');
        precioElement.className = 'material-item';
        precioElement.innerHTML = `
            <div>
                <strong>${material.nombre}</strong> (${material.codigo})
                <br><small>Unidad: ${material.unidad_medida}</small>
                <br><small>Precio actual: $${material.precio_actual}</small>
            </div>
            <div class="price-input">
                <div class="form-group" style="margin: 0; width: 150px;">
                    <label for="nuevo-precio-${material.id_material}">Nuevo Precio</label>
                    <input type="number" id="nuevo-precio-${material.id_material}" step="0.01" min="0" value="${material.precio_actual}">
                </div>
                <button type="button" class="btn btn-primary" style="align-self: flex-end;" onclick="actualizarPrecio(${material.id_material})">
                    Actualizar
                </button>
            </div>
        `;
        
        // Agregar a la categoría correspondiente
        if (material.categoria === 'Ferroso') {
            preciosFerrosos.appendChild(precioElement);
        } else if (material.unidad_medida === 'kg') {
            preciosNoFerrososKg.appendChild(precioElement);
        } else {
            preciosUnidad.appendChild(precioElement);
        }
    });
}

// Cargar pedidos existentes - FUNCIÓN CORREGIDA
function cargarPedidos() {
    const cuerpoTabla = document.getElementById('cuerpo-tabla-pedidos');
    cuerpoTabla.innerHTML = '';
    
    if (pedidos.length === 0) {
        cuerpoTabla.innerHTML = '<tr><td colspan="9" style="text-align: center;">No hay pedidos registrados</td></tr>';
        return;
    }
    
    pedidos.forEach(pedido => {
        // CORRECCIÓN: Formato de fecha seguro
        const fechaRetiro = pedido.fecha_retiro ? 
            new Date(pedido.fecha_retiro).toLocaleString('es-ES') : 
            'No especificada';
            
        const realizado = pedido.estado === 'completado';
        
        // CORRECCIÓN: Manejo seguro del total
        const totalPedido = pedido.total_pedido ? 
            (typeof pedido.total_pedido === 'number' ? pedido.total_pedido : parseFloat(pedido.total_pedido) || 0).toFixed(2) : 
            '0.00';
        
        const fila = document.createElement('tr');
        fila.innerHTML = `
            <td>${pedido.id_pedido}</td>
            <td>${fechaRetiro}</td>
            <td>${pedido.nombre_persona || 'No especificado'}</td>
            <td>${pedido.telefono || 'No especificado'}</td>
            <td>${pedido.ciudad || 'No especificada'}</td>
            <td><span class="status-badge status-${pedido.estado}">${pedido.estado}</span></td>
            <td>$${totalPedido}</td>
            <td>
                <div class="checkbox-container">
                    <input type="checkbox" id="realizado-${pedido.id_pedido}" ${realizado ? 'checked' : ''} onchange="marcarRealizado(${pedido.id_pedido})">
                    <label for="realizado-${pedido.id_pedido}">Realizado</label>
                </div>
            </td>
            <td>
                <button class="btn btn-secondary" onclick="verDetallesPedido(${pedido.id_pedido})">Ver</button>
                <button class="btn btn-danger" onclick="eliminarPedido(${pedido.id_pedido})">Borrar</button>
            </td>
        `;
        cuerpoTabla.appendChild(fila);
    });
}

// Cargar inventario
function cargarInventario() {
    const cuerpoTabla = document.getElementById('cuerpo-tabla-inventario');
    cuerpoTabla.innerHTML = '';
    
    materiales.forEach(material => {
        const fila = document.createElement('tr');
        fila.innerHTML = `
            <td>${material.codigo}</td>
            <td>${material.nombre}</td>
            <td>${material.categoria}</td>
            <td>${material.unidad_medida}</td>
            <td><span class="precio-actual" id="precio-inventario-${material.id_material}">$${material.precio_actual}</span></td>
        `;
        cuerpoTabla.appendChild(fila);
    });
}

// Cerrar modal
function cerrarModal() {
    document.getElementById('modal-detalle-pedido').style.display = 'none';
}

// --------------------------------------------------
// Descargar resumenes de pedidos pendientes 
// --------------------------------------------------

function descargarResumenesPendientes() {
    // CORRECCIÓN: Filtrado correcto de pedidos pendientes
    const pedidosPendientes = pedidos.filter(p => p.estado === 'pendiente' || p.estado === 'Pendiente');
    
    if (pedidosPendientes.length === 0) {
        mostrarAlerta('No hay pedidos pendientes para exportar', 'warning');
        return;
    }
    
    let contenido = `RESUMEN DE PEDIDOS PENDIENTES - SASINKA RECICLADOS\n`;
    contenido += `Fecha de generación: ${new Date().toLocaleString('es-ES')}\n`;
    contenido += `Total de pedidos pendientes: ${pedidosPendientes.length}\n\n`;
    contenido += '\n' + '_'.repeat(50) + '\n\n';
    
    pedidosPendientes.forEach(pedido => {
        const fechaRetiro = pedido.fecha_retiro ? 
            new Date(pedido.fecha_retiro).toLocaleString('es-ES') : 
            'No especificada';
            
        contenido += `PEDIDO #${pedido.id_pedido}\n`;
        contenido += `Cliente: ${pedido.nombre_persona || 'No especificado'}\n`;
        contenido += `Teléfono: ${pedido.telefono || 'No especificado'}\n`;
        contenido += `Fecha de retiro: ${fechaRetiro}\n`;
        contenido += `Ubicación: ${pedido.ciudad || 'No especificada'} ${pedido.calle || ''} ${pedido.altura || ''}\n`;
        contenido += `Observaciones: ${pedido.observaciones || 'Ninguna'}\n`;
        contenido += `Estado: ${pedido.estado}\n`;
        contenido += `Total: $${pedido.total_pedido ? (typeof pedido.total_pedido === 'number' ? pedido.total_pedido.toFixed(2) : parseFloat(pedido.total_pedido).toFixed(2)) : '0.00'}\n\n`;
        
        // ⭐⭐ NUEVO: AGREGAR MATERIALES CON COMENTARIOS ⭐⭐
        contenido += `MATERIALES:\n`;

        if (pedido.materiales && pedido.materiales.length > 0) {
            pedido.materiales.forEach(material => {
                const materialInfo = materiales.find(m => m.id_material === material.id_material || m.nombre.toLowerCase() === material.nombre.toLowerCase());
                const nombreMaterial = materialInfo ? materialInfo.nombre : 'Material no encontrado';
                const unidad = materialInfo ? materialInfo.unidad_medida : 'unidad';
                
                // MATERIAL CON CANTIDAD
                if (!material.marcado_sin_cantidad && material.cantidad > 0) {
                    contenido += `  - ${nombreMaterial}: ${material.cantidad} ${unidad} x $${material.precio_unitario} = $${material.subtotal || 0}\n`;
                } 
                // MATERIAL MARCADO SIN CANTIDAD
                else if (material.marcado_sin_cantidad) {
                    contenido += `  - ${nombreMaterial} (✓ Sin cantidad especificada)\n`;
                }
                // MATERIAL CON CANTIDAD 0
                else {
                    contenido += `  - ${nombreMaterial}: 0 ${unidad}\n`;
                }
                
                // COMENTARIOS (SI EXISTEN)
                if (material.comentarios && material.comentarios.trim() !== '') {
                    contenido += `    Comentarios: ${material.comentarios}\n`;
                }
            });
        } else {
            contenido += `  No hay materiales registrados\n`;
        }
        
        contenido += '\n' + '_'.repeat(50) + '\n\n';
    });
    
    const blob = new Blob([contenido], { type: 'text/plain; charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pedidos_pendientes_${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    mostrarAlerta(`Se descargaron ${pedidosPendientes.length} pedidos pendientes`, 'success');
}

// Mostrar alertas en la esquina inferior derecha
function mostrarAlerta(mensaje, tipo) {
    const alertContainer = document.getElementById('alert-container');
    const alertId = 'alert-' + Date.now();
    
    // Definir iconos según el tipo de alerta
    const iconos = {
        success: '✅',
        error: '❌',
        warning: '⚠️',
        info: 'ℹ️'
    };
    
    const alertElement = document.createElement('div');
    alertElement.id = alertId;
    alertElement.className = `alert alert-${tipo}`;
    alertElement.innerHTML = `
        <span class="alert-icon">${iconos[tipo] || 'ℹ️'}</span>
        <div class="alert-content">${mensaje}</div>
        <button class="alert-close">&times;</button>
    `;
    
    alertContainer.appendChild(alertElement);
    
    // Mostrar la alerta con animación
    setTimeout(() => {
        alertElement.classList.add('show');
    }, 10);
    
    // Configurar botón de cierre
    const closeButton = alertElement.querySelector('.alert-close');
    closeButton.addEventListener('click', () => {
        cerrarAlerta(alertId);
    });
    
    // Cerrar automáticamente después de 5 segundos
    setTimeout(() => {
        cerrarAlerta(alertId);
    }, 5000);
}

// Cerrar alerta con animación
function cerrarAlerta(alertId) {
    const alertElement = document.getElementById(alertId);
    if (alertElement) {
        alertElement.classList.remove('show');
        alertElement.classList.add('hide');
        
        // Eliminar del DOM después de la animación
        setTimeout(() => {
            if (alertElement.parentNode) {
                alertElement.parentNode.removeChild(alertElement);
            }
        }, 300);
    }
}

// Eliminar pedido via API
// Eliminar pedido via API - VERSIÓN CORREGIDA
async function eliminarPedido(idPedido) {
    if (!confirm('¿Estás seguro de que quieres eliminar este pedido? Esta acción no se puede deshacer.')) {
        return;
    }
    
    try {
        console.log(`🗑️ Eliminando pedido ${idPedido}...`);
        
        // 1. OBTENER EL TOKEN DEL LOCALSTORAGE
        const token = localStorage.getItem('authToken');
        if (!token) {
            throw new Error('No hay sesión activa. Por favor, inicie sesión nuevamente.');
        }
        
        // 2. AGREGAR LOS HEADERS CON EL TOKEN
        const response = await fetch(`/api/pedidos/${idPedido}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`,  
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            // Si es error 401 (Unauthorized), es problema del token
            if (response.status === 401) {
                throw new Error('Sesión expirada. Por favor, inicie sesión nuevamente.');
            }
            // Si es error 404, verificar si la ruta existe
            if (response.status === 404) {
                throw new Error('Ruta no encontrada. Verifica que el servidor tenga la ruta DELETE configurada.');
            }
            const errorData = await response.json();
            throw new Error(errorData.error || `Error del servidor: ${response.status}`);
        }
        
        const result = await response.json();
        
        // Recargar pedidos para ver el cambio
        await cargarPedidosDesdeAPI();
        
        mostrarAlerta('Pedido eliminado correctamente', 'success');
        
    } catch (error) {
        console.error('❌ Error eliminando pedido:', error);
        
        // Si es error de token, redirigir al login
        if (error.message.includes('sesión') || error.message.includes('token') || error.message.includes('Sesión')) {
            mostrarAlerta('Sesión expirada. Redirigiendo al login...', 'error');
            setTimeout(() => {
                localStorage.removeItem('authToken');
                localStorage.removeItem('user');
                window.location.href = '/login.html';
            }, 2000);
        } else {
            mostrarAlerta(`Error al eliminar pedido: ${error.message}`, 'error');
        }
    }
}

// ------------------------------------------------
// Función para enviar resumen por WhatsApp 
// ------------------------------------------------
async function enviarResumenWhatsApp() {
    const telefono = document.getElementById('telefono-whatsapp').value.trim();
    
    if (!telefono) {
        mostrarAlerta('Por favor, ingresa un número de WhatsApp', 'error');
        return;
    }
    
    if (!/^\d{10,15}$/.test(telefono)) {
        mostrarAlerta('Por favor, ingresa un número válido (solo números, 10-15 dígitos)', 'error');
        return;
    }
    
    try {
        const pedidosPendientes = pedidos.filter(p => p.estado === 'pendiente' || p.estado === 'Pendiente');
        
        if (pedidosPendientes.length === 0) {
            mostrarAlerta('No hay pedidos pendientes para enviar', 'warning');
            return;
        }

        console.log('🔥 Preparando mensaje de WhatsApp...');

        // ⭐⭐ CORRECCIÓN: LIMPIAR Y GENERAR SOLO UNA VEZ EL CONTENIDO ⭐⭐
        let contenidoTexto = `*RESUMEN DE PEDIDOS PENDIENTES* - SASINKA RECICLADOS\n`;
        contenidoTexto += `Fecha de generación: ${new Date().toLocaleString('es-ES')}\n`;
        contenidoTexto += `Total de pedidos pendientes: ${pedidosPendientes.length}\n`;
        contenidoTexto += '--------------------------------------------------\n\n';
        
        // ⭐⭐ SOLO PROCESAR LOS PEDIDOS PENDIENTES ACTUALES ⭐⭐
        pedidosPendientes.forEach(pedido => {
            const fechaRetiro = pedido.fecha_retiro ? 
                new Date(pedido.fecha_retiro).toLocaleString('es-ES') : 
                'No especificada';
                
            // ⭐⭐ CORRECCIÓN: Manejo mejorado del teléfono ⭐⭐
            const telefonoCliente = (pedido.telefono !== null && 
                                   pedido.telefono !== undefined && 
                                   pedido.telefono !== 'null' && 
                                   String(pedido.telefono).trim() !== '') ? 
                pedido.telefono : 
                'No especificado';
            
            contenidoTexto += `*PEDIDO ${pedido.id_pedido}*\n`;
            contenidoTexto += `👤 Cliente: ${pedido.nombre_persona || 'No especificado'}\n`;
            contenidoTexto += `📞 Teléfono: ${telefonoCliente}\n`;
            contenidoTexto += `📅 Fecha retiro: ${fechaRetiro}\n`;
            contenidoTexto += `📍 Ubicación: ${pedido.ciudad || 'No especificada'} ${pedido.calle || ''} ${pedido.altura || ''}\n`;
            contenidoTexto += `📝 Observaciones: ${pedido.observaciones || 'Ninguna'}\n`;
            contenidoTexto += `🔄 Estado: ${pedido.estado}\n`;
            
            // ⭐⭐ CORRECCIÓN: Cálculo seguro del total ⭐⭐
            const totalPedido = pedido.total_pedido ? 
                (typeof pedido.total_pedido === 'number' ? pedido.total_pedido.toFixed(2) : parseFloat(pedido.total_pedido).toFixed(2)) : 
                '0.00';
            contenidoTexto += `💰 Total: $${totalPedido}\n\n`;
            
            contenidoTexto += `*MATERIALES:*\n`;

            if (pedido.materiales && pedido.materiales.length > 0) {
                pedido.materiales.forEach(material => {
                    const materialInfo = materiales.find(m => m.id_material === material.id_material || m.nombre.toLowerCase() === material.nombre.toLowerCase());
                    const nombreMaterial = materialInfo ? materialInfo.nombre : 'Material no encontrado';
                    const unidad = materialInfo ? materialInfo.unidad_medida : 'unidad';
                    
                    if (!material.marcado_sin_cantidad && material.cantidad > 0) {
                        contenidoTexto += `  - ${nombreMaterial}: ${material.cantidad} ${unidad} x $${material.precio_unitario} = $${material.subtotal || 0}\n`;
                    } 
                    else if (material.marcado_sin_cantidad) {
                        contenidoTexto += `  - ${nombreMaterial} ✅ Sin cantidad especificada\n`;
                    }
                    else {
                        contenidoTexto += `  - ${nombreMaterial}: 0 ${unidad}\n`;
                    }
                    
                    if (material.comentarios && material.comentarios.trim() !== '') {
                        contenidoTexto += `    💬 Comentarios: ${material.comentarios}\n`;
                    }
                });
            } else {
                contenidoTexto += `  No hay materiales registrados\n`;
            }
            
            contenidoTexto += '\n--------------------------------------------------\n\n';
        });

        // ⭐⭐ CORRECCIÓN: Convertir a formato WhatsApp (MÁS SIMPLE) ⭐⭐
        let mensajeWhatsApp = contenidoTexto
            .replace(/\n/g, '%0A') // Solo saltos de línea
            .replace(/\$/g, '%24') // Codificar $
            .replace(/\*/g, '%2A'); // Codificar *

        console.log('Mensaje WhatsApp generado correctamente (sin duplicados)');

        // Crear URL de WhatsApp
        const urlWhatsApp = `https://wa.me/${telefono}?text=${mensajeWhatsApp}`;
        
        // Abrir WhatsApp
        window.open(urlWhatsApp, '_blank');
        
        mostrarAlerta(`✅ Resumen preparado para ${telefono}. Se abrirá WhatsApp.`, 'success');
        
    } catch (error) {
        console.error('❌ Error enviando por WhatsApp:', error);
        mostrarAlerta(`Error: ${error.message}`, 'error');
    }
}

// ------------------------------------------------
// Fin Función para enviar resumen por WhatsApp
// ------------------------------------------------

// -----------------------------------------------------------
// ===== FUNCIONALIDAD PARA GENERAR LISTA DE PRECIOS (FILTRADA) =====
// -----------------------------------------------------------
// Función para generar y descargar lista de precios SOLO con materiales específicos
async function generarListaPrecios() {
    try {
        // LISTA DE MATERIALES QUE QUERÉS INCLUIR - MODIFICÁ ESTA LISTA
        const materialesIncluir = [
            'Hierro', 
            'Aluminio Carter',
            'Bateria',
            'Bateria Moto',
            'Bocha',
            'Bronce',
            'Carton',
            'Cobre',
            'Plomo',
            'Radiadores Bronce'
        ];

        // Mostrar loading en el botón
        const btn = document.getElementById('generarListaPrecios');
        const originalText = btn.textContent;
        btn.textContent = '🔄 Generando...';
        btn.disabled = true;
        
        const token = localStorage.getItem('authToken');
        if (!token) {
            throw new Error('No hay sesión activa');
        }
        
        const response = await fetch('/api/materiales/generar-lista-precios', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`, // ✅ AGREGAR ESTA LÍNEA
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                materiales_nombres: materialesIncluir
            })
        });
        
        if (!response.ok) {
            throw new Error('Error al generar la lista');
        }
        
        // Crear blob y descargar
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = 'lista_precios_filtrada.jpg';
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        
        // Restaurar botón
        btn.textContent = originalText;
        btn.disabled = false;
        
        console.log(`Lista de precios generada con ${materialesIncluir.length} materiales`);
        mostrarAlerta(`Lista generada con ${materialesIncluir.length} materiales`, 'success');
        
    } catch (error) {
        console.error('Error:', error);
        mostrarAlerta('Error al generar la lista de precios: ' + error.message, 'error');
        
        // Restaurar botón en caso de error
        const btn = document.getElementById('generarListaPrecios');
        btn.textContent = '📋 Generar Lista de Precios (JPG)';
        btn.disabled = false;
    }
}

// Agregar evento al botón cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', function() {
    const btnGenerarLista = document.getElementById('generarListaPrecios');
    
    if (btnGenerarLista) {
        btnGenerarLista.addEventListener('click', function() {
            generarListaPrecios();
        });
    }
});

// ------------------------------------------------------------------
// ===== FIN - FUNCIONALIDAD PARA GENERAR LISTA DE PRECIOS =====
// ------------------------------------------------------------------

// ==================================================
// 🆕 NUEVA FUNCIÓN: Enviar Lista de Precios por WhatsApp
// ==================================================
async function enviarListaPreciosWhatsApp() {
    const telefono = document.getElementById('whatsapp-number').value.trim();
    
    if (!telefono) {
        mostrarAlerta('Por favor, ingresa un número de WhatsApp', 'error');
        return;
    }
    
    if (!/^\d{10,15}$/.test(telefono)) {
        mostrarAlerta('Por favor, ingresa un número válido (solo números, 10-15 dígitos)', 'error');
        return;
    }
    
    try {
        const btn = document.getElementById('btn-enviar-lista-whatsapp');
        const statusDiv = document.getElementById('whatsapp-status');
        
        // Mostrar estado de carga
        btn.disabled = true;
        btn.textContent = '🔄 Generando lista...';
        statusDiv.style.display = 'block';
        statusDiv.innerHTML = '<div style="color: #856404; background: #fff3cd; padding: 10px; border-radius: 5px; border: 1px solid #ffeaa7;">⏳ Generando lista de precios con datos actuales...</div>';
        
        console.log('📱 Iniciando envío de lista de precios a:', telefono);
        
        const token = localStorage.getItem('authToken');
        if (!token) {
            throw new Error('No hay sesión activa');
        }
        
        // Llamar a la nueva API
        const response = await fetch('/api/whatsapp/enviar-lista-precios', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                telefono: telefono
            })
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Error del servidor');
        }
        
        const result = await response.json();
        
        console.log('✅ Lista generada exitosamente:', result);
        
        // Mostrar éxito
        statusDiv.innerHTML = `<div style="color: #155724; background: #d4edda; padding: 10px; border-radius: 5px; border: 1px solid #c3e6cb;">
            ✅ Lista generada con ${result.data.materialesCount} materiales<br>
            📱 Número: ${result.data.telefono}<br>
            📊 Tamaño: ${(result.data.imageSize / 1024).toFixed(1)} KB
        </div>`;
        
        // Abrir WhatsApp
        setTimeout(() => {
            window.open(result.data.whatsappUrl, '_blank');
            mostrarAlerta(`✅ Lista enviada a ${telefono}. Se abrirá WhatsApp.`, 'success');
        }, 1000);
        
    } catch (error) {
        console.error('❌ Error enviando lista por WhatsApp:', error);
        
        const statusDiv = document.getElementById('whatsapp-status');
        statusDiv.innerHTML = `<div style="color: #721c24; background: #f8d7da; padding: 10px; border-radius: 5px; border: 1px solid #f5c6cb;">
            ❌ Error: ${error.message}
        </div>`;
        
        mostrarAlerta(`Error: ${error.message}`, 'error');
    } finally {
        // Restaurar botón
        const btn = document.getElementById('btn-enviar-lista-whatsapp');
        btn.disabled = false;
        btn.textContent = '📤 Enviar Lista de Precios por WhatsApp';
    }
}

// Agregar evento al botón cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', function() {
    const btnEnviarLista = document.getElementById('btn-enviar-lista-whatsapp');
    
    if (btnEnviarLista) {
        btnEnviarLista.addEventListener('click', function() {
            enviarListaPreciosWhatsApp();
        });
    }
});