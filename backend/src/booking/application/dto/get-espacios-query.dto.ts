import { IsOptional, IsString, IsInt, Min, Max } from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

/**
 * 🏠 DTO para consultas de espacios con filtros avanzados
 * 
 * Soporta filtrado por lugar específico y paginación
 */
export class GetEspaciosQueryDto {
  @ApiPropertyOptional({
    description: `**Filtro por lugar específico**
    
    Filtra espacios que pertenezcan a un lugar específico usando el ID del lugar.
    
    🏢 **Funcionalidad:**
    - Cuando se proporciona, solo retorna espacios del lugar especificado
    - Mejora significativamente el rendimiento al reducir resultados
    - Útil para interfaces que muestran espacios por ubicación
    
    📍 **Caso de uso típico:**
    - Usuario selecciona un lugar en un mapa o lista
    - Frontend solicita solo los espacios de ese lugar específico
    - Reduce transferencia de datos y mejora UX
    
    💡 **Ejemplos:**
    - \`lugarId=a1b2c3d4-e5f6-7890-abcd-ef1234567890\` - Solo espacios de este lugar
    - Sin \`lugarId\` - Todos los espacios (comportamiento actual)
    `,
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    type: 'string',
    format: 'uuid'
  })
  @IsOptional()
  @IsString({ message: 'lugarId debe ser una cadena de texto válida' })
  lugarId?: string;

  @ApiPropertyOptional({
    description: `**Número de página para paginación**
    
    Especifica qué página de resultados devolver cuando se usa paginación.
    
    📄 **Comportamiento:**
    - Valor mínimo: 1 (primera página)
    - Valor por defecto: 1 si se omite
    - Se combina con \`per_page\` para calcular offset
    
    💡 **Ejemplos:**
    - \`page=1\` - Primera página de resultados
    - \`page=2\` - Segunda página de resultados
    `,
    example: 1,
    minimum: 1,
    type: 'integer'
  })
  @IsOptional()
  @IsInt({ message: 'La página debe ser un número entero' })
  @Min(1, { message: 'La página debe ser mayor a 0' })
  @Type(() => Number)
  page?: number = 1;

  @ApiPropertyOptional({
    description: `**Elementos por página**
    
    Controla cuántos espacios se devuelven por página en consultas paginadas.
    
    📊 **Límites:**
    - Mínimo: 1 elemento por página
    - Máximo: 100 elementos por página  
    - Valor por defecto: 20 si se omite
    
    ⚡ **Recomendaciones:**
    - 10-20: Para interfaces móviles
    - 20-50: Para interfaces web estándar
    - 50-100: Para exportaciones o admin
    
    💡 **Ejemplos:**
    - \`per_page=10\` - 10 espacios por página
    - \`per_page=50\` - 50 espacios por página
    `,
    example: 20,
    minimum: 1,
    maximum: 100,
    type: 'integer'
  })
  @IsOptional()
  @IsInt({ message: 'per_page debe ser un número entero' })
  @Min(1, { message: 'per_page debe ser mayor a 0' })
  @Max(100, { message: 'per_page no puede ser mayor a 100' })
  @Type(() => Number)
  per_page?: number = 20;

  @ApiPropertyOptional({
    description: `**Incluir información del lugar**
    
    Determina si se debe incluir información completa del lugar en la respuesta.
    
    📋 **Opciones:**
    - \`true\` - Incluye datos completos del lugar (nombre, país, ciudad, etc.)
    - \`false\` - Solo incluye el ID del lugar (más rápido)
    - Por defecto: \`true\` para mejor experiencia de usuario
    
    ⚡ **Performance:**
    - \`includeLugar=false\` es más rápido para listas simples
    - \`includeLugar=true\` evita consultas adicionales en el frontend
    
    💡 **Ejemplos:**
    - \`includeLugar=true\` - Datos completos del lugar
    - \`includeLugar=false\` - Solo IDs para performance
    `,
    example: true,
    type: 'boolean'
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value.toLowerCase() === 'true';
    }
    return Boolean(value);
  })
  includeLugar?: boolean = true;
}