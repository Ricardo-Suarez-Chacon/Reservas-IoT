# /backend/Dockerfile (Ajustado para Yarn)
FROM node:20-alpine

# Crea el directorio de trabajo
WORKDIR /app

# Copia los archivos de configuración de dependencias de Yarn
COPY package.json yarn.lock ./

# Instala dependencias usando Yarn
RUN yarn install --frozen-lockfile

# Copia el resto de la aplicación
COPY . .

# Construye la aplicación TypeScript
RUN yarn run build

# Expone el puerto por defecto de NestJS
EXPOSE 3000

# Comando para iniciar la aplicación en modo desarrollo (Hot Reloading)
CMD ["yarn", "run", "start:dev"]