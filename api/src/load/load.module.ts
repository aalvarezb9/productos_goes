import { Module } from '@nestjs/common';
import { InitialLoadService } from './initial-load.service';
import { LoadController } from './load.controller';
import { LoadService } from './load.service';

@Module({
  controllers: [LoadController],
  providers: [LoadService, InitialLoadService],
  exports: [InitialLoadService],
})
export class LoadModule {}
