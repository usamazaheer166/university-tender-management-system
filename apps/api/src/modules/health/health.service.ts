import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

export interface HealthStatus {
  status: 'ok' | 'degraded';
  service: string;
  version: string;
  serverTimeUtc: string;
  database: 'connected' | 'disconnected';
}

@Injectable()
export class HealthService {
  constructor(private readonly prisma: PrismaService) {}

  getLiveness(): Omit<HealthStatus, 'database'> {
    return {
      status: 'ok',
      service: 'utms-api',
      version: '1.0.0',
      serverTimeUtc: new Date().toISOString(),
    };
  }

  async getReadiness(): Promise<HealthStatus> {
    let database: 'connected' | 'disconnected' = 'disconnected';
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      database = 'connected';
    } catch {
      database = 'disconnected';
    }

    return {
      status: database === 'connected' ? 'ok' : 'degraded',
      service: 'utms-api',
      version: '1.0.0',
      serverTimeUtc: new Date().toISOString(),
      database,
    };
  }
}
