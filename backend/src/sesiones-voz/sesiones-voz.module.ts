import { Module } from '@nestjs/common';
import { SesionesVozService } from './sesiones-voz.service';
import { SesionesVozController } from './sesiones-voz.controller';

@Module({
  controllers: [SesionesVozController],
  providers: [SesionesVozService],
  exports: [SesionesVozService],
})
export class SesionesVozModule {}
