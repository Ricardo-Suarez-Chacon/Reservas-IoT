import { IsString, IsNotEmpty, IsOptional, Length, IsIn, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import type { UbicacionType } from '../../../shared/types/geo-location.type';

export class CreateLugarDto {
  @IsString()
  @IsNotEmpty()
  @Length(1, 100)
  nombre: string;

  @IsString()
  @IsOptional()
  sucursalId?: string;

  @IsString()
  @IsNotEmpty()
  @Length(1, 50)
  pais: string;

  @IsString()
  @IsNotEmpty() 
  @Length(1, 50)
  ciudad: string;

  @IsString()
  @IsOptional()
  @IsIn(['Edificio', 'Casa', 'Oficina', 'Campestre', 'Centro Comercial', 'Otro'], {
    message: 'Tipo de edificación debe ser: Edificio, Casa, Oficina, Campestre, Centro Comercial u Otro'
  })
  tipoEdificacion?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => Object)
  ubicacion?: UbicacionType;
}