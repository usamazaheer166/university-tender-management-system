import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { RoleCode, UserStatus } from '@prisma/client';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/filters/http-exception.filter';
import { ResponseInterceptor } from '../src/common/interceptors/response.interceptor';
import { PrismaService } from '../src/database/prisma.service';

describe('Auth & RBAC (e2e)', () => {
  let app: INestApplication;
  let jwtService: JwtService;

  const mockUsers: Record<string, any> = {
    '11111111-1111-1111-1111-111111111111': {
      id: '11111111-1111-1111-1111-111111111111',
      email: 'vendor@demo.example.com',
      username: 'demo_vendor',
      fullName: 'Demo Vendor',
      status: UserStatus.ACTIVE,
      deletedAt: null,
      userRoles: [
        {
          role: {
            code: RoleCode.VENDOR,
            rolePermissions: [],
          },
        },
      ],
      departmentMemberships: [],
      vendor: { id: 'vendor-1', companyName: 'Demo Co', status: 'VERIFIED' },
    },
    '22222222-2222-2222-2222-222222222222': {
      id: '22222222-2222-2222-2222-222222222222',
      email: 'admin@demo.university.edu',
      username: 'demo_admin',
      fullName: 'Demo Admin',
      status: UserStatus.ACTIVE,
      deletedAt: null,
      userRoles: [
        {
          role: {
            code: RoleCode.SUPER_ADMIN,
            rolePermissions: [{ permission: { code: 'users:manage' } }],
          },
        },
      ],
      departmentMemberships: [],
      vendor: null,
    },
  };

  const prismaMock = {
    $connect: jest.fn(),
    $disconnect: jest.fn(),
    $transaction: jest.fn().mockResolvedValue([[], 0]),
    user: {
      findUnique: jest.fn(({ where }) => Promise.resolve(mockUsers[where.id] ?? null)),
      findUniqueOrThrow: jest.fn(({ where }) => Promise.resolve(mockUsers[where.id])),
      findMany: jest.fn().mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(0),
    },
  };

  beforeAll(async () => {
    process.env.SKIP_DB_CONNECT = 'true';
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new AllExceptionsFilter());
    app.useGlobalInterceptors(new ResponseInterceptor());
    await app.init();

    jwtService = moduleFixture.get(JwtService);
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects unauthenticated access to /api/v1/auth/me with 401', async () => {
    await request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);
  });

  it('forbids VENDOR from accessing /api/v1/users with 403', async () => {
    const token = await jwtService.signAsync({
      sub: '11111111-1111-1111-1111-111111111111',
      email: 'vendor@demo.example.com',
    });

    await request(app.getHttpServer())
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${token}`)
      .expect(403);
  });

  it('allows SUPER_ADMIN to access /api/v1/users with 200', async () => {
    const token = await jwtService.signAsync({
      sub: '22222222-2222-2222-2222-222222222222',
      email: 'admin@demo.university.edu',
    });

    const res = await request(app.getHttpServer())
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(res.body.data).toEqual([]);
    expect(res.body.pagination).toBeDefined();
  });
});
