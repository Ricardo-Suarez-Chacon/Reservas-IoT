/**
 * 🌍 Tipos para manejo de ubicaciones geográficas
 * 
 * Define estructuras de datos consistentes para coordenadas GPS
 * y direcciones en todo el sistema.
 */

/**
 * Coordenadas GPS básicas
 */
export interface GeoCoordinates {
  lat: number; // Latitud (-90 a 90)
  lon: number; // Longitud (-180 a 180)
}

/**
 * Dirección física estructurada
 */
export interface PhysicalAddress {
  direccion: string;
  ciudad: string;
  pais: string;
  codigoPostal?: string;
  referencias?: string;
}

/**
 * Ubicación completa que puede incluir coordenadas y/o dirección
 */
export interface GeoLocation {
  coordinates?: GeoCoordinates;
  address?: PhysicalAddress;
  precision?: 'exact' | 'approximate' | 'city' | 'country';
  source?: 'gps' | 'manual' | 'geocoded';
}

/**
 * Tipo union para ubicaciones (retrocompatibilidad)
 */
export type UbicacionType = GeoLocation | GeoCoordinates | null;