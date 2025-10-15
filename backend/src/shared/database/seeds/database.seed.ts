import { DataSource } from 'typeorm';
import { Lugar } from '../../../booking/domain/entities/lugar.entity';
import { Espacio } from '../../../booking/domain/entities/espacio.entity';
import { Reserva } from '../../../booking/domain/entities/reserva.entity';
import { DeviceDesired } from '../../../iot/domain/entities/device-desired.entity';
import { DeviceReported } from '../../../iot/domain/entities/device-reported.entity';

/**
 * 🌱 Seed de base de datos con datos coherentes de coworking + IoT
 * 
 * Estructura propuesta:
 * - 2 Lugares (sedes): Centro y Norte
 * - Espacios variados: oficinas privadas, salas de reunión, escritorios compartidos
 * - Capacidades realistas: 2-15 personas
 * - Nombres descriptivos para fácil identificación
 * - Gemelos digitales: Configuraciones IoT para monitoreo
 */
export class DatabaseSeeder {
  
  static async run(dataSource: DataSource): Promise<void> {
    console.log('🌱 Iniciando seed de base de datos...');
    
    const lugarRepository = dataSource.getRepository(Lugar);
    const espacioRepository = dataSource.getRepository(Espacio);
    const reservaRepository = dataSource.getRepository(Reserva);
    const deviceDesiredRepository = dataSource.getRepository(DeviceDesired);
    const deviceReportedRepository = dataSource.getRepository(DeviceReported);
    
    // Limpiar datos existentes (usando query builder para evitar restricciones)
    // NOTA: El orden importa por las foreign keys CASCADE
    await deviceReportedRepository.createQueryBuilder().delete().execute();
    await deviceDesiredRepository.createQueryBuilder().delete().execute();
    await reservaRepository.createQueryBuilder().delete().execute(); // Explícito por claridad
    await espacioRepository.createQueryBuilder().delete().execute();
    await lugarRepository.createQueryBuilder().delete().execute();
    
    // === LUGARES (SEDES) ===
    const lugares = await lugarRepository.save([
      {
        id: 'd63f9fc3-8df5-4878-8b68-31cc0948c2bb', // UUID fijo para testing
        nombre: 'CoWork Centro',
        sucursalId: 'COWORK_CENTRO',
        pais: 'Colombia',
        ciudad: 'Bogotá',
        tipoEdificacion: 'Oficina',
        ubicacion: {
          coordinates: {
            lat: 4.6097,
            lon: -74.0817
          },
          address: {
            direccion: 'Av. El Dorado #69-76, Bogotá',
            ciudad: 'Bogotá',
            pais: 'Colombia'
          }
        },
      },
      {
        id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
        nombre: 'CoWork Norte',
        sucursalId: 'COWORK_NORTE',
        pais: 'Panamá',
        ciudad: 'Ciudad de Panamá',
        tipoEdificacion: 'Oficina',
        ubicacion: {
          coordinates: {
            lat: 8.9824,
            lon: -79.5199
          },
          address: {
            direccion: 'Via España, Ciudad de Panamá',
            ciudad: 'Ciudad de Panamá',
            pais: 'Panamá'
          }
        },
      }
    ]);
    
    console.log(`✅ Creados ${lugares.length} lugares`);
    
    // === ESPACIOS ===
    
    // Espacios para CoWork Centro (UUID conocido para tests)
    const espaciosCentro = [
      {
        id: '33dd6d4c-a877-48e0-ad8f-cecad2e382c3', // UUID fijo para testing
        nombre: 'Oficina Ejecutiva A',
        capacidad: 4,
        referencia: 'OFA-001',
        descripcion: 'Oficina privada con ventana, aire acondicionado, smart TV y pizarra',
        lugarId: lugares[0].id,
      },
      {
        id: '11111111-2222-3333-4444-555555555555',
        nombre: 'Sala de Reuniones Premium',
        capacidad: 12,
        referencia: 'SRP-001',
        descripcion: 'Sala de reuniones con proyector, videoconferencia, aire acondicionado y catering',
        lugarId: lugares[0].id,
      },
      {
        id: '22222222-3333-4444-5555-666666666666',
        nombre: 'Oficina Startup B',
        capacidad: 8,
        referencia: 'OFB-001',
        descripcion: 'Oficina privada con ventana, aire acondicionado y acceso 24h',
        lugarId: lugares[0].id,
      },
      {
        id: '33333333-4444-5555-6666-777777777777',
        nombre: 'Escritorios Compartidos - Zona 1',
        capacidad: 15,
        referencia: 'ECZ1-001',
        descripcion: 'Zona de coworking con wifi premium, café gratis y lockers',
        lugarId: lugares[0].id,
      },
      {
        id: '44444444-5555-6666-7777-888888888888',
        nombre: 'Sala Focus',
        capacidad: 6,
        referencia: 'SFC-001',
        descripcion: 'Sala silenciosa con ventana y pizarra para concentración',
        lugarId: lugares[0].id,
      },
    ];
    
    // Espacios para CoWork Norte
    const espaciosNorte = [
      {
        id: '55555555-6666-7777-8888-999999999999',
        nombre: 'Oficina Garden View',
        capacidad: 6,
        referencia: 'OGV-001',
        descripcion: 'Oficina con vista al jardín, aire acondicionado y balcón',
        lugarId: lugares[1].id,
      },
      {
        id: '66666666-7777-8888-9999-aaaaaaaaaaaa',
        nombre: 'Sala Brainstorm',
        capacidad: 10,
        referencia: 'SBR-001',
        descripcion: 'Sala creativa con pizarras móviles, post-its y café',
        lugarId: lugares[1].id,
      },
      {
        id: '77777777-8888-9999-aaaa-bbbbbbbbbbbb',
        nombre: 'Estación Digital',
        capacidad: 12,
        referencia: 'ESD-001',
        descripcion: 'Estación de trabajo con monitores 4K, wifi premium y zona gaming',
        lugarId: lugares[1].id,
      },
      {
        id: '88888888-9999-aaaa-bbbb-cccccccccccc',
        nombre: 'Oficina Freelancer',
        capacidad: 2,
        referencia: 'OFL-001',
        descripcion: 'Oficina pequeña, silenciosa y económica con ventana',
        lugarId: lugares[1].id,
      },
    ];
    
    // Guardar todos los espacios
    const todosLosEspacios = [...espaciosCentro, ...espaciosNorte];
    const espacios = await espacioRepository.save(todosLosEspacios);
    
    console.log(`✅ Creados ${espacios.length} espacios`);
    console.log(`   📍 CoWork Centro: ${espaciosCentro.length} espacios`);
    console.log(`   📍 CoWork Norte: ${espaciosNorte.length} espacios`);
    
    // === RESERVAS DE EJEMPLO ===
    console.log('\n📅 Creando reservas de ejemplo...');
    
    // Generar fechas realistas (hoy, mañana, próximos días)
    const today = new Date();
    const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);
    const dayAfterTomorrow = new Date(today.getTime() + 2 * 24 * 60 * 60 * 1000);
    const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
    
