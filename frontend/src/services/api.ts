import axios, { type AxiosError } from 'axios';
import { API_BASE_URL, API_TOKEN, API_ENDPOINTS } from '../utils/constants';
import type { 
  Lugar, 
  Espacio, 
  Reserva, 
  CreateReservaRequest, 
  CreateLugarRequest, 
  CreateEspacioRequest,
  PaginationParams,
  PaginatedResponse,
  ApiError,
  LugarQueryParams,
  LugaresResponse
} from '../types';

// Configuración base de axios
const createApiInstance = (endpoint: string, requiresAuth: boolean = true) => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };
  
  if (requiresAuth) {
    headers['x-api-key'] = API_TOKEN;
  }
  
  return axios.create({
    baseURL: `${API_BASE_URL}${endpoint}`,
    headers
  });
};

// Instancias específicas para cada módulo
const bookingApi = createApiInstance(API_ENDPOINTS.BOOKING);
const iotApi = createApiInstance(API_ENDPOINTS.IOT);
const healthApi = createApiInstance(API_ENDPOINTS.HEALTH, false); // Health no requiere autenticación

// Interceptor para manejo de errores (aplicar a todas las instancias)
const setupErrorInterceptor = (apiInstance: any) => {
  apiInstance.interceptors.response.use(
    (response: any) => response,
    (error: AxiosError) => {
      console.error('API Error Details:', {
        message: error.message,
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        config: {
          method: error.config?.method,
          url: error.config?.url,
          data: error.config?.data
        }
      });
      
      const apiError: ApiError = {
        message: error.message || 'Error desconocido',
        status: error.response?.status || 500,
        errors: error.response?.data as Record<string, string[]>
      };
      return Promise.reject(apiError);
    }
  );
};

// Aplicar interceptores
setupErrorInterceptor(bookingApi);
setupErrorInterceptor(iotApi);
setupErrorInterceptor(healthApi);

// Servicios API

// === LUGARES === (usando bookingApi)
export const lugaresService = {
  // Método mejorado que soporta parámetros opcionales
  getAll: (params?: LugarQueryParams): Promise<LugaresResponse> => {
    console.log('lugaresService.getAll - Parámetros recibidos:', params);
    return bookingApi.get<any>('/lugares', { params }).then(res => {
      console.log('lugaresService.getAll - Respuesta del backend:', res.data);
      // El backend devuelve: { data: [...], pagination: { currentPage, perPage, total, totalPages } }
      // Necesitamos mapear a: { lugares: [...], pagination: { page, per_page, total, total_pages, hasMore } }
      const response: LugaresResponse = {
        lugares: res.data?.data || [],
        pagination: {
          page: res.data?.pagination?.currentPage || 1,
          per_page: res.data?.pagination?.perPage || 20,
          total: res.data?.pagination?.total || 0,
          total_pages: res.data?.pagination?.totalPages || 1,
          hasMore: res.data?.pagination?.hasNext || false
        }
      };
      
      return response;
    }).catch(error => {
      console.error('Error in lugaresService.getAll:', error);
      // Retornar una respuesta vacía en caso de error
      return {
        lugares: [],
        pagination: {
          page: 1,
          per_page: 20,
          total: 0,
          total_pages: 1,
          hasMore: false
        }
      };
    });
  },
  
  // Método legacy para retrocompatibilidad (mantener por ahora)
  getAllSimple: (): Promise<Lugar[]> => 
    bookingApi.get<any>('/lugares').then(res => {
      // El backend devuelve: { data: [...] }
      // Necesitamos mapear a: Lugar[]
      return res.data?.data || [];
    }).catch(error => {
      console.error('Error in lugaresService.getAllSimple:', error);
      return []; // Retornar array vacío en caso de error
    }),
  
  getById: (id: string): Promise<Lugar> => 
    bookingApi.get<{lugar: Lugar}>(`/lugares/${id}`).then(res => res.data.lugar),
  
  create: (lugar: CreateLugarRequest): Promise<Lugar> => 
    bookingApi.post<Lugar>('/lugares', lugar).then(res => res.data),
  
  update: (id: string, lugar: Partial<CreateLugarRequest>): Promise<Lugar> => 
    bookingApi.put<Lugar>(`/lugares/${id}`, lugar).then(res => res.data),
  
  delete: (id: string): Promise<void> => 
    bookingApi.delete(`/lugares/${id}`).then(() => undefined)
};

