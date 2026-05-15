import { Controller, Get, Post, Req } from '@nestjs/common';
import type { MultipartFile } from '@fastify/multipart';
import type { FastifyRequest } from 'fastify';
import { S3Service } from './storage.service';

@Controller('storage')
export class S3Controller {
  constructor(private readonly s3Service: S3Service) {}

  @Get('list-buckets')
  async listBuckets() {
    return await this.s3Service.listBuckets();
  }

  @Post()
  async upload(@Req() request: FastifyRequest & { file: () => Promise<MultipartFile> }) {
    const data = await request.file();

    if (!data) {
      throw new Error('No file uploaded');
    }

    return await this.s3Service.upload(data, data.filename);
  }

  @Get('all')
  async getAll() {
    return await this.s3Service.getAll();
  }
}
