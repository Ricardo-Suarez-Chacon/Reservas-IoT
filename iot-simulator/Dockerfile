FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy source code
COPY . .

# Expose port if needed for health checks
EXPOSE 3001

# Default command (can be overridden)
CMD ["node", "index.js", "--site-id", "SITE_A", "--office-id", "OFFICE_1"]CMD ["node", "index.js"]