// === ESPACIOS === (usando bookingApi)
export const espaciosService = {
  getAll: (): Promise<Espacio[]> => 
    bookingApi.get<{data: Espacio[]}>('/espacios').then(res => res.data.data),
  
  getByLugar: (lugarId: string): Promise<Espacio[]> => 
    bookingApi.get<any>('/espacios', { params: { lugarId } }).then(res => {
      try {
        // El backend ahora soporta filtrado por lugarId y devuelve estructura similar a lugares
        const espacios = res.data?.data;
        
        if (!Array.isArray(espacios)) {
          return [];
        }
        
        return espacios;
      } catch (error) {
        return [];
      }
    }).catch(() => {
      return []; // Retornar array vacío en caso de error
    }),

  getByLugarWithPagination: (lugarId: string, page: number = 1, perPage: number = 5): Promise<{ espacios: Espacio[], pagination: any }> =>
    bookingApi.get<any>('/espacios', { 
      params: { 
        lugarId, 
        page, 
        per_page: perPage 
      } 
    }).then(res => {
      try {
        let espacios = [];
        let paginationData = {};

        // Verificar si el backend devuelve paginación real o solo un array
        if (res.data?.data && res.data?.pagination) {
          // El backend sí devuelve paginación (nuevo formato)
          espacios = res.data.data || [];
          paginationData = {
            currentPage: res.data.pagination.currentPage || page,
            totalPages: res.data.pagination.totalPages || 1,
            totalCount: res.data.pagination.total || espacios.length
          };
        } else if (res.data?.data && res.data?.current_page !== undefined) {
          // El backend devuelve paginación (formato antiguo)
          espacios = res.data.data || [];
          paginationData = {
            currentPage: res.data.current_page || page,
            totalPages: res.data.last_page || 1,
            totalCount: res.data.total || espacios.length
          };
        } else if (Array.isArray(res.data?.data)) {
          // El backend devuelve solo un array - simular paginación en frontend
          const allEspacios = res.data.data;
          const startIndex = (page - 1) * perPage;
          const endIndex = startIndex + perPage;
          
          espacios = allEspacios.slice(startIndex, endIndex);
          paginationData = {
            currentPage: page,
            totalPages: Math.ceil(allEspacios.length / perPage),
            totalCount: allEspacios.length
          };
        } else if (Array.isArray(res.data)) {
          // El backend devuelve directamente un array - simular paginación
          const allEspacios = res.data;
          const startIndex = (page - 1) * perPage;
          const endIndex = startIndex + perPage;
          
          espacios = allEspacios.slice(startIndex, endIndex);
          paginationData = {
            currentPage: page,
            totalPages: Math.ceil(allEspacios.length / perPage),
            totalCount: allEspacios.length
          };
        }
        
        return { espacios, pagination: paginationData };
      } catch (error) {
        return { 
          espacios: [], 
          pagination: { currentPage: 1, totalPages: 1, totalCount: 0 } 
        };
      }
    }).catch(() => {
      return { 
        espacios: [], 
        pagination: { currentPage: 1, totalPages: 1, totalCount: 0 } 
      };
    }),
  
  getById: (id: string): Promise<Espacio> => 
    bookingApi.get<Espacio>(`/espacios/${id}`).then(res => res.data),
  
  create: (espacio: CreateEspacioRequest): Promise<Espacio> => 
    bookingApi.post<Espacio>('/espacios', espacio).then(res => res.data),
  
  update: (id: string, espacio: Partial<CreateEspacioRequest>): Promise<Espacio> => 
    bookingApi.put<Espacio>(`/espacios/${id}`, espacio).then(res => res.data),
  
  delete: (id: string): Promise<void> => 
    bookingApi.delete(`/espacios/${id}`).then(() => undefined)
};

