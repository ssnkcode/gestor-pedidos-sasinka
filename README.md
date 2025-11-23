# 🏭 Sistema de Gestión - Sasinka Reciclados

Sistema web para la gestión de pedidos y materiales de reciclaje.

## 🚀 Características

- Gestión de materiales reciclables
- Sistema de pedidos y cotizaciones
- Base de datos PostgreSQL
- API REST con Node.js y Express
- Interfaz web moderna

## 🛠️ Instalación

1. **Clonar el repositorio**
```bash
git clone <url-del-repositorio>
cd proyecto
```
2. **Instalar dependencias**
```bash
npm install
```

3. **Configurar base de datos**
```bash
psql -U postgres -d nombre_base_datos -f data-base.sql
```

4. **Ejecutar el servidor**
```bash
npm start
```

**O para desarrollo:**
```bash
npm run dev
```

## 🔧 Comandos Útiles
```bash
& "C:\Program Files\PostgreSQL\18\bin\pg_dump.exe" -U postgres -p 5434 nombre_base_datos > data-base_backup.sql
```

# 📋 Requisitos  

- Node.js 14+

- PostgreSQL 12+

- npm o yarn

# 🗄️ Base de Datos

- El proyecto utiliza PostgreSQL con las siguientes tablas principales:

- categoria - Categorías de materiales

- pedido - Registro de pedidos

- detalle_pedido - Detalles de cada pedido

- precio_material - Historial de precios



