import { IsOptional, IsInt, Min, Max, IsString, IsIn } from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

/**
 * 📋 DTO para consultas avanzadas de lugares
 * 
 * Soporta paginación, ordenamiento y filtros para endpoints flexibles
 */
export class GetLugaresQueryDto {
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
    - \`page=3&per_page=10\` - Tercera página con 10 elementos por página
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
    
    Controla cuántos lugares se devuelven por página en consultas paginadas.
    
    📊 **Límites:**
    - Mínimo: 1 elemento por página
    - Máximo: 100 elementos por página  
    - Valor por defecto: 20 si se omite
    
    ⚡ **Recomendaciones:**
    - 10-20: Para interfaces móviles
    - 20-50: Para interfaces web estándar
    - 50-100: Para exportaciones o admin
    
    💡 **Ejemplos:**
    - \`per_page=10\` - 10 lugares por página
    - \`per_page=50\` - 50 lugares por página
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
    description: `**Campos para ordenamiento**
    
    Define el orden de los resultados usando uno o múltiples campos.
    
    🔤 **Campos disponibles:**
    - \`nombre\` - Por nombre del lugar (alfabético)
    - \`pais\` - Por país (alfabético)
    - \`ciudad\` - Por ciudad (alfabético)
    - \`tipoEdificacion\` - Por tipo de edificación
    - \`created_at\` - Por fecha de creación
    
    📝 **Formatos soportados:**
    - Campo único: \`orderBy=nombre\`
    - Múltiples campos: \`orderBy=pais,ciudad\`
    - Con dirección: \`orderBy=pais:asc,nombre:desc\`
    
    ⬆️ **Direcciones:**
    - \`asc\` - Ascendente (A-Z, 1-9) [por defecto]
    - \`desc\` - Descendente (Z-A, 9-1)
    
    💡 **Ejemplos útiles:**
    - \`orderBy=pais,ciudad\` - Agrupa por país, luego por ciudad
    - \`orderBy=tipoEdificacion,nombre\` - Agrupa por tipo, luego alfabético
    - \`orderBy=created_at:desc\` - Más recientes primero
    `,
    example: 'pais,ciudad',
    type: 'string'
  })
  @IsOptional()
  @IsString({ message: 'orderBy debe ser una cadena de texto' })
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value.toLowerCase().trim();
    }
    return value;
  })
  orderBy?: string;

  @ApiPropertyOptional({
    description: `**Filtro por país**
    
    Filtra lugares que pertenezcan a un país específico.
    
    🌍 **Formato:**
    - Texto exacto (case insensitive)
    - Coincidencia parcial soportada
    
    💡 **Ejemplos:**
    - \`pais=Colombia\` - Solo lugares de Colombia
    - \`pais=Panama\` - Solo lugares de Panamá
    `,
    example: 'Colombia',
    type: 'string'
  })
  @IsOptional()
  @IsString({ message: 'El filtro de país debe ser texto' })
  pais?: string;

  @ApiPropertyOptional({
    description: `**Filtro por ciudad**
    
    Filtra lugares que pertenezcan a una ciudad específica.
    
    🏙️ **Formato:**
    - Texto exacto (case insensitive)
    - Coincidencia parcial soportada
    
    💡 **Ejemplos:**
    - \`ciudad=Bogotá\` - Solo lugares de Bogotá
    - \`ciudad=Ciudad de Panama\` - Solo lugares de Ciudad de Panamá
    `,
    example: 'Bogotá',
    type: 'string'
  })
  @IsOptional()
  @IsString({ message: 'El filtro de ciudad debe ser texto' })
  ciudad?: string;

  @ApiPropertyOptional({
    description: `**Filtro por tipo de edificación**
    
    Filtra lugares por su tipo de construcción específico.
    
    🏢 **Tipos válidos:**
    - \`Edificio\` - Construcciones de múltiples pisos
    - \`Casa\` - Viviendas unifamiliares adaptadas
    - \`Oficina\` - Espacios comerciales de oficina
    - \`Campestre\` - Propiedades rurales o suburbanas
    - \`Centro Comercial\` - Espacios en centros comerciales
    - \`Otro\` - Tipos no especificados
    
    💡 **Ejemplos:**
    - \`tipoEdificacion=Edificio\` - Solo edificios
    - \`tipoEdificacion=Casa\` - Solo casas adaptadas
    `,
    example: 'Edificio',
    enum: ['Edificio', 'Casa', 'Oficina', 'Campestre', 'Centro Comercial', 'Otro']
  })
  @IsOptional()
  @IsIn(['Edificio', 'Casa', 'Oficina', 'Campestre', 'Centro Comercial', 'Otro'], {
    message: 'Tipo de edificación debe ser: Edificio, Casa, Oficina, Campestre, Centro Comercial u Otro'
  })
  tipoEdificacion?: string;

  @ApiPropertyOptional({
    description: `**Búsqueda por texto libre**
    
    Realiza búsqueda en múltiples campos usando texto libre.
    
    🔍 **Campos incluidos en búsqueda:**
    - Nombre del lugar
    - País
    - Ciudad
    - ID de sucursal
    
    📝 **Características:**
    - Case insensitive
    - Coincidencia parcial
    - Busca en múltiples campos simultáneamente
    
    💡 **Ejemplos:**
    - \`search=Torre\` - Busca "Torre" en todos los campos
    - \`search=Bogotá\` - Encuentra lugares con "Bogotá" en cualquier campo
    `,
    example: 'Torre Empresarial',
    type: 'string'
  })
  @IsOptional()
  @IsString({ message: 'El término de búsqueda debe ser texto' })
  search?: string;
}