/**
 * 📚 Documentación Swagger para el módulo de Lugares
 * 
 * Archivo centralizado que contiene toda la documentación de la API
 * para mantener los controladores limpios y legibles.
 */

import { ApiOperation, ApiResponse, ApiParam, ApiQuery } from '@nestjs/swagger';

export const LugaresSwaggerDocs = {
  // 📍 CREATE LUGAR
  createLugar: {
    operation: ApiOperation({
      summary: '🏢 Crear nuevo lugar físico',
      description: `
      **Crea un nuevo lugar físico en el sistema**
      
      Registra una nueva ubicación donde se pueden crear espacios reservables.
      Ideal para oficinas, edificios corporativos, casas campestres, etc.
      
      🎯 **Casos de uso principales:**
      - Registro de nuevas sedes corporativas
      - Expansión a nuevas ciudades o países  
      - Apertura de oficinas satélite
      - Espacios temporales o eventos especiales
      
      📋 **Validaciones automáticas:**
      - ✅ Nombre único por ciudad (evita duplicados)
      - ✅ Coordenadas GPS dentro de rangos válidos
      - ✅ Tipo de edificación desde lista predefinida
      - ✅ Formato de campos obligatorios
      
      💡 **Tips de uso:**
      - Incluir coordenadas GPS para mejor localización
      - Usar sucursalId descriptivo para identificación rápida
      - Elegir tipo de edificación apropiado para filtros
      `,
      tags: ['Lugares']
    }),

    responses: {
      created: ApiResponse({
        status: 201,
        description: '✅ **Lugar creado exitosamente**',
        schema: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid', example: '550e8400-e29b-41d4-a716-446655440000' },
            nombre: { type: 'string', example: 'Torre Empresarial Zona Rosa' },
            sucursalId: { type: 'string', example: 'COL_BOG_TORRE_01' },
            pais: { type: 'string', example: 'Colombia' },
            ciudad: { type: 'string', example: 'Bogotá' },
            tipoEdificacion: { type: 'string', example: 'Edificio' },
            ubicacion: {
              type: 'object',
              properties: {
                lat: { type: 'number', example: 4.6097 },
                lon: { type: 'number', example: -74.0817 }
              }
            }
          }
        }
      }),

      badRequest: ApiResponse({
        status: 400,
        description: '❌ **Error de validación**',
        schema: {
          type: 'object',
          properties: {
            message: {
              type: 'array',
              items: { type: 'string' },
              example: [
                'El nombre es obligatorio',
                'El país debe ser una cadena de texto',
                'ubicacion.La latitud debe estar entre -90° y 90°'
              ]
            },
            error: { type: 'string', example: 'Bad Request' },
            statusCode: { type: 'number', example: 400 }
          }
        }
      }),

      unauthorized: ApiResponse({
        status: 401,
        description: '🔒 **API Key inválida o faltante**',
        schema: {
          type: 'object',
          properties: {
            message: { type: 'string', example: 'API Key inválida o faltante. Acceso denegado.' },
            error: { type: 'string', example: 'Unauthorized' },
            statusCode: { type: 'number', example: 401 }
          }
        }
      })
    }
  },

  // 📋 LIST LUGARES CON OPCIONES AVANZADAS
  getLugares: {
    operation: ApiOperation({
      summary: '📋 Obtener lugares con opciones avanzadas',
      description: `
      **Lista lugares con paginación, ordenamiento, filtros y búsqueda libre**
      
      Sistema completo de consulta que soporta múltiples opciones para obtener
      exactamente los lugares que necesitas con el formato que prefieres.
      
      🎯 **Casos de uso principales:**
      - Dashboard administrativo con tabla paginada
      - Selección de ubicación con búsqueda en tiempo real
      - Reportes ordenados por país/ciudad
      - Análisis de tipos de edificación
      - Exports masivos con filtros específicos
      
      🚀 **Funcionalidades disponibles:**
      
      **📄 Paginación:**
      - \`page=1&per_page=20\` - Control total de páginas
      - Metadata completa (total, páginas, navegación)
      
      **📊 Ordenamiento:**
      - \`orderBy=pais,ciudad\` - Por múltiples campos
      - \`orderBy=nombre:desc\` - Con dirección específica
      - Campos: nombre, pais, ciudad, tipoEdificacion
      
      **🎯 Filtros:**
      - \`pais=Colombia\` - Por país específico
      - \`ciudad=Bogotá\` - Por ciudad específica
      - \`tipoEdificacion=Edificio\` - Por tipo de construcción
      
      **🔍 Búsqueda libre:**
      - \`search=Torre\` - Busca en nombre, país, ciudad, sucursalId
      
      **💡 Ejemplos de URLs completas:**
      \`\`\`
      GET /lugares                              // Todos (compatible)
      GET /lugares?page=1&per_page=20          // Paginado
      GET /lugares?orderBy=pais,ciudad         // Ordenado
      GET /lugares?page=1&per_page=20&orderBy=pais,ciudad  // Completo
      GET /lugares?pais=Colombia&search=Torre&orderBy=nombre
      \`\`\`
      
      📊 **Respuesta incluye:**
      - Array de lugares encontrados
      - Metadatos de paginación completos
      - Información de filtros aplicados
      - Detalles de ordenamiento usado
      - Timestamp y tiempo de ejecución
      `,
      tags: ['Lugares']
    }),

    queries: {
      page: ApiQuery({
        name: 'page',
        description: '📄 **Número de página** (mínimo: 1)',
        required: false,
        type: Number,
        example: 1
      }),
      per_page: ApiQuery({
        name: 'per_page',
        description: '📊 **Elementos por página** (1-100, defecto: 20)',
        required: false,
        type: Number,
        example: 20
      }),
      orderBy: ApiQuery({
        name: 'orderBy',
        description: '🔤 **Ordenamiento** (campo1:asc,campo2:desc)',
        required: false,
        type: String,
        example: 'pais,ciudad'
      }),
      pais: ApiQuery({
        name: 'pais',
        description: '🌍 **Filtro por país**',
        required: false,
        type: String,
        example: 'Colombia'
      }),
      ciudad: ApiQuery({
        name: 'ciudad',
        description: '🏙️ **Filtro por ciudad**',
        required: false,
        type: String,
        example: 'Bogotá'
      }),
      tipoEdificacion: ApiQuery({
        name: 'tipoEdificacion',
        description: '🏢 **Filtro por tipo de edificación**',
        required: false,
        enum: ['Edificio', 'Casa', 'Oficina', 'Campestre', 'Centro Comercial', 'Otro'],
        example: 'Edificio'
      }),
      search: ApiQuery({
        name: 'search',
        description: '🔍 **Búsqueda libre** (nombre, país, ciudad, sucursalId)',
        required: false,
        type: String,
        example: 'Torre Empresarial'
      })
    },

    responses: {
      success: ApiResponse({
        status: 200,
        description: '✅ **Consulta ejecutada exitosamente**',
        schema: {
          type: 'object',
          properties: {
            data: {
              type: 'array',
              description: 'Lista de lugares encontrados',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string', format: 'uuid', example: '550e8400-e29b-41d4-a716-446655440000' },
                  nombre: { type: 'string', example: 'Torre Empresarial Zona Rosa' },
                  sucursalId: { type: 'string', example: 'COL_BOG_TORRE_01' },
                  pais: { type: 'string', example: 'Colombia' },
                  ciudad: { type: 'string', example: 'Bogotá' },
                  tipoEdificacion: { type: 'string', example: 'Edificio' },
                  ubicacion: {
                    type: 'object',
                    nullable: true,
                    properties: {
                      lat: { type: 'number', example: 4.6097 },
                      lon: { type: 'number', example: -74.0817 }
                    }
                  }
                }
              }
            },
            pagination: {
              type: 'object',
              description: 'Metadatos de paginación',
              properties: {
                currentPage: { type: 'number', example: 1 },
                perPage: { type: 'number', example: 20 },
                total: { type: 'number', example: 150 },
                totalPages: { type: 'number', example: 8 },
                hasPrevious: { type: 'boolean', example: false },
                hasNext: { type: 'boolean', example: true },
                previousPage: { type: 'number', nullable: true, example: null },
                nextPage: { type: 'number', nullable: true, example: 2 }
              }
            },
            sort: {
              type: 'object',
              nullable: true,
              description: 'Información de ordenamiento aplicado',
              properties: {
                fields: { type: 'array', items: { type: 'string' }, example: ['pais', 'ciudad'] },
                directions: { type: 'array', items: { type: 'string' }, example: ['asc', 'asc'] },
                description: { type: 'string', example: 'pais:asc, ciudad:asc' }
              }
            },
            filters: {
              type: 'object',
              nullable: true,
              description: 'Filtros aplicados',
              properties: {
                pais: { type: 'string', example: 'Colombia' },
                ciudad: { type: 'string', example: 'Bogotá' },
                tipoEdificacion: { type: 'string', example: 'Edificio' },
                search: { type: 'string', example: 'Torre' },
                hasFilters: { type: 'boolean', example: true },
                activeFiltersCount: { type: 'number', example: 2 }
              }
            },
            timestamp: { type: 'string', format: 'date-time', example: '2024-01-15T10:30:00.000Z' },
            executionTimeMs: { type: 'number', example: 45 }
          }
        }
      })
    }
  },

  // 🔍 GET LUGAR BY ID
  getLugarById: {
    operation: ApiOperation({
      summary: '🔍 Buscar lugar por ID',
      description: `
      **Obtiene la información detallada de un lugar específico**
      
      Busca y retorna todos los datos de un lugar usando su identificador único.
      Útil para mostrar detalles completos antes de crear espacios o realizar operaciones específicas.
      
      🎯 **Casos de uso:**
      - Vista detallada de lugar antes de crear espacios
      - Verificación de datos antes de actualizaciones
      - Consulta de coordenadas GPS para mapas
      - Validación de existencia antes de operaciones
      
      📋 **Datos retornados:**
      - Información completa del lugar
      - Coordenadas GPS si están disponibles
      - Metadata de creación y modificación
      `,
      tags: ['Lugares']
    }),

    params: {
      id: ApiParam({
        name: 'id',
        description: 'Identificador único del lugar (UUID)',
        example: '550e8400-e29b-41d4-a716-446655440000'
      })
    },

    responses: {
      success: ApiResponse({
        status: 200,
        description: '✅ **Lugar encontrado**',
        schema: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid', example: '550e8400-e29b-41d4-a716-446655440000' },
            nombre: { type: 'string', example: 'Torre Empresarial Zona Rosa' },
            sucursalId: { type: 'string', example: 'COL_BOG_TORRE_01' },
            pais: { type: 'string', example: 'Colombia' },
            ciudad: { type: 'string', example: 'Bogotá' },
            tipoEdificacion: { type: 'string', example: 'Edificio' },
            ubicacion: {
              type: 'object',
              nullable: true,
              properties: {
                lat: { type: 'number', example: 4.6097 },
                lon: { type: 'number', example: -74.0817 }
              }
            }
          }
        }
      }),

      notFound: ApiResponse({
        status: 404,
        description: '🔍 **Lugar no encontrado**',
        schema: {
          type: 'object',
          properties: {
            message: { type: 'string', example: 'Lugar con ID 550e8400-e29b-41d4-a716-446655440000 no encontrado' },
            error: { type: 'string', example: 'Not Found' },
            statusCode: { type: 'number', example: 404 }
          }
        }
      })
    }
  },

  // 🔄 UPDATE LUGAR
  updateLugar: {
    operation: ApiOperation({
      summary: '🔄 Actualizar lugar existente',
      description: `
      **Modifica la información de un lugar existente**
      
      Permite actualizar cualquier campo de un lugar de forma parcial.
      Solo los campos enviados serán modificados, el resto permanece igual.
      
      🎯 **Casos de uso comunes:**
      - Actualizar coordenadas GPS tras verificación
      - Cambiar nombre tras reorganización empresarial
      - Modificar tipo de edificación tras remodelación
      - Actualizar sucursalId por nuevos estándares
      
      ⚠️ **Consideraciones importantes:**
      - Los espacios asociados mantienen la referencia
      - Las reservas existentes no se ven afectadas
      - Validaciones aplicadas a campos modificados
      
      💡 **Buenas prácticas:**
      - Enviar solo campos que realmente cambian
      - Verificar espacios dependientes antes de cambios grandes
      - Documentar razón del cambio en sistemas de auditoría
      `,
      tags: ['Lugares']
    }),

    responses: {
      success: ApiResponse({
        status: 200,
        description: '✅ **Lugar actualizado exitosamente**',
        schema: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid', example: '550e8400-e29b-41d4-a716-446655440000' },
            nombre: { type: 'string', example: 'Torre Empresarial Zona Rosa - Renovada' },
            sucursalId: { type: 'string', example: 'COL_BOG_TORRE_01' },
            pais: { type: 'string', example: 'Colombia' },
            ciudad: { type: 'string', example: 'Bogotá' },
            tipoEdificacion: { type: 'string', example: 'Oficina' },
            ubicacion: {
              type: 'object',
              properties: {
                lat: { type: 'number', example: 4.6097 },
                lon: { type: 'number', example: -74.0817 }
              }
            }
          }
        }
      })
    }
  },

  // 🗑️ DELETE LUGAR
  deleteLugar: {
    operation: ApiOperation({
      summary: '🗑️ Eliminar lugar',
      description: `
      **Elimina un lugar del sistema**
      
      ⚠️ **OPERACIÓN IRREVERSIBLE** - Elimina permanentemente el lugar.
      
      🔄 **Validaciones automáticas:**
      - Verifica que no tenga espacios asociados
      - Confirma que no hay reservas activas pendientes
      - Valida permisos de eliminación del usuario
      
      🎯 **Casos de uso:**
      - Cierre definitivo de oficinas o sedes
      - Limpieza de lugares de prueba
      - Corrección de registros duplicados erróneos
      
      💡 **Alternativa recomendada:**
      - Considerar "desactivación" en lugar de eliminación
      - Archivar para mantener historial de auditoría
      - Usar flags de estado en lugar de eliminación física
      `,
      tags: ['Lugares']
    }),

    responses: {
      success: ApiResponse({
        status: 204,
        description: '✅ **Lugar eliminado exitosamente** (sin contenido)'
      }),

      conflict: ApiResponse({
        status: 409,
        description: '⚠️ **Conflicto - No se puede eliminar**',
        schema: {
          type: 'object',
          properties: {
            message: { type: 'string', example: 'No se puede eliminar el lugar porque tiene espacios asociados' },
            error: { type: 'string', example: 'Conflict' },
            statusCode: { type: 'number', example: 409 }
          }
        }
      })
    }
  },

  // 🔒 COMMON RESPONSES
  commonResponses: {
    unauthorized: ApiResponse({
      status: 401,
      description: '🔒 **API Key inválida o faltante**',
      schema: {
        type: 'object',
        properties: {
          message: { type: 'string', example: 'API Key inválida o faltante. Acceso denegado.' },
          error: { type: 'string', example: 'Unauthorized' },
          statusCode: { type: 'number', example: 401 }
        }
      }
    })
  }
};