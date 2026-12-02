# Imagen ligera oficial de Node.js 24
FROM node:24-alpine

# Directorio de trabajo dentro del contenedor
WORKDIR /app

# Copiar primero dependencias para aprovechar la caché de Docker
COPY package*.json ./

# Instalar solo dependencias de producción (sin nodemon)
RUN npm install --omit=dev

# Copiar el resto del código del backend
COPY . .

# Exponer el puerto en el que escucha Express
EXPOSE 8000

# Comando de inicio en producción
CMD ["node", "server.js"]