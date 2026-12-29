import { z } from 'zod';

const decimalAmountSchema = z
  .string()
  .trim()
  .regex(/^\d+(\.\d{1,2})?$/, 'Enter a valid decimal amount (up to 2 decimal places)');

export const loginSchema = z.object({
  identifier: z.string().trim().min(3, 'Enter your email or username'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  rememberMe: z.boolean().optional(),
});

export const vendorRegisterSchema = z
  .object({
    legalName: z.string().trim().min(2, 'Legal company name is required'),
    registrationNumber: z.string().trim().min(3, 'Company registration number is required'),
    taxId: z.string().trim().min(3, 'Tax identification number is required'),
    firstName: z.string().trim().min(2, 'Contact first name is required'),
    lastName: z.string().trim().min(2, 'Contact last name is required'),
    email: z.string().trim().email('Enter a valid business email'),
    phone: z.string().trim().min(7, 'Enter a valid contact phone number'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string(),
    acceptTerms: z.boolean().refine((v) => v === true, 'You must accept the procurement portal terms'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Enter a valid account email'),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(6, 'Reset token is required'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(8, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmNewPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: 'New passwords do not match',
    path: ['confirmNewPassword'],
  });

export const procurementRequestSchema = z.object({
  title: z.string().trim().min(5, 'Title must be at least 5 characters'),
  categoryId: z.string().min(1, 'Select a procurement category'),
  justification: z.string().trim().min(15, 'Provide clear justification (at least 15 characters)'),
  description: z.string().trim().min(15, 'Provide detailed description'),
  specifications: z.string().trim().min(10, 'Provide technical specifications'),
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1'),
  unit: z.string().trim().min(1, 'Unit is required'),
  estimatedBudget: decimalAmountSchema,
  requiredByDate: z.string().min(1, 'Required-by date is required'),
});

export const tenderWizardSchema = z.object({
  referenceNumber: z.string().trim().min(4, 'Reference number is required'),
  title: z.string().trim().min(6, 'Tender title must be at least 6 characters'),
  departmentId: z.string().min(1, 'Select a department'),
  categoryId: z.string().min(1, 'Select a category'),
  procurementType: z.enum([
    'OPEN_COMPETITIVE',
    'RESTRICTED_TENDER',
    'REQUEST_FOR_PROPOSAL',
    'REQUEST_FOR_QUOTATION',
    'FRAMEWORK_AGREEMENT',
  ]),
  estimatedBudget: decimalAmountSchema,
  scopeOfWork: z.string().trim().min(20, 'Scope of work must be at least 20 characters'),
  description: z.string().trim().min(20, 'Description must be at least 20 characters'),
  technicalSpecifications: z.string().trim().min(15, 'Technical specifications are required'),
  submissionInstructions: z.string().trim().min(10, 'Submission instructions are required'),
  evaluationMethod: z.enum([
    'LOWEST_EVALUATED_PRICE',
    'QUALITY_AND_COST_BASED',
    'TECHNICAL_COMPLIANCE_LOWEST_PRICE',
    'TWO_ENVELOPE_WEIGHTED',
  ]),
  twoEnvelopeEnabled: z.boolean(),
  publicationDate: z.string().min(1, 'Publication date is required'),
  clarificationDeadline: z.string().min(1, 'Clarification deadline is required'),
  submissionDeadline: z.string().min(1, 'Submission deadline is required'),
  openingSchedule: z.string().min(1, 'Opening schedule is required'),
  validityPeriodDays: z.coerce.number().int().min(15, 'Minimum validity is 15 days').max(365),
});

export const vendorCompanyProfileSchema = z.object({
  legalName: z.string().trim().min(2, 'Legal company name is required'),
  registrationNumber: z.string().trim().min(3, 'Registration number is required'),
  taxId: z.string().trim().min(3, 'Tax ID is required'),
  addressLine1: z.string().trim().min(5, 'Address is required'),
  city: z.string().trim().min(2, 'City is required'),
  country: z.string().trim().min(2, 'Country is required'),
  postalCode: z.string().trim().optional(),
  website: z.string().trim().url('Enter a valid URL').or(z.literal('')).optional(),
  primaryContactName: z.string().trim().min(2, 'Primary contact name is required'),
  primaryContactEmail: z.string().trim().email('Valid email is required'),
  primaryContactPhone: z.string().trim().min(7, 'Phone is required'),
  summary: z.string().trim().max(1000).optional(),
});

export const decisionReasonSchema = z.object({
  reason: z.string().trim().min(10, 'Please enter a clear reason (at least 10 characters)'),
});

export const conflictDeclarationSchema = z.object({
  hasConflict: z.boolean(),
  details: z.string().trim().optional(),
  confirmed: z.boolean().refine((v) => v === true, 'You must sign and confirm this declaration'),
});

export const contractCreateSchema = z.object({
  contractNumber: z.string().trim().min(4, 'Contract number is required'),
  awardId: z.string().min(1, 'Select an awarded tender'),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().min(1, 'End date is required'),
  termsSummary: z.string().trim().min(15, 'Provide contract terms summary'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
export type VendorRegisterFormValues = z.infer<typeof vendorRegisterSchema>;
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;
export type ProcurementRequestFormValues = z.infer<typeof procurementRequestSchema>;
export type TenderWizardFormValues = z.infer<typeof tenderWizardSchema>;
export type VendorCompanyProfileFormValues = z.infer<typeof vendorCompanyProfileSchema>;
export type DecisionReasonFormValues = z.infer<typeof decisionReasonSchema>;
export type ConflictDeclarationFormValues = z.infer<typeof conflictDeclarationSchema>;
export type ContractCreateFormValues = z.infer<typeof contractCreateSchema>;
