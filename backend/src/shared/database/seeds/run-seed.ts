import { NestFactory } from '@nestjs/core';
import { AppModule } from '../../../app.module';
import { DataSource } from 'typeorm';
import { DatabaseSeeder } from './database.seed';

/**
 * 🌱 Script ejecutable para sembrar la base de datos
 * 
 * Uso:
 *   npm run seed
 *   # o directamente:
 *   npm run build && node dist/shared/database/seeds/run-seed.js
 */
async function bootstrap() {
  console.log('🚀 Iniciando aplicación para seed...');
  
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn'], // Solo logs importantes durante seed
  });
  
  try {
    // Obtener conexión a base de datos
    const dataSource = app.get(DataSource);
    
    console.log('🔌 Conectado a base de datos');
    console.log(`   Database: ${(dataSource.options as any).database}`);
    
    // Ejecutar seed
    await DatabaseSeeder.run(dataSource);
    
    console.log('\n🎉 Seed ejecutado exitosamente!');
    
  } catch (error) {
    console.error('❌ Error ejecutando seed:', error.message);
    process.exit(1);
  } finally {
    await app.close();
    console.log('👋 Aplicación cerrada');
    process.exit(0); // Salida explícita para evitar que se cuelgue
  }
}

// Ejecutar si es llamado directamente
if (require.main === module) {
  bootstrap();
}