import React, { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  MailCheck,
  ShieldAlert,
} from 'lucide-react';
import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  vendorRegisterSchema,
  type ForgotPasswordFormValues,
  type LoginFormValues,
  type ResetPasswordFormValues,
  type VendorRegisterFormValues,
} from '@utms/validation';
import { api } from '@/services/adapters';
import { ApiClientError } from '@/services/api/client';
import { useAuth } from '@/context/AuthContext';
import { env } from '@/config/env';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { Badge, Button, Card, CardContent, InlineBanner, Input, useToast } from '@/components/ui';

function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-light-grid">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex justify-center">
            <BrandLogo />
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 pt-2">{title}</h1>
          <p className="text-xs text-slate-600">{subtitle}</p>
        </div>
        <Card className="shadow-lg border-slate-200">
          <CardContent className="p-6">{children}</CardContent>
        </Card>
      </div>
    </div>
  );
}

const DEMO_ACCOUNTS = [
  { label: 'Super Admin', email: 'admin@meridian.edu' },
  { label: 'Procurement Officer', email: 'procurement@meridian.edu' },
  { label: 'Department Rep', email: 'dept@meridian.edu' },
  { label: 'Vendor (Approved)', email: 'vendor@apexscientific.com' },
  { label: 'Committee Member', email: 'committee@meridian.edu' },
  { label: 'Approver', email: 'approver@meridian.edu' },
];

