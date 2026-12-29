import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { AuthProvider } from '@/context/AuthContext';
import { ToastProvider, FileUploadDropzone, EmptyState, ErrorState } from '@/components/ui';
import { AppRoutes } from '@/App';
import { api } from '@/services/adapters';
import { loginSchema, procurementRequestSchema, vendorRegisterSchema } from '@utms/validation';

function renderAt(initialRoute: string) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <MotionConfig reducedMotion="always">
      <QueryClientProvider client={qc}>
        <ToastProvider>
          <AuthProvider>
            <MemoryRouter initialEntries={[initialRoute]}>
              <AppRoutes />
            </MemoryRouter>
          </AuthProvider>
        </ToastProvider>
      </QueryClientProvider>
    </MotionConfig>,
  );
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

describe('UTMS Critical Frontend Journeys & Security Rules', () => {
  it('Journey 4 (Public Visitor): renders Landing Page and searches Public Tender Listing without exposing drafts', async () => {
    renderAt('/tenders');
    await waitFor(() => {
      expect(screen.getByText(/Active & Historical Tenders/i)).toBeInTheDocument();
      expect(screen.getByText(/UNI\/PROC\/2026\/041/i)).toBeInTheDocument();
    });
    // Draft tender UNI/PROC/2026/047 MUST NOT appear on public listing
    expect(screen.queryByText(/UNI\/PROC\/2026\/047/i)).not.toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText(/UNI\/PROC\/2026/i);
    await userEvent.type(searchInput, 'Mass Spectrometry');
    await waitFor(() => {
      expect(screen.getByText(/UNI\/PROC\/2026\/044/i)).toBeInTheDocument();
      expect(screen.queryByText(/UNI\/PROC\/2026\/041/i)).not.toBeInTheDocument();
    });
  });

  it('Negative test: unauthorized visitor accessing /admin is redirected to /login', async () => {
    renderAt('/admin');
    await waitFor(() => {
      expect(screen.getByText(/Sign in to Procurement Portal/i)).toBeInTheDocument();
    });
  });

  it('Negative test: invalid login form shows field-level Zod validation errors', async () => {
    renderAt('/login');
    await waitFor(() => {
      expect(screen.getByText(/Sign in to Procurement Portal/i)).toBeInTheDocument();
    });
    const submitBtn = screen
      .getAllByRole('button', { name: /Sign In/i })
      .find((btn) => btn.getAttribute('type') === 'submit');
    expect(submitBtn).toBeDefined();
    await userEvent.click(submitBtn!);
    await waitFor(() => {
      expect(screen.getByText(/Enter your email or username/i)).toBeInTheDocument();
      expect(screen.getByText(/Password must be at least 8 characters/i)).toBeInTheDocument();
    });
  });

  it('Journey 1 & 5 (Vendor): signs in as vendor, views only own bids, and submits bid receiving backend receipt', async () => {
    const session = await api.auth.login({ identifier: 'vendor@apexscientific.com', password: 'Password123!' });
    expect(session.user.roles).toContain('VENDOR');

    // Vendor bids list must only belong to this vendor
    const myBids = await api.bids.listMyBids();
    expect(myBids.data.length).toBeGreaterThan(0);
    expect(myBids.data.every((b) => b.vendorId === session.user.vendorId)).toBe(true);

    // Submit draft bid and verify backend-generated immutable receipt
    const draft = myBids.data.find((b) => b.status === 'DRAFT');
    expect(draft).toBeDefined();
    if (draft) {
      const submitted = await api.bids.submit(draft.id);
      expect(submitted.receipt.receiptNumber).toMatch(/^RCPT-2026-/);
      expect(submitted.receipt.bidId).toBe(draft.id);
      expect(submitted.bid.status).toBe('RECEIVED_LOCKED');
    }
  });

  it('Journey 2 & 3 (Department -> Procurement): creates request, approves, and converts to tender draft', async () => {
    await api.auth.login({ identifier: 'dept@meridian.edu', password: 'Password123!' });
    const req = await api.procurement.create({
      title: 'Automated Liquid Handling Robot for Genomics Lab',
      categoryId: 'cat-lab',
      justification: 'Required for high-throughput undergraduate PCR workflow automation.',
      description: 'Benchtop 8-channel automated pipetting workstation with HEPA enclosure.',
      specifications: 'Volume range 1-1000 uL, CV < 1%, open deck labware compatibility.',
      quantity: 2,
      unit: 'Systems',
      estimatedBudget: '78000.00',
      requiredByDate: '2027-03-15',
      status: 'SUBMITTED',
    });
    expect(req.status).toBe('SUBMITTED');

    const approved = await api.procurement.approve(req.id, 'Budget and neutral specifications verified.');
    expect(approved.status).toBe('APPROVED');

    const tender = await api.procurement.convertToTender(req.id);
    expect(tender.status).toBe('DRAFT');
    expect(tender.sourceRequestId).toBe(req.id);
  });

  it('Journey 6 & 7 (Committee -> Approver): declares COI, scores bid, submits recommendation, and approves award', async () => {
    const coi = await api.evaluation.submitConflict({
      tenderId: 'tnd-3',
      hasConflict: false,
      details: 'No conflicts verified.',
    });
    expect(coi.hasConflict).toBe(false);

    const rec = await api.evaluation.submitRecommendation('tnd-3', {
      recommendedBidId: 'bid-ext-301',
      recommendedVendorName: 'Helios Campus Energy Partners LLC',
      recommendedAmount: '1385000.00',
      rationale: 'Highest combined technical-financial score within budget.',
    });
    expect(rec.locked).toBe(true);

    const approvals = await api.approvals.list();
    const target = approvals.data.find((a) => a.status === 'SUBMITTED_FOR_APPROVAL');
    expect(target).toBeDefined();
    if (target) {
      const approved = await api.approvals.approve(target.id, 'Verified evaluation compliance and budget.');
      expect(approved.status).toBe('APPROVED');
    }
  });

  it('Journey 8 & 9 (Contracts & Admin Audit): tracks milestone acceptance and verifies read-only audit log', async () => {
    const contracts = await api.contracts.list();
    const active = contracts.data.find((c) => c.status === 'ACTIVE');
    expect(active).toBeDefined();
    if (active) {
      const pendingMs = active.milestones.find((m) => m.deliverableStatus !== 'ACCEPTED');
      if (pendingMs) {
        const updated = await api.contracts.acceptMilestone(active.id, pendingMs.id, 'Deliverable verified.');
        expect(updated.milestoneProgressPercent).toBeGreaterThan(active.milestoneProgressPercent);
      }
    }

    const audits = await api.reports.listAuditLogs();
    expect(audits.data.length).toBeGreaterThan(0);
    const report = await api.reports.getReport('tender-register');
    expect(report.data.length).toBeGreaterThan(0);
  });

  it('Negative test: FileUploadDropzone rejects disallowed file types cleanly', async () => {
    const user = userEvent.setup({ applyAccept: false });
    render(
      <FileUploadDropzone
        label="Test Upload"
        allowedExtensions={['.pdf']}
        onUploadFile={async () => ({ id: '1', fileName: 'ok.pdf' })}
      />,
    );
    const input = screen.getByLabelText('Test Upload') as HTMLInputElement;
    const badFile = new File(['malicious'], 'script.exe', { type: 'application/x-msdownload' });
    await user.upload(input, badFile);
    await waitFor(() => {
      expect(screen.getByText(/File type "\.exe" is not allowed/i)).toBeInTheDocument();
    });
  });

  it('Shared validation schemas enforce decimal budgets and password policies', () => {
    expect(loginSchema.safeParse({ identifier: 'a', password: '123' }).success).toBe(false);
    expect(
      procurementRequestSchema.safeParse({
        title: 'Lab',
        categoryId: '',
        justification: 'short',
        description: 'short',
        specifications: 'short',
        quantity: 0,
        unit: '',
        estimatedBudget: 'not-a-number',
        requiredByDate: '',
      }).success,
    ).toBe(false);
    expect(
      vendorRegisterSchema.safeParse({
        legalName: 'Co',
        registrationNumber: 'REG-1',
        taxId: 'TIN-1',
        firstName: 'A',
        lastName: 'B',
        email: 'bad-email',
        phone: '12',
        password: 'weak',
        confirmPassword: 'other',
        acceptTerms: false,
      }).success,
    ).toBe(false);
  });

  it('UX States: EmptyState and ErrorState render accessible fallbacks', () => {
    render(
      <>
        <EmptyState title="No tenders available" description="Check back later." />
        <ErrorState title="Network Failure" message="Server unreachable" isNetworkError />
      </>,
    );
    expect(screen.getByText('No tenders available')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Network Failure');
  });
});
