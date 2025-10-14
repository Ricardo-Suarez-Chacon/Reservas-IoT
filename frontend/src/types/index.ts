// Tipos principales de la aplicación

// Opciones para tipos de edificación
export const TIPOS_EDIFICACION = [
  'Oficina',
  'Casa',
  'Edificio',
  'Centro Comercial',
  'Campestre',
  'Otro'
] as const;

export type TipoEdificacion = typeof TIPOS_EDIFICACION[number];

export interface Lugar {
  id: string; // UUID
  nombre: string;
  sucursalId?: string;
  pais: string;
  ciudad: string;
  tipoEdificacion?: string;
  ubicacion?: {
    // Estructura nueva
    lat?: number;
    lon?: number;
    // Estructura antigua (para compatibilidad)
    latitud?: number;
    longitud?: number;
    direccion?: string;
  } | null;
  created_at?: string;
  updated_at?: string;
}

// Parámetros de consulta para lugares con filtros y paginación
// Estos parámetros coinciden con GetLugaresQueryDto del backend
export interface LugarQueryParams {
  page?: number;
  per_page?: number;
  orderBy?: string; // ej: "pais,ciudad" o "nombre"
  pais?: string;
  ciudad?: string;
  tipoEdificacion?: string;
  search?: string;
  append?: boolean; // Parámetro local para el frontend (no se envía al backend)
}

// Respuesta paginada de lugares
export interface LugaresResponse {
  lugares: Lugar[];
  pagination: {
    page: number;
    per_page: number;
    total: number;
    total_pages: number;
    hasMore: boolean; // Campo calculado para facilitar la UI
  };
}

export interface Espacio {
  id: string; // UUID como string
  nombre: string;
  descripcion: string | null;
  capacidad: number;
  referencia: string | null;
  lugarId: string; // Como viene del backend
  lugar?: Lugar; // Relación opcional
  // Campos adicionales para compatibilidad local
  tipo?: 'reunion' | 'trabajo_compartido';
  precio_por_hora?: number;
  disponible?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface Reserva {
  id: string; // Cambiar a string para UUIDs
  espacioId: string;
  emailCliente: string;
  fechaInicio: string; // ISO string
  fechaFin: string; // ISO string
  estado?: 'confirmada' | 'cancelada' | 'en_progreso';
  notas?: string;
  createdAt?: string;
  updatedAt?: string;
  espacio?: Espacio; // Relación opcional
}

export interface CreateReservaRequest {
  espacioId: string;
  emailCliente: string;
  fechaInicio: string;
  fechaFin: string;
  notas?: string;
}

export interface CreateLugarRequest {
  nombre: string;
  sucursalId?: string;
  pais: string;
  ciudad: string;
  tipoEdificacion?: string;
  // Coordenadas directas (requeridas por el backend)
  lat?: number;
  lon?: number;
  // ubicacion mantenida para compatibilidad con el frontend
  ubicacion?: {
    lat: number;
    lon: number;
  };
}

export interface CreateEspacioRequest {
  nombre: string;
  descripcion?: string;
  capacidad: number;
  referencia?: string;
  lugarId: string; // Como espera el backend
  // Campos opcionales para expansión futura
  tipo?: 'reunion' | 'trabajo_compartido';
  precio_por_hora?: number;
  disponible?: boolean;
}

// Tipos para paginación
export interface PaginationParams {
  page?: number;
  per_page?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
}

// Tipos para IoT (Bonus)
export interface IoTDevice {
  id: string;
  espacio_id: number;
  type: 'sensor' | 'actuator';
  status: 'online' | 'offline';
  last_seen: string;
}

export interface IoTSensorData {
  device_id: string;
  timestamp: string;
  temperature?: number;
  humidity?: number;
  occupancy?: boolean;
  light_level?: number;
}

// Tipos para errores API
export interface ApiError {
  message: string;
  status: number;
  errors?: Record<string, string[]>;
}

// Tipos para el estado de la aplicación
export interface AppState {
  loading: boolean;
  error: string | null;
}