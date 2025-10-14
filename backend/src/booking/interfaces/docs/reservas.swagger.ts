/**
 * 📚 Documentación Swagger para el módulo de Reservas
 * 
 * Archivo centralizado con toda la documentación API de reservas
 * para mantener controladores organizados y legibles.
 */

import { ApiOperation, ApiResponse, ApiParam, ApiQuery } from '@nestjs/swagger';

export const ReservasSwaggerDocs = {
  // 📋 LIST RESERVAS
  getReservas: {
    operation: ApiOperation({
      summary: '📋 Listar reservas del sistema',
      description: `
      **Lista todas las reservas con información completa**
      
      Retorna lista paginada de reservas con datos del espacio y lugar
      asociados para vista completa del sistema de reservas.
      
      🎯 **Casos de uso:**
      - Dashboard de administración de reservas
      - Consulta de ocupación por períodos
      - Reportes de utilización de espacios
      - Seguimiento de reservas por usuario o departamento
      
      📊 **Información incluida:**
      - Datos completos de la reserva (fechas, responsable)
      - Información del espacio reservado
      - Datos del lugar para contexto geográfico
      - Estados y metadata de la reserva
      `,
      tags: ['Reservas']
    }),

    query: {
      page: ApiQuery({
        name: 'page',
        required: false,
        description: 'Número de página (inicia en 1)',
        example: 1
      }),
      pageSize: ApiQuery({
        name: 'pageSize',
        required: false,
        description: 'Elementos por página (máximo 100)',
        example: 20
      })
    },

    responses: {
      success: ApiResponse({
        status: 200,
        description: '✅ **Lista de reservas obtenida exitosamente**',
        schema: {
          type: 'object',
          properties: {
            reservas: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string', format: 'uuid', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' },
                  espacioId: { type: 'string', format: 'uuid' },
                  espacio: {
                    type: 'object',
                    properties: {
                      id: { type: 'string' },
                      nombre: { type: 'string', example: 'Sala de Juntas Ejecutiva' },
                      capacidad: { type: 'number', example: 12 },
                      lugar: {
                        type: 'object',
                        properties: {
                          nombre: { type: 'string', example: 'Torre Empresarial Premium' },
                          ciudad: { type: 'string', example: 'Bogotá' },
                          pais: { type: 'string', example: 'Colombia' }
                        }
                      }
                    }
                  },
                  fechaInicio: { type: 'string', format: 'date-time', example: '2024-12-15T10:00:00-05:00' },
                  fechaFin: { type: 'string', format: 'date-time', example: '2024-12-15T12:00:00-05:00' },
                  emailCliente: { type: 'string', format: 'email', example: 'maria.garcia@empresa.com' },
                  estado: { type: 'string', example: 'confirmada' }
                }
              }
            },
            total: { type: 'number', example: 45 },
            page: { type: 'number', example: 1 },
            pageSize: { type: 'number', example: 20 }
          }
        }
      })
    }
  },

  // 🔍 GET RESERVA BY ID
  getReservaById: {
    operation: ApiOperation({
      summary: '🔍 Buscar reserva específica',
      description: `
      **Obtiene información detallada de una reserva específica**
      
      Incluye todos los datos de la reserva con información completa
      del espacio y lugar para contexto total.
      
      🎯 **Casos de uso:**
      - Vista detallada antes de modificar reserva
      - Confirmación de datos para check-in
      - Información para notificaciones y recordatorios
      - Auditoría y seguimiento de reservas específicas
      
      📋 **Datos completos incluidos:**
      - Fechas y horarios exactos de la reserva
      - Información del responsable de la reserva
      - Detalles completos del espacio (capacidad, equipamiento)
      - Ubicación exacta del lugar (coordenadas GPS)
      `,
      tags: ['Reservas']
    }),

    params: {
      id: ApiParam({
        name: 'id',
        description: 'Identificador único de la reserva (UUID)',
        example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'
      })
    },

    responses: {
      success: ApiResponse({
        status: 200,
        description: '✅ **Reserva encontrada**',
        schema: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' },
            espacioId: { type: 'string', format: 'uuid' },
            espacio: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                nombre: { type: 'string', example: 'Sala de Juntas Ejecutiva' },
                capacidad: { type: 'number', example: 12 },
                descripcion: { type: 'string', example: 'Sala premium con capacidad para 12 personas...' },
                lugar: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    nombre: { type: 'string', example: 'Torre Empresarial Premium' },
                    sucursalId: { type: 'string', example: 'COL_BOG_PREMIUM_001' },
                    pais: { type: 'string', example: 'Colombia' },
                    ciudad: { type: 'string', example: 'Bogotá' },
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
              }
            },
            fechaInicio: { type: 'string', format: 'date-time', example: '2024-12-15T10:00:00-05:00' },
            fechaFin: { type: 'string', format: 'date-time', example: '2024-12-15T12:00:00-05:00' },
            emailCliente: { type: 'string', format: 'email', example: 'maria.garcia@empresa.com' },
            estado: { type: 'string', example: 'confirmada' }
          }
        }
      }),

      notFound: ApiResponse({
        status: 404,
        description: '🔍 **Reserva no encontrada**',
        schema: {
          type: 'object',
          properties: {
            message: { type: 'string', example: 'Reserva con ID a1b2c3d4-e5f6-7890-abcd-ef1234567890 no encontrada' },
            error: { type: 'string', example: 'Not Found' },
            statusCode: { type: 'number', example: 404 }
          }
        }
      })
    }
  },

  // 🔄 UPDATE RESERVA
  updateReserva: {
    operation: ApiOperation({
      summary: '🔄 Modificar/reprogramar reserva',
      description: `
      **Actualiza información de una reserva existente**
      
      Permite reprogramar fechas, cambiar responsable o modificar
      detalles de una reserva previamente confirmada.
      
      🎯 **Casos de uso comunes:**
      - Reprogramar reunión por cambio de agenda
      - Cambiar responsable de la reserva
      - Extender o reducir duración de la reserva
      - Actualizar información de contacto
      
      📋 **Validaciones de negocio:**
      - Verificar disponibilidad en nuevas fechas
      - Validar que el espacio siga existiendo
      - Confirmar capacidad para nuevos requerimientos
      - Respetar políticas de cancelación/modificación
      
      ⚠️ **Consideraciones importantes:**
      - Cambios de fecha pueden afectar disponibilidad
      - Notificar a participantes sobre modificaciones
      - Validar permisos para modificar reserva ajena
      - Verificar restricciones de tiempo mínimo de aviso
      `,
      tags: ['Reservas']
    }),

    responses: {
      success: ApiResponse({
        status: 200,
        description: '✅ **Reserva actualizada exitosamente**',
        schema: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            espacioId: { type: 'string', format: 'uuid' },
            espacio: { type: 'object' },
            fechaInicio: { type: 'string', format: 'date-time', example: '2024-12-16T10:00:00-05:00' },
            fechaFin: { type: 'string', format: 'date-time', example: '2024-12-16T12:00:00-05:00' },
            emailCliente: { type: 'string', format: 'email', example: 'maria.garcia@empresa.com' },
            estado: { type: 'string', example: 'confirmada' }
          }
        }
      }),

      conflict: ApiResponse({
        status: 409,
        description: '⚠️ **Conflicto de horarios**',
        schema: {
          type: 'object',
          properties: {
            message: { type: 'string', example: 'El espacio no está disponible en el horario solicitado' },
            error: { type: 'string', example: 'Conflict' },
            statusCode: { type: 'number', example: 409 }
          }
        }
      })
    }
  },

  // ❌ CANCEL RESERVA
  cancelReserva: {
    operation: ApiOperation({
      summary: '❌ Cancelar reserva',
      description: `
      **Cancela una reserva existente**
      
      Marca la reserva como cancelada sin eliminarla del sistema,
      manteniendo el historial para auditoría y análisis.
      
      🎯 **Diferencia cancelación vs eliminación:**
      - **Cancelación**: Marca estado como 'cancelada', mantiene historial
      - **Eliminación**: Borra permanentemente (solo para casos especiales)
      
      📋 **Proceso de cancelación:**
      - Libera el espacio para nuevas reservas
      - Actualiza estado a 'cancelada'
      - Mantiene registro para reportes y auditoría
      - Aplica políticas de cancelación según tiempo restante
      
      🔄 **Validaciones automáticas:**
      - Verificar que la reserva exista y esté activa
      - Validar permisos para cancelar (propio usuario o admin)
      - Aplicar políticas de tiempo mínimo de cancelación
      - Verificar que no esté ya cancelada o finalizada
      
      ⚠️ **Políticas de cancelación:**
      - Cancelación inmediata: +24h de anticipación
      - Cancelación con penalización: 2-24h de anticipación  
      - Cancelación excepcional: <2h (requiere aprobación)
      
      💡 **Casos de uso comunes:**
      - Reunión cancelada por enfermedad
      - Cambio de modalidad (presencial → virtual)
      - Reorganización de agenda empresarial
      - Eventos cancelados por fuerza mayor
      `,
      tags: ['Reservas']
    }),

    params: {
      id: ApiParam({
        name: 'id',
        description: 'Identificador único de la reserva a cancelar (UUID)',
        example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'
      })
    },

    responses: {
      success: ApiResponse({
        status: 204,
        description: '✅ **Reserva cancelada exitosamente** (sin contenido)'
      }),

      notFound: ApiResponse({
        status: 404,
        description: '🔍 **Reserva no encontrada**',
        schema: {
          type: 'object',
          properties: {
            message: { type: 'string', example: 'Reserva con ID a1b2c3d4-e5f6-7890-abcd-ef1234567890 no encontrada' },
            error: { type: 'string', example: 'Not Found' },
            statusCode: { type: 'number', example: 404 }
          }
        }
      }),

      conflict: ApiResponse({
        status: 409,
        description: '⚠️ **No se puede cancelar**',
        schema: {
          type: 'object',
          properties: {
            message: { type: 'string', example: 'No se puede cancelar una reserva que ya finalizó o está cancelada' },
            error: { type: 'string', example: 'Conflict' },
            statusCode: { type: 'number', example: 409 }
          }
        }
      }),

      forbidden: ApiResponse({
        status: 403,
        description: '🚫 **Sin permisos para cancelar**',
        schema: {
          type: 'object',
          properties: {
            message: { type: 'string', example: 'No tiene permisos para cancelar esta reserva' },
            error: { type: 'string', example: 'Forbidden' },
            statusCode: { type: 'number', example: 403 }
          }
        }
      })
    }
  },

  // 🔒 COMMON RESPONSES
  commonResponses: {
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
              'La fecha de inicio debe ser anterior a la fecha de fin',
              'El email del cliente debe tener formato válido',
              'La fecha de inicio debe ser futura'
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
};