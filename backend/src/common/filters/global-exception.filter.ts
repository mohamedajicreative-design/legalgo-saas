import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { QueryFailedError } from 'typeorm';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  constructor(private readonly config: ConfigService) {}

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const request = ctx.getRequest();
    const isProduction = this.config.get<string>('app.nodeEnv') === 'production';

    const status = exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const body = exception instanceof HttpException ? exception.getResponse() : undefined;

    if (!(exception instanceof HttpException)) {
      const reason = exception instanceof QueryFailedError ? 'Database query failed' : 'Unhandled exception';
      this.logger.error(reason, exception instanceof Error && !isProduction ? exception.stack : undefined);
    }

    response.status(status).json({
      success: false,
      statusCode: status,
      path: request.url,
      requestId: request.headers['x-request-id'],
      timestamp: new Date().toISOString(),
      message:
        status === HttpStatus.INTERNAL_SERVER_ERROR && isProduction
          ? 'Internal server error'
          : typeof body === 'object' && body && 'message' in body
            ? (body as { message: unknown }).message
            : body ?? 'Internal server error',
    });
  }
}

