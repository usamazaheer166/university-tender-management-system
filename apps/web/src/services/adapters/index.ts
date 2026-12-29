import { env } from '@/config/env';
import { realAuthApi } from '@/services/api/auth.api';
import {
  realUsersApi,
  realDepartmentsApi,
  realProcurementApi,
  realTendersApi,
  realVendorsApi,
  realBidsApi,
  realEvaluationApi,
  realApprovalsApi,
  realContractsApi,
  realDocumentsApi,
  realNotificationsApi,
  realReportsApi,
} from '@/services/api/domain.api';
import {
  mockAuthApi,
  mockUsersApi,
  mockDepartmentsApi,
  mockProcurementApi,
  mockTendersApi,
  mockVendorsApi,
  mockBidsApi,
  mockEvaluationApi,
  mockApprovalsApi,
  mockContractsApi,
  mockDocumentsApi,
  mockNotificationsApi,
  mockReportsApi,
} from '@/services/mocks/mockHandlers';

/**
 * Clean service adapter boundary:
 * - In development with VITE_USE_MOCK_API=true, uses isolated mock handlers
 *   that match Developer B's exact /api/v1 contract.
 * - When Developer B's NestJS backend is connected (VITE_USE_MOCK_API=false),
 *   every single module automatically switches to real Axios API calls without
 *   modifying a single page or feature component.
 */
export const api = {
  auth: env.useMockApi ? mockAuthApi : realAuthApi,
  users: env.useMockApi ? mockUsersApi : realUsersApi,
  departments: env.useMockApi ? mockDepartmentsApi : realDepartmentsApi,
  procurement: env.useMockApi ? mockProcurementApi : realProcurementApi,
  tenders: env.useMockApi ? mockTendersApi : realTendersApi,
  vendors: env.useMockApi ? mockVendorsApi : realVendorsApi,
  bids: env.useMockApi ? mockBidsApi : realBidsApi,
  evaluation: env.useMockApi ? mockEvaluationApi : realEvaluationApi,
  approvals: env.useMockApi ? mockApprovalsApi : realApprovalsApi,
  contracts: env.useMockApi ? mockContractsApi : realContractsApi,
  documents: env.useMockApi ? mockDocumentsApi : realDocumentsApi,
  notifications: env.useMockApi ? mockNotificationsApi : realNotificationsApi,
  reports: env.useMockApi ? mockReportsApi : realReportsApi,
};
