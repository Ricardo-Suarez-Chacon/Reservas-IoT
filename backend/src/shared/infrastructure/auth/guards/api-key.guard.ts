import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(
    private configService: ConfigService,
    private reflector: Reflector,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    // Verificar si el endpoint está marcado como público
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    // 1. Obtener la clave del backend (variable de entorno)
    const requiredKey = this.configService.get<string>('API_KEY');

    // Si la clave no está configurada, podemos permitir el acceso
    // (o lanzar un error, dependiendo de la política de seguridad, pero en esta prueba es obligatoria)
    if (!requiredKey) {
      // En un entorno real, esto sería un error de configuración.
      console.warn(
        'API_KEY no está configurada en el .env. La API está desprotegida.',
      );
      return false; // Bloquea por defecto si falta la clave requerida
    }

    // 2. Obtener la clave de la petición (del header)
    const request = context.switchToHttp().getRequest();
    const apiKey = request.headers['x-api-key']; // Leer el header X-API-KEY

    // 3. Comparar las claves
    // Es mejor usar un enfoque de comparación de tiempo constante si la seguridad fuera estricta
    // (para prevenir ataques de timing), pero una simple igualdad es suficiente para este requisito.
    if (apiKey && apiKey === requiredKey) {
      return true; // Acceso permitido
    } else {
      // La clave debe impedir peticiones no autorizadas
      throw new UnauthorizedException(
        'API Key inválida o faltante. Acceso denegado.',
      );
    }
  }
}
