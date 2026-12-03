# Sistema BIC — Control de Etiquetas de Producción (Backend API)

API RESTful desarrollada en **Node.js + Express + MongoDB Atlas** que provee autenticación, control de acceso basado en roles, importación masiva de pedidos en Excel, generación de etiquetas con prevención de duplicados y bitácora de auditoría persistente.

- **Endpoint de salud (Producción):** [https://hornian.jorgeup.fun/api/health](https://hornian.jorgeup.fun/api/health)
- **Aplicación Web (Frontend):** [https://hornian.jorgeup.fun](https://hornian.jorgeup.fun)
- **Repositorio Frontend:** `https://github.com/IMCO67/final-frontend`

---

## Stack Tecnológico e Infraestructura

- **Runtime y Framework:** Node.js (v24-alpine) + Express.js
- **Base de Datos:** MongoDB Atlas (ODM Mongoose)
- **Seguridad y Autenticación:** JSON Web Tokens (JWT), `bcryptjs` y Firebase Admin SDK (validación de `idToken` de Google)
- **Procesamiento de Archivos:** Multer + SheetJS (`xlsx`) con límite de carga de 10 MB
- **Contenerización y Despliegue:** Docker + AWS EC2 + Nginx (proxy inverso hacia puerto 8000) + Cloudflare (SSL/HTTPS)

---

## Resumen de Endpoints Principales

Todas las rutas protegidas requieren el encabezado `Authorization: Bearer <token_jwt>`.

| Módulo | Endpoints | Acceso |
| :--- | :--- | :--- |
| **Salud** | `GET /api/health` | Público |
| **Autenticación** | `POST /api/auth/login`, `POST /api/auth/google`, `GET /api/auth/perfil` | Público / JWT |
| **Dashboard** | `GET /api/dashboard` | Administrador |
| **Empleados** | `GET`, `POST`, `PUT`, `DELETE` en `/api/empleados` | Administrador |
| **Pedidos** | `GET /api/pedidos`, `POST /api/pedidos/importar` (`.xlsx`), `DELETE /api/pedidos/:id` | JWT / Admin |
| **Etiquetas y Auditoría** | `GET`, `POST`, `PUT`, `DELETE` en `/api/etiquetas`, `POST /api/etiquetas/:id/reimprimir`, `GET /api/etiquetas/auditoria`, `GET /api/etiquetas/reporte-turno`, `GET /api/etiquetas/exportar` | JWT / Admin |

---

## Credenciales Semilla (MongoDB Atlas)

| Rol | `numero_empleado` | `password` |
| :--- | :--- | :--- |
| **Administrador** | `1001` | `admin123` |
| **Operador** | `2001` | `operador123` |

---

## Instalación y Ejecución Local

### Requisitos previos
- Node.js v20+ o Docker
- Cuenta y cadena de conexión de MongoDB Atlas
- Archivo de credenciales de servicio de Firebase (`firebaseServiceAccount.json`)

### Pasos
1. Clonar el repositorio:
   ```bash
   git clone https://github.com/IMCO67/final-backend.git
   cd final-backend
   ```
2. Instalar dependencias:
   ```bash
   npm install
   ```
3. Crear un archivo `.env` en la raíz del proyecto (no incluido en el repositorio por seguridad):
   ```env
   PORT=8000
   MONGO_URI=mongodb+srv://<usuario>:<password>@<cluster>.mongodb.net/<db>
   JWT_SECRET=tu_clave_secreta_jwt
   FRONTEND_URL=https://hornian.jorgeup.fun
   ```
4. Colocar las credenciales de Firebase Admin (`firebaseServiceAccount.json`) en la ruta configurada (o definir la variable de entorno correspondiente).
5. Iniciar el servidor:
   ```bash
   npm run dev
   ```
6. *(Opcional)* Despliegue con Docker:
   ```bash
   docker compose up --build -d
   ```