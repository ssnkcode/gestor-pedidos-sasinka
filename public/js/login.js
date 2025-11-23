document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const loginBtn = document.getElementById('loginBtn');
    const loading = document.getElementById('loading');
    const errorMessage = document.getElementById('errorMessage');
    
    // Mostrar loading
    loginBtn.style.display = 'none';
    loading.style.display = 'block';
    errorMessage.style.display = 'none';
    
    try {
        // ✅ CAMBIAR LA RUTA: de '/api/auth/login' a '/auth/login'
        const response = await fetch('http://localhost:3000/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, password })
        });
        
        const result = await response.json();
        
        if (result.success) {
            // ✅ GUARDAR TOKEN Y USUARIO EN LOCALSTORAGE
            localStorage.setItem('authToken', result.token);
            localStorage.setItem('user', JSON.stringify(result.user));
            
            // Redirigir a la página principal
            window.location.href = '/';
        } else {
            throw new Error(result.error || 'Credenciales inválidas');
        }
    } catch (error) {
        // Mostrar error
        errorMessage.textContent = error.message;
        errorMessage.style.display = 'block';
        
        // Efecto de shake en el formulario
        document.querySelector('.login-form').style.animation = 'shake 0.5s';
        setTimeout(() => {
            document.querySelector('.login-form').style.animation = '';
        }, 500);
    } finally {
        // Ocultar loading
        loginBtn.style.display = 'block';
        loading.style.display = 'none';
        
        // Limpiar contraseña
        document.getElementById('password').value = '';
        document.getElementById('password').focus();
    }
});

// TOGGLE FORMULARIO DE REGISTRO
document.getElementById('btnMostrarRegistro').addEventListener('click', function() {
    const registroForm = document.getElementById('registroForm');
    const btnMostrar = document.getElementById('btnMostrarRegistro');
    
    if (registroForm.style.display === 'none') {
        registroForm.style.display = 'block';
        btnMostrar.textContent = '❌ Cancelar';
        btnMostrar.classList.remove('btn-secondary');
        btnMostrar.classList.add('btn-danger');
    } else {
        registroForm.style.display = 'none';
        btnMostrar.textContent = '📝 Crear Nuevo Usuario';
        btnMostrar.classList.remove('btn-danger');
        btnMostrar.classList.add('btn-secondary');
        resetRegistroForm();
    }
});

// CREAR NUEVO USUARIO
document.getElementById('btnCrearUsuario').addEventListener('click', async function() {
    const nuevoUsername = document.getElementById('nuevoUsername').value;
    const nombreCompleto = nuevoUsername;
    const nuevaPassword = document.getElementById('nuevaPassword').value;
    
    const btnCrear = document.getElementById('btnCrearUsuario');
    const loadingRegistro = document.getElementById('loadingRegistro');
    const errorMessageRegistro = document.getElementById('errorMessageRegistro');
    const successMessage = document.getElementById('successMessage');
    
    // Validaciones básicas
    if (!nombreCompleto || !nuevoUsername || !nuevaPassword) {
        errorMessageRegistro.textContent = 'Todos los campos son obligatorios';
        errorMessageRegistro.style.display = 'block';
        return;
    }
    
    if (nuevaPassword.length < 4) {
        errorMessageRegistro.textContent = 'La contraseña debe tener al menos 4 caracteres';
        errorMessageRegistro.style.display = 'block';
        return;
    }
    
    // Mostrar loading
    btnCrear.style.display = 'none';
    loadingRegistro.style.display = 'block';
    errorMessageRegistro.style.display = 'none';
    successMessage.style.display = 'none';
    
    try {
        // ✅ CAMBIAR LA RUTA: de '/api/auth/crear-usuario' a '/auth/crear-usuario'
        const response = await fetch('http://localhost:3000/auth/crear-usuario', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                username: nuevoUsername, 
                password: nuevaPassword, 
                nombreCompleto: nombreCompleto,
                rol: 'usuario'
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            successMessage.textContent = result.message || '✅ Usuario creado exitosamente';
            successMessage.style.display = 'block';
            
            // Auto-login después de crear usuario
            setTimeout(() => {
                document.getElementById('username').value = nuevoUsername;
                document.getElementById('password').value = nuevaPassword;
                document.getElementById('loginForm').dispatchEvent(new Event('submit'));
            }, 1500);
            
        } else {
            throw new Error(result.error || 'Error al crear usuario');
        }
    } catch (error) {
        errorMessageRegistro.textContent = error.message;
        errorMessageRegistro.style.display = 'block';
    } finally {
        btnCrear.style.display = 'block';
        loadingRegistro.style.display = 'none';
    }
});

