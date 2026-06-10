import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';

export const typeOrmOptions = (config: ConfigService): TypeOrmModuleOptions => ({
  type: 'mysql',
  host: config.get<string>('database.host'),
  port: config.get<number>('database.port'),
  username: config.get<string>('database.username'),
  password: config.get<string>('database.password'),
  database: config.get<string>('database.database'),
  autoLoadEntities: true,
  synchronize: config.get<boolean>('database.synchronize'),
  logging: config.get<boolean>('database.logging'),
  charset: 'utf8mb4_unicode_ci',
  timezone: 'Z',
});