export function LoginPage() {
  const { login, getDefaultDashboardPath } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: '', password: '', rememberMe: true },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const user = await login(values.identifier, values.password, values.rememberMe);
      toast({
        tone: 'success',
        title: `Welcome back, ${user.firstName}`,
        description: 'Authenticated session established.',
      });
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from || getDefaultDashboardPath(user.roles), { replace: true });
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.code === 'ACCOUNT_PENDING_APPROVAL') {
          navigate('/account-pending');
          return;
        }
        if (err.code === 'ACCOUNT_SUSPENDED') {
          navigate('/account-suspended');
          return;
        }
        setServerError(err.message);
      } else {
        setServerError('Unable to sign in. Please try again.');
      }
    }
  };

  return (
    <AuthShell
      title="Sign in to Procurement Portal"
      subtitle="Access your role-based workspace with institutional or verified vendor credentials."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {serverError && <InlineBanner tone="danger" message={serverError} />}

        <Input
          label="Email or Username"
          placeholder="name@meridian.edu"
          autoComplete="username"
          error={errors.identifier?.message}
          {...register('identifier')}
        />

        <Input
          label="Password"
          type={showPassword ? 'text' : 'password'}
          placeholder="Enter your password"
          autoComplete="current-password"
          error={errors.password?.message}
          rightElement={
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
          {...register('password')}
        />

        <div className="flex items-center justify-between text-xs">
          <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer">
            <input type="checkbox" className="rounded border-slate-300 text-teal-600" {...register('rememberMe')} />
            <span>Keep me signed in</span>
          </label>
          <Link to="/forgot-password" className="font-semibold text-teal-700 hover:underline">
            Forgot password?
          </Link>
        </div>

        <Button
          type="submit"
          variant="primary"
          className="w-full"
          loading={isSubmitting}
          rightIcon={<ArrowRight className="h-4 w-4" />}
        >
          Sign In
        </Button>

        <p className="text-center text-xs text-slate-600 pt-1">
          New supplier?{' '}
          <Link to="/register" className="font-semibold text-teal-700 hover:underline">
            Register your company
          </Link>
        </p>

        {/* Dev Sandbox Quick Fill — strictly hidden in production mode */}
        {env.useMockApi && (
          <div className="pt-4 mt-4 border-t border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Dev Sandbox Role Switcher
              </span>
              <Badge tone="teal">Mock Mode</Badge>
            </div>
            <p className="text-[11px] text-slate-500">
              Click any role below to pre-fill credentials (any 8+ char password works in dev mock mode):
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {DEMO_ACCOUNTS.map((acct) => (
                <button
                  key={acct.email}
                  type="button"
                  onClick={() => {
                    setValue('identifier', acct.email, { shouldValidate: true });
                    setValue('password', 'Password123!', { shouldValidate: true });
                  }}
                  className="rounded-lg border border-slate-200 bg-slate-50 hover:bg-teal-50 hover:border-teal-300 px-2.5 py-1.5 text-left text-[11px] font-medium text-slate-700 transition-colors cursor-pointer"
                >
                  {acct.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </form>
    </AuthShell>
  );
}

export function VendorRegisterPage() {
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<VendorRegisterFormValues>({
    resolver: zodResolver(vendorRegisterSchema),
    defaultValues: { acceptTerms: false },
  });

  const onSubmit = async (values: VendorRegisterFormValues) => {
    setServerError(null);
    try {
      await api.auth.registerVendor(values);
      navigate(`/verify-email?email=${encodeURIComponent(values.email)}`);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Registration failed.');
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-light-grid">
      <div className="w-full max-w-xl space-y-6">
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex justify-center">
            <BrandLogo />
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 pt-2">Vendor / Supplier Self-Registration</h1>
          <p className="text-xs text-slate-600">
            Create an institutional supplier account. Email verification and Procurement Office approval are required before bidding.
          </p>
        </div>

        <Card className="shadow-lg">
          <CardContent className="p-6">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              {serverError && <InlineBanner tone="danger" message={serverError} />}

              <Input
                label="Legal Company Name"
                placeholder="e.g., Meridian BioSystems LLC"
                required
                error={errors.legalName?.message}
                {...register('legalName')}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Business Registration Number"
                  placeholder="REG-2026-0001"
                  required
                  error={errors.registrationNumber?.message}
                  {...register('registrationNumber')}
                />
                <Input
                  label="Tax Identification Number (TIN)"
                  placeholder="TIN-00-0000000"
                  required
                  error={errors.taxId?.message}
                  {...register('taxId')}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Contact First Name"
                  required
                  error={errors.firstName?.message}
                  {...register('firstName')}
                />
                <Input
                  label="Contact Last Name"
                  required
                  error={errors.lastName?.message}
                  {...register('lastName')}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Business Email"
                  type="email"
                  required
                  error={errors.email?.message}
                  {...register('email')}
                />
                <Input
                  label="Contact Phone"
                  type="tel"
                  required
                  error={errors.phone?.message}
                  {...register('phone')}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Password"
                  type="password"
                  hint="Min 8 chars, 1 uppercase, 1 number"
                  required
                  error={errors.password?.message}
                  {...register('password')}
                />
                <Input
                  label="Confirm Password"
                  type="password"
                  required
                  error={errors.confirmPassword?.message}
                  {...register('confirmPassword')}
                />
              </div>

              <div className="space-y-1">
                <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-0.5 rounded border-slate-300 text-teal-600"
                    {...register('acceptTerms')}
                  />
                  <span>
                    I certify that the registration information is accurate and agree to the University e-Procurement Code of Ethics and Bid Confidentiality Policy.
                  </span>
                </label>
                {errors.acceptTerms && (
                  <p className="text-xs text-rose-600 font-medium">{errors.acceptTerms.message}</p>
                )}
              </div>

              <Button type="submit" variant="accent" className="w-full" loading={isSubmitting}>
                Submit Vendor Registration
              </Button>

              <p className="text-center text-xs text-slate-600">
                Already registered?{' '}
                <Link to="/login" className="font-semibold text-teal-700 hover:underline">
                  Sign in here
                </Link>
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({ resolver: zodResolver(forgotPasswordSchema) });

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    const res = await api.auth.forgotPassword(values.email);
    setSentMessage(res.message);
  };

  return (
    <AuthShell
      title="Reset Your Password"
      subtitle="Enter your registered account email to receive a password reset link."
    >
      {sentMessage ? (
        <div className="space-y-4 text-center">
          <div className="h-12 w-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
            <MailCheck className="h-6 w-6" />
          </div>
          <p className="text-sm text-slate-700">{sentMessage}</p>
          <div className="flex flex-col gap-2">
            <Link to="/reset-password?token=demo-reset-token-2026">
              <Button variant="outline" className="w-full">
                Continue to Reset Form
              </Button>
            </Link>
            <Link to="/login" className="text-xs font-semibold text-teal-700 hover:underline">
              Back to Sign In
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="Account Email"
            type="email"
            placeholder="name@company.com"
            error={errors.email?.message}
            {...register('email')}
          />
          <Button type="submit" variant="primary" className="w-full" loading={isSubmitting}>
            Send Reset Instructions
          </Button>
          <p className="text-center text-xs">
            <Link to="/login" className="text-slate-600 hover:text-navy-900">
              Return to Sign In
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const [done, setDone] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token: params.get('token') || '' },
  });

  const onSubmit = async (values: ResetPasswordFormValues) => {
    await api.auth.resetPassword({ token: values.token, password: values.password });
    setDone(true);
  };

  return (
    <AuthShell title="Set New Password" subtitle="Choose a strong institutional password.">
      {done ? (
        <div className="space-y-4 text-center">
          <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto" />
          <p className="text-sm font-medium text-slate-900">Password Updated Successfully</p>
          <Link to="/login">
            <Button variant="primary" className="w-full">Proceed to Sign In</Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input label="Reset Token" error={errors.token?.message} {...register('token')} />
          <Input label="New Password" type="password" error={errors.password?.message} {...register('password')} />
          <Input label="Confirm New Password" type="password" error={errors.confirmPassword?.message} {...register('confirmPassword')} />
          <Button type="submit" variant="primary" className="w-full" loading={isSubmitting} leftIcon={<KeyRound className="h-4 w-4" />}>
            Update Password
          </Button>
        </form>
      )}
    </AuthShell>
  );
}

export function EmailVerificationPage() {
  const [params] = useSearchParams();
  const email = params.get('email') || 'your business email';
  return (
    <AuthShell title="Verify Your Email Address" subtitle="Step 1 of Vendor Onboarding">
      <div className="text-center space-y-4">
        <div className="h-12 w-12 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center mx-auto">
          <MailCheck className="h-6 w-6" />
        </div>
        <p className="text-sm text-slate-700 leading-relaxed">
          We sent a verification link to <strong>{email}</strong>. Once verified, your company
          application enters the Procurement Office verification queue.
        </p>
        <div className="flex flex-col gap-2 pt-2">
          <Link to="/account-pending">
            <Button variant="accent" className="w-full">Check Approval Status</Button>
          </Link>
          <Link to="/login">
            <Button variant="outline" className="w-full">Return to Sign In</Button>
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}

export function AccountPendingPage() {
  return (
    <AuthShell title="Account Pending Approval" subtitle="Vendor Verification in Progress">
      <div className="text-center space-y-4">
        <div className="h-12 w-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
          <Clock className="h-6 w-6" />
        </div>
        <p className="text-sm text-slate-700 leading-relaxed">
          Your supplier account is currently awaiting verification by the Central Procurement Office.
          You will receive an email notification once approved for tender bidding.
        </p>
        <div className="flex flex-col gap-2">
          <Link to="/tenders"><Button variant="primary" className="w-full">Browse Public Tenders</Button></Link>
          <Link to="/login"><Button variant="outline" className="w-full">Sign In with Another Account</Button></Link>
        </div>
      </div>
    </AuthShell>
  );
}

export function AccountSuspendedPage() {
  return (
    <AuthShell title="Account Suspended" subtitle="Access Temporarily Restricted">
      <div className="text-center space-y-4">
        <div className="h-12 w-12 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center mx-auto">
          <Ban className="h-6 w-6" />
        </div>
        <p className="text-sm text-slate-700 leading-relaxed">
          This account has been suspended by University Procurement Administration. If you believe this is in error, contact <strong>procurement@meridian.edu</strong>.
        </p>
        <Link to="/"><Button variant="outline" className="w-full">Return to Public Portal</Button></Link>
      </div>
    </AuthShell>
  );
}

export function SessionExpiredPage() {
  const { clearSessionExpiredFlag } = useAuth();
  return (
    <AuthShell title="Session Expired" subtitle="Security Timeout">
      <div className="text-center space-y-4">
        <div className="h-12 w-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
          <Lock className="h-6 w-6" />
        </div>
        <p className="text-sm text-slate-700 leading-relaxed">
          For the security of sensitive procurement records, your session has expired. Please sign in again to continue.
        </p>
        <Link to="/login" onClick={clearSessionExpiredFlag}>
          <Button variant="primary" className="w-full">Sign In Again</Button>
        </Link>
      </div>
    </AuthShell>
  );
}

export function AccessDeniedPage() {
  const { getDefaultDashboardPath, isAuthenticated } = useAuth();
  return (
    <AuthShell title="Access Denied" subtitle="Insufficient Role Permissions">
      <div className="text-center space-y-4">
        <div className="h-12 w-12 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center mx-auto">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <p className="text-sm text-slate-700 leading-relaxed">
          Your role does not have authorization to view this screen. All resource permissions are enforced on the server.
        </p>
        <Link to={isAuthenticated ? getDefaultDashboardPath() : '/'}>
          <Button variant="primary" className="w-full">Return to My Workspace</Button>
        </Link>
      </div>
    </AuthShell>
  );
}

export function NotFoundPage() {
  return (
    <AuthShell title="Page Not Found (404)" subtitle="The requested procurement route does not exist">
      <div className="text-center space-y-4">
        <div className="h-12 w-12 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center mx-auto">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <p className="text-sm text-slate-600">
          Verify the URL or return to the University Tender Management System portal.
        </p>
        <div className="flex flex-col gap-2">
          <Link to="/"><Button variant="primary" className="w-full">Go to Home</Button></Link>
          <Link to="/tenders"><Button variant="outline" className="w-full">Explore Tenders</Button></Link>
        </div>
      </div>
    </AuthShell>
  );
}