    const reservasEjemplo = [
      // Reservas para hoy
      {
        espacioId: '33dd6d4c-a877-48e0-ad8f-cecad2e382c3', // Oficina Ejecutiva A
        emailCliente: 'juan.perez@empresa.com',
        fechaInicio: new Date(today.getTime() + 9 * 60 * 60 * 1000), // 9:00 AM
        fechaFin: new Date(today.getTime() + 12 * 60 * 60 * 1000), // 12:00 PM
        notas: 'Reunión de planificación estratégica Q4'
      },
      {
        espacioId: '11111111-2222-3333-4444-555555555555', // Sala de Reuniones Premium
        emailCliente: 'maria.garcia@startup.io',
        fechaInicio: new Date(today.getTime() + 14 * 60 * 60 * 1000), // 2:00 PM
        fechaFin: new Date(today.getTime() + 16 * 60 * 60 * 1000), // 4:00 PM
        notas: 'Presentación a inversionistas - Equipos de videoconferencia'
      },
      
      // Reservas para mañana
      {
        espacioId: '22222222-3333-4444-5555-666666666666', // Oficina Startup B
        emailCliente: 'carlos.rodriguez@tech.com',
        fechaInicio: new Date(tomorrow.getTime() + 8 * 60 * 60 * 1000), // 8:00 AM
        fechaFin: new Date(tomorrow.getTime() + 18 * 60 * 60 * 1000), // 6:00 PM
        notas: 'Hackathon interno - Acceso 24h requerido'
      },
      {
        espacioId: '66666666-7777-8888-9999-aaaaaaaaaaaa', // Sala Brainstorm
        emailCliente: 'ana.martinez@design.co',
        fechaInicio: new Date(tomorrow.getTime() + 10 * 60 * 60 * 1000), // 10:00 AM
        fechaFin: new Date(tomorrow.getTime() + 13 * 60 * 60 * 1000), // 1:00 PM
        notas: 'Sesión de brainstorming - UX/UI nuevo producto'
      },
      
      // Reservas para pasado mañana
      {
        espacioId: '77777777-8888-9999-aaaa-bbbbbbbbbbbb', // Estación Digital
        emailCliente: 'pedro.sanchez@gamedev.com',
        fechaInicio: new Date(dayAfterTomorrow.getTime() + 9 * 60 * 60 * 1000), // 9:00 AM
        fechaFin: new Date(dayAfterTomorrow.getTime() + 17 * 60 * 60 * 1000), // 5:00 PM
        notas: 'Desarrollo de videojuegos - Monitores 4K necesarios'
      },
      {
        espacioId: '44444444-5555-6666-7777-888888888888', // Sala Focus
        emailCliente: 'laura.fernandez@consultora.es',
        fechaInicio: new Date(dayAfterTomorrow.getTime() + 14 * 60 * 60 * 1000), // 2:00 PM
        fechaFin: new Date(dayAfterTomorrow.getTime() + 18 * 60 * 60 * 1000), // 6:00 PM
        notas: 'Análisis financiero - Ambiente silencioso requerido'
      },
      
      // Reserva para próxima semana
      {
        espacioId: '33333333-4444-5555-6666-777777777777', // Escritorios Compartidos - Zona 1
        emailCliente: 'equipo@freelancers.net',
        fechaInicio: new Date(nextWeek.getTime() + 8 * 60 * 60 * 1000), // 8:00 AM
        fechaFin: new Date(nextWeek.getTime() + 18 * 60 * 60 * 1000), // 6:00 PM
        notas: 'Coworking día completo - Equipo remoto de 8 personas'
      },
      {
        espacioId: '88888888-9999-aaaa-bbbb-cccccccccccc', // Oficina Freelancer
        emailCliente: 'sofia.lopez@writer.com',
        fechaInicio: new Date(nextWeek.getTime() + 9 * 60 * 60 * 1000), // 9:00 AM
        fechaFin: new Date(nextWeek.getTime() + 14 * 60 * 60 * 1000), // 2:00 PM
        notas: 'Sesión de escritura creativa - Ambiente tranquilo'
      }
    ];

