import type { AxiosError } from 'axios';

// Función para extraer mensajes de error del backend
export const extractErrorMessage = (error: unknown): string => {
  if (!error) return 'Error desconocido';

  // Si es un objeto con la estructura personalizada que estamos viendo
  if (typeof error === 'object' && error !== null) {
    const errorObj = error as any;
    
    // Buscar en errors.message (estructura que estamos viendo en los logs)
    if (errorObj.errors?.message && typeof errorObj.errors.message === 'string') {
      return errorObj.errors.message;
    }
    
    // Buscar en errors.error
    if (errorObj.errors?.error && typeof errorObj.errors.error === 'string') {
      return errorObj.errors.error;
    }
    
    // Si es un error de Axios tradicional
    if ('response' in errorObj) {
      const axiosError = errorObj as AxiosError<{
        message?: string | string[];
        error?: string;
        statusCode?: number;
        errors?: {
          message?: string | string[];
          error?: string;
        };
      }>;

      const responseData = axiosError.response?.data;
      
      if (responseData) {
        // Buscar en responseData.errors.message
        if (responseData.errors?.message) {
          if (Array.isArray(responseData.errors.message)) {
            return responseData.errors.message.join(', ');
          }
          if (typeof responseData.errors.message === 'string') {
            return responseData.errors.message;
          }
        }
        
        // Buscar en responseData.errors.error
        if (responseData.errors?.error && typeof responseData.errors.error === 'string') {
          return responseData.errors.error;
        }
        
        // Si el backend envía un array de mensajes de validación directamente
        if (Array.isArray(responseData.message)) {
          return responseData.message.join(', ');
        }
        
        // Si el backend envía un mensaje único directamente
        if (typeof responseData.message === 'string') {
          return responseData.message;
        }
        
        // Si hay un campo 'error' directamente
        if (responseData.error && typeof responseData.error === 'string') {
          return responseData.error;
        }
      }
      
      // Fallback con el status text
      if (axiosError.response?.statusText) {
        return axiosError.response.statusText;
      }
    }
    
    // Buscar mensaje en el nivel raíz del objeto
    if (errorObj.message && typeof errorObj.message === 'string' && errorObj.message !== 'Request failed with status code 400') {
      return errorObj.message;
    }
  }

  // Si es un objeto Error estándar
  if (error instanceof Error) {
    return error.message;
  }

  // Si es un string
  if (typeof error === 'string') {
    return error;
  }

  return 'Error desconocido';
};

// Función para formatear mensajes de validación para mostrar de forma más amigable
export const formatValidationErrors = (message: string): string => {
  // Si contiene múltiples mensajes separados por comas, formatearlos como lista
  if (message.includes(',')) {
    const errors = message.split(',').map(err => err.trim());
    if (errors.length > 1) {
      return `Errores de validación:\n${errors.map(err => `• ${err}`).join('\n')}`;
    }
  }
  
  return message;
};