// FUNCIÓN PARA CAMBIAR CONTRASEÑA
document.getElementById('btnCambiarPassword').addEventListener('click', function() {
    const cambiarPasswordForm = document.getElementById('cambiarPasswordForm');
    const btnCambiar = document.getElementById('btnCambiarPassword');
    
    if (cambiarPasswordForm.style.display === 'none') {
        cambiarPasswordForm.style.display = 'block';
        btnCambiar.textContent = '❌ Cancelar';
        btnCambiar.classList.remove('btn-info');
        btnCambiar.classList.add('btn-danger');
    } else {
        cambiarPasswordForm.style.display = 'none';
        btnCambiar.textContent = '🔐 Cambiar Contraseña';
        btnCambiar.classList.remove('btn-danger');
        btnCambiar.classList.add('btn-info');
        resetCambiarPasswordForm();
    }
});

// EJECUTAR CAMBIO DE CONTRASEÑA
document.getElementById('btnConfirmarCambio').addEventListener('click', async function() {
    const usuarioActual = document.getElementById('usuarioActual').value;
    const passwordActual = document.getElementById('passwordActual').value;
    const nuevaPassword = document.getElementById('nuevaPasswordConfirm').value;
    const confirmarPassword = document.getElementById('confirmarPassword').value;
    
    const btnConfirmar = document.getElementById('btnConfirmarCambio');
    const loadingCambio = document.getElementById('loadingCambio');
    const errorMessageCambio = document.getElementById('errorMessageCambio');
    const successMessageCambio = document.getElementById('successMessageCambio');
    
    // Validaciones
    if (!usuarioActual || !passwordActual || !nuevaPassword || !confirmarPassword) {
        errorMessageCambio.textContent = 'Todos los campos son obligatorios';
        errorMessageCambio.style.display = 'block';
        return;
    }
    
    if (nuevaPassword.length < 4) {
        errorMessageCambio.textContent = 'La nueva contraseña debe tener al menos 4 caracteres';
        errorMessageCambio.style.display = 'block';
        return;
    }
    
    if (nuevaPassword !== confirmarPassword) {
        errorMessageCambio.textContent = 'Las nuevas contraseñas no coinciden';
        errorMessageCambio.style.display = 'block';
        return;
    }
    
    // Mostrar loading
    btnConfirmar.style.display = 'none';
    loadingCambio.style.display = 'block';
    errorMessageCambio.style.display = 'none';
    successMessageCambio.style.display = 'none';
    
    try {
        const response = await fetch('http://localhost:3000/auth/cambiar-password', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                username: usuarioActual,
                password_actual: passwordActual,
                nueva_password: nuevaPassword
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            successMessageCambio.textContent = result.message || '✅ Contraseña cambiada exitosamente';
            successMessageCambio.style.display = 'block';
            
            // Limpiar formulario después de éxito
            setTimeout(() => {
                resetCambiarPasswordForm();
                document.getElementById('cambiarPasswordForm').style.display = 'none';
                document.getElementById('btnCambiarPassword').textContent = '🔐 Cambiar Contraseña';
                document.getElementById('btnCambiarPassword').classList.remove('btn-danger');
                document.getElementById('btnCambiarPassword').classList.add('btn-info');
            }, 2000);
            
        } else {
            throw new Error(result.error || 'Error al cambiar contraseña');
        }
    } catch (error) {
        errorMessageCambio.textContent = error.message;
        errorMessageCambio.style.display = 'block';
    } finally {
        btnConfirmar.style.display = 'block';
        loadingCambio.style.display = 'none';
    }
});

