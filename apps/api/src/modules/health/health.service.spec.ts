import { Test, TestingModule } from '@nestjs/testing';
import { HealthService } from './health.service';
import { PrismaService } from '../../database/prisma.service';

describe('HealthService', () => {
  let service: HealthService;
  const prismaMock = {
    $queryRaw: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HealthService,
        {
          provide: PrismaService,
          useValue: prismaMock,
        },
      ],
    }).compile();

    service = module.get<HealthService>(HealthService);
  });

  it('returns liveness status with UTC server time', () => {
    const result = service.getLiveness();
    expect(result.status).toBe('ok');
    expect(result.service).toBe('utms-api');
    expect(new Date(result.serverTimeUtc).toISOString()).toBe(result.serverTimeUtc);
  });

  it('returns ready when database query succeeds', async () => {
    prismaMock.$queryRaw.mockResolvedValue([{ '?column?': 1 }]);
    const result = await service.getReadiness();
    expect(result.status).toBe('ok');
    expect(result.database).toBe('connected');
  });

  it('returns degraded when database query fails', async () => {
    prismaMock.$queryRaw.mockRejectedValue(new Error('Connection refused'));
    const result = await service.getReadiness();
    expect(result.status).toBe('degraded');
    expect(result.database).toBe('disconnected');
  });
});
