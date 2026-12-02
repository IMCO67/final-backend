Sistema BIC — Backend
API REST del Sistema BIC de Control de Etiquetas, desarrollada con Node.js y Express. Gestiona la autenticación, los empleados, los pedidos, las etiquetas de producción, la auditoría y la información del dashboard. Utiliza MongoDB como base de datos y se integra con Firebase Authentication para validar el inicio de sesión con Google.
1. Funcionalidades
- Autenticación con número de empleado y contraseña.
- Validación del inicio de sesión con Google mediante Firebase Admin SDK.
- Emisión y validación de tokens JWT para proteger las solicitudes.
- Control de acceso según los roles Administrador y Operador.
- Administración de empleados.
- Importación de pedidos desde archivos CSV y Excel.
- Cálculo de cajas y piezas necesarias para los pedidos.
- Generación, consulta, edición, eliminación y reimpresión de etiquetas.
- Registro de acciones de auditoría relacionadas con las etiquetas.
- Generación de reportes de turno y exportación de información a Excel.
- Información resumida para el dashboard.
2. Tecnologías utilizadas
- Node.js
- Express
- MongoDB Atlas
- Mongoose
- Firebase Admin SDK
- JSON Web Token (jsonwebtoken)
- bcryptjs para el hash y la validación de contraseñas
- multer para recibir archivos
- csv-parser y xlsx para procesar archivos CSV y Excel
- Docker y Docker Compose
3. Requisitos previos
Para ejecutar el backend localmente se necesita:
- Node.js 20 o superior.
- npm.
- Una base de datos MongoDB accesible mediante una URI de conexión.
- Un proyecto de Firebase con Firebase Authentication configurado y una cuenta de servicio de Firebase Admin SDK.
- Git (para clonar el repositorio).
Para ejecutarlo en contenedor se necesita Docker Engine y Docker Compose.
4. Instalación
1. Clonar el repositorio:
   git clone https://github.com/IMCO67/final-backend.git
2. Entrar a la carpeta:
   cd final-backend
3. Instalar las dependencias:
   npm install
5. Configuración de variables de entorno
Crear un archivo .env en la raíz del proyecto:
PORT=8000
MONGO_URI=mongodb+srv://<usuario>:<password>@<cluster>.mongodb.net/sistema_bic?retryWrites=true&w=majority
JWT_SECRET=coloca_una_clave_secreta_larga_y_segura
FRONTEND_URL=http://localhost:5173
Descripción:
Variable	Descripción
PORT	Puerto en el que escucha Express. Si no se define, se utiliza 8000.
MONGO_URI	URI de conexión a la base de datos MongoDB.
JWT_SECRET	Clave privada utilizada para firmar y verificar los tokens JWT.
FRONTEND_URL	Origen u orígenes autorizados para las solicitudes CORS. Se pueden separar varios orígenes con comas.


Credenciales de Firebase Admin SDK
El backend admite dos formas de proporcionar las credenciales:

Opción A: archivo local

Colocar el archivo de cuenta de servicio en la raíz del backend con el nombre exacto:
firebaseServiceAccount.json
Opción B: variable de entorno

Definir FIREBASE_SERVICE_ACCOUNT con el contenido JSON completo de la cuenta de servicio, en una sola variable de entorno. Esta opción es útil para entornos de despliegue que administran secretos.

Las credenciales de Firebase Admin SDK deben pertenecer al mismo proyecto Firebase configurado en el frontend. En este sistema, el proyecto configurado es sistema-bic-fcb34.
No subir .env, firebaseServiceAccount.json ni claves privadas al repositorio. Si una clave privada se expone, debe revocarse y sustituirse desde Google Cloud/Firebase.

6. Ejecución en desarrollo
Con MongoDB y Firebase configurados, iniciar el servidor:
npm run dev
Este comando utiliza Nodemon para reiniciar el servidor cuando detecta cambios.

Para iniciar el servidor sin Nodemon:
npm start
Por defecto, la API queda disponible en:
http://localhost:8000/api
Verificar el servidor
Consultar la ruta de salud:
GET http://localhost:8000/api/health
Una respuesta correcta contiene el estado ok, el nombre del sistema y una marca de tiempo.
7. Ejecución con Docker Compose
El repositorio incluye Dockerfile y docker-compose.yml para construir y ejecutar el backend como contenedor.
1. Verificar que el archivo .env esté configurado.
2. Colocar firebaseServiceAccount.json en la raíz del backend si se utilizará la opción de archivo.
3. Construir la imagen e iniciar el servicio:
   docker compose up --build -d