// FUNCIÓN PARA RECUPERAR CONTRASEÑA
document.getElementById('btnRecuperarPassword').addEventListener('click', async function() {
    const usuarioRecuperar = document.getElementById('usuarioRecuperar').value;
    const btnRecuperar = document.getElementById('btnRecuperarPassword');
    const loadingRecuperar = document.getElementById('loadingRecuperar');
    const errorMessageRecuperar = document.getElementById('errorMessageRecuperar');
    const successMessageRecuperar = document.getElementById('successMessageRecuperar');
    
    if (!usuarioRecuperar) {
        errorMessageRecuperar.textContent = 'Por favor ingresa tu nombre de usuario';
        errorMessageRecuperar.style.display = 'block';
        return;
    }
    
    // Mostrar loading
    btnRecuperar.style.display = 'none';
    loadingRecuperar.style.display = 'block';
    errorMessageRecuperar.style.display = 'none';
    successMessageRecuperar.style.display = 'none';
    
    try {
        const response = await fetch('http://localhost:3000/auth/recuperar-password', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                username: usuarioRecuperar
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            successMessageRecuperar.textContent = result.message || '✅ Se ha enviado una nueva contraseña a tu correo';
            successMessageRecuperar.style.display = 'block';
            
            // Ocultar formulario después de éxito
            setTimeout(() => {
                document.getElementById('recuperarPasswordForm').style.display = 'none';
                document.getElementById('btnMostrarRecuperar').textContent = '🔑 Recuperar Contraseña';
                document.getElementById('btnMostrarRecuperar').classList.remove('btn-warning');
                document.getElementById('btnMostrarRecuperar').classList.add('btn-info');
            }, 3000);
            
        } else {
            throw new Error(result.error || 'Error al recuperar contraseña');
        }
    } catch (error) {
        errorMessageRecuperar.textContent = error.message;
        errorMessageRecuperar.style.display = 'block';
    } finally {
        btnRecuperar.style.display = 'block';
        loadingRecuperar.style.display = 'none';
    }
});

// TOGGLE FORMULARIO DE RECUPERACIÓN
document.getElementById('btnMostrarRecuperar').addEventListener('click', function() {
    const recuperarForm = document.getElementById('recuperarPasswordForm');
    const btnMostrar = document.getElementById('btnMostrarRecuperar');
    
    if (recuperarForm.style.display === 'none') {
        recuperarForm.style.display = 'block';
        btnMostrar.textContent = '❌ Cancelar';
        btnMostrar.classList.remove('btn-info');
        btnMostrar.classList.add('btn-warning');
    } else {
        recuperarForm.style.display = 'none';
        btnMostrar.textContent = '🔑 Recuperar Contraseña';
        btnMostrar.classList.remove('btn-warning');
        btnMostrar.classList.add('btn-info');
        document.getElementById('usuarioRecuperar').value = '';
        document.getElementById('errorMessageRecuperar').style.display = 'none';
        document.getElementById('successMessageRecuperar').style.display = 'none';
    }
});

// FUNCIÓN PARA LIMPIAR FORMULARIO DE REGISTRO
function resetRegistroForm() {
    document.getElementById('nombreCompleto').value = '';
    document.getElementById('nuevoUsername').value = '';
    document.getElementById('nuevaPassword').value = '';
    document.getElementById('errorMessageRegistro').style.display = 'none';
    document.getElementById('successMessage').style.display = 'none';
}

// FUNCIÓN PARA LIMPIAR FORMULARIO DE CAMBIO DE CONTRASEÑA
function resetCambiarPasswordForm() {
    document.getElementById('usuarioActual').value = '';
    document.getElementById('passwordActual').value = '';
    document.getElementById('nuevaPasswordConfirm').value = '';
    document.getElementById('confirmarPassword').value = '';
    document.getElementById('errorMessageCambio').style.display = 'none';
    document.getElementById('successMessageCambio').style.display = 'none';
}

// ✅ VERIFICAR SI YA ESTÁ AUTENTICADO AL CARGAR LA PÁGINA
document.addEventListener('DOMContentLoaded', function() {
    const token = localStorage.getItem('authToken');
    const user = localStorage.getItem('user');
    
    if (token && user) {
        // Si ya tiene token, redirigir a la app principal
        window.location.href = '/';
    }

    // Forzar limpieza de campos de login
    document.getElementById('username').value = '';
    document.getElementById('password').value = '';
    
    // Focus en el input de usuario al cargar
    document.getElementById('username').focus();
});