// === RESERVAS === (usando bookingApi)
export const reservasService = {
  getAll: (params?: PaginationParams): Promise<PaginatedResponse<Reserva>> => {
    console.log('reservasService.getAll - Params:', params);
    return bookingApi.get<any>('/reservas', { params }).then(res => {
      console.log('reservasService.getAll - Respuesta completa:', res.data);
      
      // Manejar diferentes formatos de respuesta
      let result: PaginatedResponse<Reserva>;
      
      if (res.data?.data && Array.isArray(res.data.data)) {
        // Formato paginado estándar
        result = res.data;
      } else if (res.data?.reservas && Array.isArray(res.data.reservas)) {
        // Formato con property "reservas"
        result = {
          data: res.data.reservas,
          current_page: res.data.current_page || 1,
          per_page: res.data.per_page || 10,
          total: res.data.total || res.data.reservas.length,
          last_page: res.data.last_page || 1
        };
      } else if (Array.isArray(res.data)) {
        // Array directo
        result = {
          data: res.data,
          current_page: 1,
          per_page: res.data.length,
          total: res.data.length,
          last_page: 1
        };
      } else {
        // Fallback
        result = {
          data: [],
          current_page: 1,
          per_page: 10,
          total: 0,
          last_page: 1
        };
      }
      
      console.log('reservasService.getAll - Resultado procesado:', result);
      return result;
    }).catch(error => {
      console.error('reservasService.getAll - Error:', error);
      throw error;
    });
  },
  
  getById: (id: string): Promise<Reserva> => 
    bookingApi.get<Reserva>(`/reservas/${id}`).then(res => res.data),
  
  getByEspacioAndDate: (espacioId: string, fecha: string): Promise<Reserva[]> =>
    bookingApi.get<PaginatedResponse<Reserva>>('/reservas', { 
      params: { espacioId, fecha } 
    }).then(res => res.data.data || []),
  
  create: (reserva: CreateReservaRequest): Promise<Reserva> => 
    bookingApi.post<Reserva>('/reservas', reserva).then(res => res.data),
  
  update: (id: string, reserva: Partial<CreateReservaRequest>): Promise<Reserva> => 
    bookingApi.put<Reserva>(`/reservas/${id}`, reserva).then(res => res.data),
  
  cancel: (id: string): Promise<void> => 
    bookingApi.delete(`/reservas/${id}/cancel`).then(() => undefined),
  
  delete: (id: string): Promise<void> => 
    bookingApi.delete(`/reservas/${id}`).then(() => undefined)
};

// === IOT === (usando iotApi)
export const iotService = {
  getSensorData: (sensorId?: string): Promise<any> => 
    iotApi.get(`/sensors${sensorId ? `/${sensorId}` : ''}`).then(res => res.data),
  
  getDeviceStatus: (deviceId?: string): Promise<any> => 
    iotApi.get(`/devices${deviceId ? `/${deviceId}/status` : ''}`).then(res => res.data),
  
  sendCommand: (deviceId: string, command: any): Promise<any> => 
    iotApi.post(`/devices/${deviceId}/commands`, command).then(res => res.data)
};

// === HEALTH === (usando healthApi)
export const healthService = {
  check: (): Promise<{status: string, timestamp: string}> => 
    healthApi.get('/').then(res => res.data)
};

// Exportar las instancias de API para uso directo si es necesario
export { bookingApi, iotApi, healthApi };

// Mantener compatibilidad con el export default
export default bookingApi;