    const reservas = await reservaRepository.save(reservasEjemplo);
    console.log(`✅ Creadas ${reservas.length} reservas de ejemplo`);
    console.log(`   📅 Hoy: 2 reservas`);
    console.log(`   📅 Mañana: 2 reservas`);
    console.log(`   📅 Pasado mañana: 2 reservas`);
    console.log(`   📅 Próxima semana: 2 reservas`);
    
    // === GEMELOS DIGITALES (IOT) ===
    console.log('\n🤖 Creando gemelos digitales IoT...');
    
    // Configuraciones deseadas para espacios seleccionados
    const deviceDesiredConfigs = [
      {
        espacioId: '22222222-3333-4444-5555-666666666666', // Oficina Startup B
        samplingIntervalSec: 10,
        co2AlertThreshold: 600
      },
      {
        espacioId: '33333333-4444-5555-6666-777777777777', // Escritorios Compartidos - Zona 1
        samplingIntervalSec: 30,
        co2AlertThreshold: 1000
      },
      {
        espacioId: '33dd6d4c-a877-48e0-ad8f-cecad2e382c3', // Oficina Ejecutiva A
        samplingIntervalSec: 30,
        co2AlertThreshold: 1000
      },
      {
        espacioId: '44444444-5555-6666-7777-888888888888', // Sala Focus
        samplingIntervalSec: 30,
        co2AlertThreshold: 1000
      },
      {
        espacioId: '66666666-7777-8888-9999-aaaaaaaaaaaa', // Sala Brainstorm
        samplingIntervalSec: 30,
        co2AlertThreshold: 1000
      },
      {
        espacioId: '77777777-8888-9999-aaaa-bbbbbbbbbbbb', // Estación Digital
        samplingIntervalSec: 30,
        co2AlertThreshold: 1000
      },
      {
        espacioId: '88888888-9999-aaaa-bbbb-cccccccccccc', // Oficina Freelancer
        samplingIntervalSec: 30,
        co2AlertThreshold: 1000
      }
    ];

