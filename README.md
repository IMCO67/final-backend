# Sistema BIC - Control de Etiquetas y Producción (Backend)

API REST desarrollada con el stack **MERN (Node.js + Express + MongoDB Atlas)** para la gestión de empleados, importación masiva de pedidos, generación y control de etiquetas de producción, bitácora de auditoría y métricas del dashboard para el **Sistema BIC**.

---

## Tecnologías Principales

* **Entorno y Framework:** Node.js 20, Express.js (ES Modules)
* **Base de Datos:** MongoDB Atlas con Mongoose
* **Autenticación y Seguridad:** JWT (JSON Web Tokens) + Firebase Admin SDK + `bcryptjs`
* **Procesamiento de Archivos:** `xlsx` y `multer` (importación de pedidos CSV/Excel y exportación de reportes en Excel)
* **Contenedorización:** Docker y Docker Compose (imagen base `node:20-alpine`)

---

## Estructura del Proyecto

```text
final-backend/
├── config/               # Conexión a MongoDB Atlas e inicialización de Firebase Admin
├── controllers/          # Lógica de negocio (auth, empleados, pedidos, etiquetas, dashboard)
├── middlewares/          # Protección de rutas (JWT/Firebase), roles y carga de archivos
├── models/               # Esquemas de Mongoose (Empleado, Pedido, Etiqueta, AuditoriaEtiqueta)
├── routes/               # Definición de endpoints REST
├── utils/                # Scripts auxiliares (seed inicial)
├── .dockerignore         # Archivos excluidos de la imagen Docker
├── .gitignore            # Archivos excluidos de Git (.env, credenciales)
├── Dockerfile            # Definición de imagen de producción
├── docker-compose.yml    # Orquestación del contenedor del backend
├── nodemon.json          # Configuración para entorno de desarrollo
├── package.json          # Dependencias y scripts
└── server.js             # Punto de entrada del servidor Express
```

---

## Requisitos Previos

* **Node.js** v20 o superior (para ejecución local)
* **Docker Desktop** o Docker Engine + Docker Compose (para ejecución en contenedor)
* URI de conexión a **MongoDB Atlas**
* Archivo de credenciales de servicio de **Firebase Admin SDK** (`firebaseServiceAccount.json`)

---

## Configuración de Variables de Entorno

Crea un archivo `.env` en la raíz del proyecto con las siguientes variables (este archivo está excluido de Git y Docker por seguridad):

```env
PORT=8000
MONGO_URI=mongodb+srv://<usuario>:<password>@<cluster>.mongodb.net/sistema_bic?retryWrites=true&w=majority
JWT_SECRET=tu_clave_secreta_segura
FRONTEND_URL=http://localhost:5173
```

Adicionalmente, coloca tu archivo de credenciales de Firebase en la raíz del proyecto con el nombre:

```text
firebaseServiceAccount.json
```

---

## Ejecución en Desarrollo (Local)

1. Clona el repositorio e ingresa a la carpeta del proyecto:
   ```bash
   git clone https://github.com/IMCO67/final-backend.git
   cd final-backend
   ```

2. Instala las dependencias:
   ```bash
   npm install
   ```

3. Inicia el servidor en modo desarrollo (con recarga automática mediante `nodemon`):
   ```bash
   npm run dev
   ```

4. Verifica que el servidor responde correctamente abriendo o consultando:
   ```text
   GET http://localhost:8000/api/health
   ```

---

## Ejecución con Docker (Producción / AWS)

1. Asegúrate de tener el motor de Docker encendido, tu archivo `.env` configurado y `firebaseServiceAccount.json` en la raíz del proyecto.

2. Construye la imagen y levanta el contenedor en segundo plano:
   ```bash
   docker compose up --build -d
   ```

3. Revisa los logs del contenedor para confirmar la conexión a MongoDB Atlas y Firebase:
   ```bash
   docker compose logs backend
   ```

4. Verifica el estado del servicio:
   ```bash
   curl http://localhost:8000/api/health
   ```

5. Para detener y eliminar el contenedor:
   ```bash
   docker compose down
   ```

---

## Módulos Principales de la API

Todas las rutas protegidas requieren el encabezado `Authorization: Bearer <token>`.

| Módulo | Prefijo | Funcionalidades clave |
| :--- | :--- | :--- |
| **Salud** | `/api/health` | Verificación de estado del servidor. |
| **Autenticación** | `/api/auth` | Inicio de sesión (JWT / Firebase) y perfil del usuario autenticado. |
| **Empleados** | `/api/empleados` | CRUD de empleados con control de roles (`Administrador` / `Operador`) y turnos. |
| **Pedidos** | `/api/pedidos` | Gestión de pedidos e importación masiva desde archivos Excel (`.xlsx`) o `.csv`. |
| **Etiquetas** | `/api/etiquetas` | Generación, edición/eliminación por rol y turno, reimpresión, bitácora de auditoría, reporte de turno (JSON/Excel) y exportación general a Excel. |
| **Dashboard** | `/api/dashboard` | Indicadores automáticos (KPIs) de producción y avance de pedidos. |