import { useCallback, useRef } from 'react';

/**
 * Hook personalizado para debounce sin dependencias externas
 * @param callback Función a ejecutar después del delay
 * @param delay Tiempo en milisegundos a esperar
 * @returns Función debounced
 */
export function useDebounce<T extends (...args: any[]) => any>(
  callback: T,
  delay: number
): (...args: Parameters<T>) => void {
  const timeoutRef = useRef<number>();

  return useCallback(
    (...args: Parameters<T>) => {
      // Cancelar el timeout anterior si existe
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      // Crear nuevo timeout
      timeoutRef.current = setTimeout(() => {
        callback(...args);
      }, delay);
    },
    [callback, delay]
  );
}

/**
 * Hook para crear una versión debounced de una función que se ejecuta inmediatamente la primera vez
 * y luego aplica debounce en las siguientes llamadas
 */
export function useDebounceImmediate<T extends (...args: any[]) => any>(
  callback: T,
  delay: number
): (...args: Parameters<T>) => void {
  const timeoutRef = useRef<number>();
  const isFirstCall = useRef(true);

  return useCallback(
    (...args: Parameters<T>) => {
      // Primera llamada se ejecuta inmediatamente
      if (isFirstCall.current) {
        isFirstCall.current = false;
        callback(...args);
        return;
      }

      // Cancelar el timeout anterior si existe
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      // Crear nuevo timeout para las siguientes llamadas
      timeoutRef.current = setTimeout(() => {
        callback(...args);
      }, delay);
    },
    [callback, delay]
  );
}