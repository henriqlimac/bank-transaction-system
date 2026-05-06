import { ExceptionFilter, Catch, ArgumentsHost, HttpException } from '@nestjs/common';
import { FastifyReply, FastifyRequest } from 'fastify';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import { AppError } from '../errors/app-error';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<FastifyReply>();
    const request = ctx.getRequest<FastifyRequest>();

    const timestamp = new Date().toISOString();
    const path = request.url;

    if (exception instanceof AppError) {
      return response.status(exception.statusCode).send({
        statusCode: exception.statusCode,
        error: exception.name,
        message: exception.message,
        timestamp,
        path,
      });
    }

    if (exception instanceof ZodError) {
      return response.status(400).send({
        statusCode: 400,
        error: 'ValidationError',
        message: exception.errors.map((e) => `${e.path.join('.')}: ${e.message}`).join(', '),
        timestamp,
        path,
      });
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      if (exception.code === 'P2002') {
        return response.status(409).send({
          statusCode: 409,
          error: 'ConflictError',
          message: 'A record with this value already exists',
          timestamp,
          path,
        });
      }
      if (exception.code === 'P2025') {
        return response.status(404).send({
          statusCode: 404,
          error: 'NotFoundError',
          message: 'Record not found',
          timestamp,
          path,
        });
      }
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const message =
        typeof body === 'string' ? body : (body as Record<string, unknown>).message ?? 'Error';
      return response.status(status).send({
        statusCode: status,
        error: exception.name,
        message,
        timestamp,
        path,
      });
    }

    console.error('Unhandled error:', exception);
    return response.status(500).send({
      statusCode: 500,
      error: 'InternalServerError',
      message: 'An unexpected error occurred',
      timestamp,
      path,
    });
  }
}