4. Consultar los registros:
   docker compose logs -f backend
5. Verificar el endpoint de salud:
   curl http://localhost:8000/api/health
6. Detener el contenedor:
   docker compose down
El servicio del archivo docker-compose.yml publica el puerto 8000 del contenedor en el puerto 8000 del equipo anfitrión y monta el archivo de credenciales de Firebase en modo de solo lectura.
8. Rutas principales de la API
Las rutas protegidas requieren un token JWT en el encabezado:
Authorization: Bearer <token>
Prefijo	Métodos y operaciones principales
/api/health	GET: comprobar el estado del servidor.
/api/auth	POST /login: iniciar sesión con número de empleado y contraseña. POST /google: validar el token de Google. GET /perfil: consultar el perfil autenticado.
/api/empleados	GET y POST en la ruta base; GET, PUT y DELETE por identificador. Requiere rol Administrador.
/api/pedidos	GET para consultar pedidos; GET /:id para consultar uno; POST /importar para importar CSV o Excel; DELETE /:id para eliminar según las reglas del sistema.
/api/etiquetas	GET para consultar etiquetas; POST para generar; GET /:id para consultar una; PUT /:id para editar; DELETE /:id para eliminar; POST /:id/reimprimir para registrar una reimpresión; GET /reporte-turno para el reporte del turno; GET /exportar para exportar etiquetas; GET /auditoria para consultar la bitácora.
/api/dashboard	GET: consultar los indicadores del dashboard. Requiere rol Administrador.


Las rutas y operaciones están sujetas a los middlewares de autenticación y autorización definidos en el backend.
9. Roles y permisos
Administrador
- Gestiona empleados.
- Importa y administra pedidos.
- Consulta las etiquetas del sistema.
- Consulta la auditoría.
- Exporta las etiquetas a Excel.
- Accede al dashboard administrativo.
Operador
- Genera etiquetas de producción.
- Consulta y administra las etiquetas que le corresponden según las reglas del sistema.
- Reimprime etiquetas.
- Descarga el reporte de su turno.
Los permisos se validan en el backend; la interfaz del frontend también presenta los módulos correspondientes a cada rol.
10. Estructura principal
backend/
├── config/             # Conexión a MongoDB e inicialización de Firebase
├── controllers/        # Lógica de autenticación y operaciones del sistema
├── middlewares/        # Autenticación, autorización y carga de archivos
├── models/             # Modelos de MongoDB
├── routes/              # Rutas de la API REST
├── utils/               # Utilidades y datos iniciales
├── Dockerfile           # Construcción de la imagen del backend
├── docker-compose.yml   # Ejecución del contenedor
├── package.json         # Dependencias y comandos
└── server.js            # Punto de entrada de Express
11. Base de datos
El backend utiliza MongoDB mediante Mongoose. La conexión se configura con MONGO_URI.

Los modelos principales son:
- Empleado: número de empleado, nombre, apellido, turno, rol, correo y contraseña almacenada como hash.
- Pedido: información del pedido, cliente, producto, cantidad, cajas y avance.
- Etiqueta: datos de la etiqueta de producción, pedido, operador, caja y piezas.
- AuditoriaEtiqueta: registro de acciones realizadas sobre las etiquetas.
La base de datos debe estar disponible como servicio externo y permitir conexiones desde el entorno donde se ejecute el backend.
12. Despliegue del proyecto
Los requerimientos de entrega indican desplegar frontend y backend en contenedores dentro de una máquina virtual EC2 de AWS, utilizando Docker Compose. También indican utilizar subdominios para las aplicaciones y Cloudflare o un servicio similar para dirigir las solicitudes hacia la IP de la máquina virtual.

Este repositorio contiene la configuración Docker del backend. La configuración del contenedor frontend y la orquestación conjunta deben estar disponibles en el repositorio o entorno de despliegue para completar esa parte de la entrega.
13. Repositorio
Backend: https://github.com/IMCO67/final-backend