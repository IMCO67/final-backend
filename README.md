# Sistema BIC — Control de Etiquetas de Producción (Backend API)

API RESTful desarrollada en **Node.js + Express + MongoDB Atlas** que provee autenticación, control de acceso basado en roles, importación masiva de pedidos, generación de etiquetas con prevención de duplicados y bitácora de auditoría persistente.

- **URL Base API (Producción):** [https://hornian-be.jorgeup.fun/api](https://hornian-be.jorgeup.fun/api)
- **Endpoint de salud (Producción):** [https://hornian-be.jorgeup.fun/api/health](https://hornian-be.jorgeup.fun/api/health)
- **Aplicación Web (Frontend):** [https://hornian-fe.jorgeup.fun](https://hornian-fe.jorgeup.fun)
- **Repositorio Frontend:** `https://github.com/IMCO67/final-frontend`

---

## Stack Tecnológico e Infraestructura

- **Runtime y Framework:** Node.js (v24-alpine) + Express.js
- **Base de Datos:** MongoDB Atlas (ODM Mongoose)
- **Seguridad y Autenticación:** JSON Web Tokens (JWT), `bcryptjs` y Firebase Admin SDK (validación de `idToken` de Google)
- **Procesamiento de Archivos:** Multer + SheetJS (`xlsx`) con límite de carga de 10 MB
- **Contenerización y Despliegue:** Docker + dos instancias AWS EC2 (instancia dedicada para el backend con contenedor `bic-backend` e instancia reutilizada con `jwilder/nginx-proxy` para el frontend) + Cloudflare (SSL/HTTPS)

---

## Resumen de Endpoints Principales

Todas las rutas protegidas requieren el encabezado `Authorization: Bearer <token_jwt>`.

| Módulo | Endpoints | Acceso |
| :--- | :--- | :--- |
| **Salud** | `GET /api/health` | Público |
| **Autenticación** | `POST /api/auth/login`, `POST /api/auth/google`, `GET /api/auth/perfil` | Público / JWT |
| **Dashboard** | `GET /api/dashboard` | Administrador |
| **Empleados** | `GET`, `POST`, `PUT`, `DELETE` en `/api/empleados` | Administrador |
| **Pedidos** | `GET /api/pedidos`, `POST /api/pedidos/importar`, `DELETE /api/pedidos/:id` | JWT / Admin |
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
   git clone [https://github.com/IMCO67/final-backend.git](https://github.com/IMCO67/final-backend.git)
   cd final-backend