    const deviceDesiredEntities = await deviceDesiredRepository.save(deviceDesiredConfigs);
    console.log(`✅ Creadas ${deviceDesiredEntities.length} configuraciones de gemelos digitales`);

    // Estados reportados para espacios que tienen dispositivos activos
    const deviceReportedStates = [
      {
        espacioId: '22222222-3333-4444-5555-666666666666', // Oficina Startup B
        samplingIntervalSec: 10,
        firmwareVersion: '1.0.0',
        ts: new Date('2025-10-14T18:56:04.072Z')
      },
      {
        espacioId: '77777777-8888-9999-aaaa-bbbbbbbbbbbb', // Estación Digital
        samplingIntervalSec: 30,
        firmwareVersion: '1.0.0',
        ts: new Date('2025-10-14T18:52:44.918Z')
      },
      {
        espacioId: '33dd6d4c-a877-48e0-ad8f-cecad2e382c3', // Oficina Ejecutiva A
        samplingIntervalSec: 30,
        firmwareVersion: '1.0.0',
        ts: new Date('2025-10-14T17:04:54.661Z')
      }
    ];

    const deviceReportedEntities = await deviceReportedRepository.save(deviceReportedStates);
    console.log(`✅ Creados ${deviceReportedEntities.length} estados reportados de dispositivos`);
    
    // === RESUMEN ===
    console.log('\n🎯 Seed completado exitosamente:');
    console.log(`   🏢 ${lugares.length} lugares creados`);
    console.log(`   🏠 ${espacios.length} espacios creados`);
    console.log(`   � ${reservas.length} reservas de ejemplo creadas`);
    console.log(`   �📊 Capacidad total: ${espacios.reduce((sum, e) => sum + e.capacidad, 0)} personas`);
    console.log(`   🤖 ${deviceDesiredEntities.length} gemelos digitales configurados`);
    console.log(`   📡 ${deviceReportedEntities.length} dispositivos activos reportando`);
    
    console.log('\n📋 UUIDs importantes para testing:');
    console.log(`   🏢 CoWork Centro: ${lugares[0].id}`);
    console.log(`   🏠 Oficina Ejecutiva A: ${espaciosCentro[0].id}`);
    console.log('\n✨ Base de datos lista para usar!');
  }
}

/**
 * 🎯 Datos coherentes para desarrollo y testing:
 * 
 * LUGARES:
 * - CoWork Centro: Sede principal, más formal
 * - CoWork Norte: Sede secundaria, más relajada
 * 
 * TIPOS DE ESPACIOS:
 * - oficina_privada: 2-8 personas, privacidad
 * - sala_reunion: 6-12 personas, reuniones
 * - escritorio_compartido: 12-15 personas, coworking
 * 
 * CARACTERÍSTICAS REALISTAS:
 * - Tecnológicas: smart_tv, proyector, wifi_premium
 * - Confort: aire_acondicionado, ventana, silenciosa  
 * - Servicios: cafe_gratis, catering, acceso_24h
 * - Espaciales: vista_jardin, balcon, zona_gaming
 * 
 * GEMELOS DIGITALES IOT:
 * - 7 espacios con configuración deseada
 * - 3 dispositivos activos reportando
 * - Umbrales de CO2: 600-1000 ppm
 * - Intervalos de muestreo: 10-30 segundos
 * 
 * UUIDs FIJOS:
 * - Para facilitar testing e integración
 * - Los mismos usados en tests E2E existentes
 */