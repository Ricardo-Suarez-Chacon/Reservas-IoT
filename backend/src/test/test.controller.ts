import { Controller, Get } from '@nestjs/common';
import { UseGuards } from '@nestjs/common';
import { ApiKeyGuard } from '../shared/infrastructure/auth/guards/api-key.guard';
import { Public } from '../shared/infrastructure/auth/decorators/public.decorator';

@Controller('test')
export class TestController {
  @Get('protected')
  @UseGuards(ApiKeyGuard)
  getProtected() {
    return {
      message: 'Este endpoint está protegido con API Key',
      timestamp: new Date().toISOString(),
      authenticated: true,
    };
  }

  @Get('public')
  @Public()
  getPublic() {
    return {
      message: 'Este endpoint es público',
      timestamp: new Date().toISOString(),
      authenticated: false,
    };
  }
}
