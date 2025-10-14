// Constantes de la aplicación

// API Configuration
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
export const API_TOKEN = import.meta.env.VITE_API_TOKEN || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';

// API Endpoints
export const API_ENDPOINTS = {
  BOOKING: '/booking',
  IOT: '/iot', 
  HEALTH: '/health'
} as const;

// MQTT Configuration (para IoT Dashboard)
export const MQTT_BROKER_URL = import.meta.env.VITE_MQTT_BROKER_URL || 'ws://localhost:9001/mqtt'; // WebSocket URL
export const MQTT_TOPICS = {
  SENSOR_DATA: 'iot/sensors/+/data',
  DEVICE_STATUS: 'iot/devices/+/status',
  COMMANDS: 'iot/devices/+/commands'
} as const;

// Rutas de la aplicación
export const ROUTES = {
  HOME: '/',
  USER: '/user',
  ADMIN: '/admin'
} as const;

// Configuración de paginación
export const PAGINATION = {
  DEFAULT_PAGE_SIZE: 10,
  PAGE_SIZE_OPTIONS: [5, 10, 25, 50]
} as const;

// Tipos de espacios
export const ESPACIO_TIPOS = {
  REUNION: 'reunion',
  TRABAJO_COMPARTIDO: 'trabajo_compartido'
} as const;

// Estados de reservas
export const RESERVA_ESTADOS = {
  CONFIRMADA: 'confirmada',
  CANCELADA: 'cancelada',
  EN_PROGRESO: 'en_progreso'
} as const;

// Configuración del dashboard IoT
export const IOT_CONFIG = {
  CHART_UPDATE_INTERVAL: 5000, // 5 segundos
  DATA_RETENTION_MINUTES: 5,   // Últimos 5 minutos
  RECONNECT_INTERVAL: 3000     // 3 segundos para reconexión MQTT
} as const;