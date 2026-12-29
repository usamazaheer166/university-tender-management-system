import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Plus,
  Save,
  Send,
  Trash2,
} from 'lucide-react';
import type {
  DocumentItem,
  EvaluationMethod,
  ProcurementType,
  TenderCriterion,
  TenderLineItem,
} from '@utms/shared-types';
import { api } from '@/services/adapters';
import { PageHeader } from '@/components/layout/BrandLogo';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  ConfirmDialog,
  FileUploadDropzone,
  InlineBanner,
  Input,
  PageTransition,
  Select,
  Textarea,
  useToast,
} from '@/components/ui';
import { cn, formatCurrency, humanizeEnum } from '@/lib/utils';

const WIZARD_STEPS = [
  'Basic Info',
  'Dept & Category',
  'Procurement Type',
  'Scope & Description',
  'Technical Specs',
  'Line Items',
  'Eligibility',
  'Required Docs',
  'Evaluation Method',
  'Dates & Deadlines',
  'Tender Uploads',
  'Review & Preview',
  'Submit / Publish',
];

export function TenderWizardPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { toast } = useToast();

  const [step, setStep] = useState(0);
  const [stepError, setStepError] = useState<string | null>(null);
  const [confirmPublish, setConfirmPublish] = useState(false);

  const [form, setForm] = useState({
    referenceNumber: `UNI/PROC/2026/${Math.floor(100 + Math.random() * 899)}`,
    title: '',
    departmentId: 'dept-it',
    categoryId: 'cat-it',
    procurementType: 'OPEN_COMPETITIVE' as ProcurementType,
    estimatedBudget: '250000.00',
    scopeOfWork: '',
    description: '',
    technicalSpecifications: '',
    submissionInstructions:
      'Upload technical and financial proposals via the sealed Bid Workspace prior to the server deadline.',
    evaluationMethod: 'TWO_ENVELOPE_WEIGHTED' as EvaluationMethod,
    twoEnvelopeEnabled: true,
    publicationDate: new Date().toISOString().slice(0, 16),
    clarificationDeadline: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 16),
    submissionDeadline: new Date(Date.now() + 21 * 86400000).toISOString().slice(0, 16),
    openingSchedule: new Date(Date.now() + 22 * 86400000).toISOString().slice(0, 16),
    validityPeriodDays: 90,
  });

  const [lineItems, setLineItems] = useState<TenderLineItem[]>([
    { id: 'li-init-1', itemNumber: '1.1', description: 'Primary Equipment / Deliverable', specification: 'Per technical annex', quantity: 1, unit: 'Lot' },
  ]);
  const [eligibility, setEligibility] = useState<string[]>([
    'Valid corporate registration and active tax compliance certificate.',
    'Minimum 3 years verifiable higher-education or enterprise supply experience.',
  ]);
  const [newEligibility, setNewEligibility] = useState('');
  const [requiredDocs, setRequiredDocs] = useState<
    { code: string; label: string; required: boolean; envelope: 'TECHNICAL' | 'FINANCIAL' | 'GENERAL' }[]
  >([
    { code: 'TECH_PROP', label: 'Technical Compliance Matrix & Proposal', required: true, envelope: 'TECHNICAL' },
    { code: 'FIN_SCHED', label: 'Signed Financial Pricing Schedule', required: true, envelope: 'FINANCIAL' },
  ]);
  const [criteria, setCriteria] = useState<TenderCriterion[]>([
    { id: 'cr-1', name: 'Technical Specification Compliance', description: 'Adherence to mandatory specifications.', category: 'TECHNICAL', weightPercent: 40, maxScore: 100, passThreshold: 70 },
    { id: 'cr-2', name: 'Delivery & Warranty SLA', description: 'Implementation plan and after-sales support.', category: 'TECHNICAL', weightPercent: 30, maxScore: 100, passThreshold: 65 },
    { id: 'cr-3', name: 'Evaluated Life-Cycle Cost', description: 'Total evaluated commercial price.', category: 'FINANCIAL', weightPercent: 30, maxScore: 100 },
  ]);
  const [publicDocs, setPublicDocs] = useState<DocumentItem[]>([]);

  const { data: deptsRes } = useQuery({
    queryKey: ['departments-wizard'],
    queryFn: () => api.departments.list({ pageSize: 50 }),
  });
  const { data: categories = [] } = useQuery({
    queryKey: ['categories-wizard'],
    queryFn: () => api.departments.listCategories(),
  });
  const { data: existingTender } = useQuery({
    queryKey: ['tender-edit', id],
    queryFn: () => api.tenders.getById(id!),
    enabled: isEdit,
  });

  useEffect(() => {
    if (!existingTender) return;
    setForm({
      referenceNumber: existingTender.referenceNumber,
      title: existingTender.title,
      departmentId: existingTender.departmentId,
      categoryId: existingTender.categoryId,
      procurementType: existingTender.procurementType,
      estimatedBudget: existingTender.estimatedBudget || '0.00',
      scopeOfWork: existingTender.scopeOfWork,
      description: existingTender.description,
      technicalSpecifications: existingTender.technicalSpecifications,
      submissionInstructions: existingTender.submissionInstructions,
      evaluationMethod: existingTender.evaluationMethod,
      twoEnvelopeEnabled: existingTender.twoEnvelopeEnabled,
      publicationDate: existingTender.publicationDate.slice(0, 16),
      clarificationDeadline: existingTender.clarificationDeadline.slice(0, 16),
      submissionDeadline: existingTender.submissionDeadline.slice(0, 16),
      openingSchedule: (existingTender.openingSchedule || existingTender.submissionDeadline).slice(0, 16),
      validityPeriodDays: existingTender.validityPeriodDays,
    });
    if (existingTender.lineItems.length) setLineItems(existingTender.lineItems);
    if (existingTender.eligibilityRequirements.length) setEligibility(existingTender.eligibilityRequirements);
    if (existingTender.requiredDocuments.length) setRequiredDocs(existingTender.requiredDocuments);
    if (existingTender.evaluationCriteria.length) setCriteria(existingTender.evaluationCriteria);
    if (existingTender.publicDocuments.length) setPublicDocs(existingTender.publicDocuments);
  }, [existingTender]);

  const totalWeight = criteria.reduce((sum, c) => sum + Number(c.weightPercent || 0), 0);

  const validateCurrentStep = (): boolean => {
    setStepError(null);
    if (step === 0 && (form.referenceNumber.trim().length < 4 || form.title.trim().length < 6)) {
      setStepError('Enter a valid reference number and a tender title of at least 6 characters.');
      return false;
    }
    if (step === 3 && (form.scopeOfWork.trim().length < 15 || form.description.trim().length < 15)) {
      setStepError('Provide both Scope of Work and Description (at least 15 characters each).');
      return false;
    }
    if (step === 4 && form.technicalSpecifications.trim().length < 10) {
      setStepError('Enter technical specifications (at least 10 characters).');
      return false;
    }
    if (step === 8 && totalWeight !== 100) {
      setStepError(`Evaluation criteria weights must sum to 100% (currently ${totalWeight}%).`);
      return false;
    }
    if (step === 9 && new Date(form.submissionDeadline) <= new Date(form.clarificationDeadline)) {
      setStepError('Submission deadline must be after the clarification deadline.');
      return false;
    }
    return true;
  };

  const saveMutation = useMutation({
    mutationFn: async (publishNow: boolean) => {
      const payload = {
        ...form,
        publicationDate: new Date(form.publicationDate).toISOString(),
        clarificationDeadline: new Date(form.clarificationDeadline).toISOString(),
        submissionDeadline: new Date(form.submissionDeadline).toISOString(),
        openingSchedule: new Date(form.openingSchedule).toISOString(),
        lineItems,
        eligibilityRequirements: eligibility,
        requiredDocuments: requiredDocs,
        evaluationCriteria: criteria,
        publicDocuments: publicDocs,
        status: publishNow ? ('OPEN' as const) : ('DRAFT' as const),
      };
      if (isEdit && id) {
        const updated = await api.tenders.update(id, payload);
        return publishNow ? api.tenders.publish(updated.id) : updated;
      }
      return api.tenders.create(payload);
    },
    onSuccess: (tender, publishNow) => {
      setConfirmPublish(false);
      void qc.invalidateQueries({ queryKey: ['procurement-tenders'] });
      void qc.invalidateQueries({ queryKey: ['public-tenders'] });
      toast({
        tone: 'success',
        title: publishNow ? 'Tender Published Live' : 'Tender Draft Saved',
        description: `${tender.referenceNumber} ${publishNow ? 'is now open on the public portal.' : 'saved to drafts.'}`,
      });
      navigate(`/procurement/tenders/${tender.id}`);
    },
  });

  const goNext = () => {
    if (validateCurrentStep() && step < WIZARD_STEPS.length - 1) {
      setStep((s) => s + 1);
    }
  };

  return (
    <PageTransition className="max-w-5xl mx-auto space-y-6">
      <PageHeader
        title={isEdit ? `Edit Tender: ${form.referenceNumber}` : 'Multi-Step Tender Authoring Wizard'}
        description={`Step ${step + 1} of ${WIZARD_STEPS.length}: ${WIZARD_STEPS[step]}`}
        actions={
          <Button
            variant="outline"
            size="sm"
            loading={saveMutation.isPending}
            onClick={() => saveMutation.mutate(false)}
            leftIcon={<Save className="h-3.5 w-3.5" />}
          >
            Save Draft
          </Button>
        }
      />

      {/* Step Indicator */}
      <div className="overflow-x-auto pb-2">
        <ol className="flex items-center gap-1.5 min-w-max">
          {WIZARD_STEPS.map((label, idx) => {
            const done = idx < step;
            const current = idx === step;
            return (
              <li key={label}>
                <button
                  type="button"
                  onClick={() => idx <= step && setStep(idx)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer',
                    current && 'bg-navy-900 text-white border-navy-900',
                    done && 'bg-teal-50 text-teal-800 border-teal-200',
                    !current && !done && 'bg-white text-slate-500 border-slate-200',
                  )}
                >
                  <span className="font-mono text-[10px]">{done ? <Check className="h-3 w-3" /> : idx + 1}</span>
                  <span>{label}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      <Card>
        <CardHeader title={`${step + 1}. ${WIZARD_STEPS[step]}`} />
        <CardContent className="space-y-5">
          {stepError && <InlineBanner tone="danger" message={stepError} />}

          {step === 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Unique Tender Reference Number"
                required
                value={form.referenceNumber}
                onChange={(e) => setForm({ ...form, referenceNumber: e.target.value })}
              />
              <Input
                label="Estimated Budget (USD)"
                required
                value={form.estimatedBudget}
                onChange={(e) => setForm({ ...form, estimatedBudget: e.target.value })}
              />
              <div className="sm:col-span-2">
                <Input
                  label="Official Tender Title"
                  required
                  placeholder="e.g., Campus-Wide Analytical Instrumentation Modernization"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Originating University Department"
                value={form.departmentId}
                onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
                options={(deptsRes?.data || []).map((d) => ({ value: d.id, label: d.name }))}
              />
              <Select
                label="Procurement Category"
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                options={categories.map((c) => ({ value: c.id, label: c.name }))}
              />
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <Select
                label="Procurement Method / Type"
                value={form.procurementType}
                onChange={(e) => setForm({ ...form, procurementType: e.target.value as ProcurementType })}
                options={[
                  { value: 'OPEN_COMPETITIVE', label: 'Open Competitive Tender' },
                  { value: 'RESTRICTED_TENDER', label: 'Restricted Tender' },
                  { value: 'REQUEST_FOR_PROPOSAL', label: 'Request for Proposal (RFP)' },
                  { value: 'REQUEST_FOR_QUOTATION', label: 'Request for Quotation (RFQ)' },
                  { value: 'FRAMEWORK_AGREEMENT', label: 'Framework Agreement' },
                ]}
              />
              <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-4 cursor-pointer bg-slate-50/70">
                <input
                  type="checkbox"
                  checked={form.twoEnvelopeEnabled}
                  onChange={(e) => setForm({ ...form, twoEnvelopeEnabled: e.target.checked })}
                  className="mt-1 rounded border-slate-300 text-teal-600"
                />
                <div className="text-xs">
                  <p className="font-semibold text-slate-900">Enforce Two-Envelope Sealed Evaluation</p>
                  <p className="text-slate-600 mt-0.5">
                    Keeps technical and financial proposals strictly separated. Financial pricing stays hidden until technical qualification & authorized financial opening.
                  </p>
                </div>
              </label>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <Textarea
                label="Public Summary & Description"
                required
                rows={4}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
              <Textarea
                label="Detailed Scope of Work"
                required
                rows={4}
                value={form.scopeOfWork}
                onChange={(e) => setForm({ ...form, scopeOfWork: e.target.value })}
              />
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <Textarea
                label="Technical Specifications & Compliance Standards"
                required
                rows={5}
                value={form.technicalSpecifications}
                onChange={(e) => setForm({ ...form, technicalSpecifications: e.target.value })}
              />
              <Textarea
                label="Vendor Submission Instructions"
                required
                rows={3}
                value={form.submissionInstructions}
                onChange={(e) => setForm({ ...form, submissionInstructions: e.target.value })}
              />
            </div>
          )}

          {step === 5 && (
            <div className="space-y-3">
              {lineItems.map((li, idx) => (
                <div key={li.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end rounded-xl border border-slate-200 p-3.5">
                  <div className="sm:col-span-2">
                    <Input
                      label="Item #"
                      value={li.itemNumber}
                      onChange={(e) => setLineItems((prev) => prev.map((x, i) => (i === idx ? { ...x, itemNumber: e.target.value } : x)))}
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <Input
                      label="Description"
                      value={li.description}
                      onChange={(e) => setLineItems((prev) => prev.map((x, i) => (i === idx ? { ...x, description: e.target.value } : x)))}
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <Input
                      label="Specification"
                      value={li.specification}
                      onChange={(e) => setLineItems((prev) => prev.map((x, i) => (i === idx ? { ...x, specification: e.target.value } : x)))}
                    />
                  </div>
                  <div className="sm:col-span-1">
                    <Input
                      label="Qty"
                      type="number"
                      min={1}
                      value={li.quantity}
                      onChange={(e) => setLineItems((prev) => prev.map((x, i) => (i === idx ? { ...x, quantity: Number(e.target.value) } : x)))}
                    />
                  </div>
                  <div className="sm:col-span-2 flex gap-1.5">
                    <Input
                      label="Unit"
                      value={li.unit}
                      onChange={(e) => setLineItems((prev) => prev.map((x, i) => (i === idx ? { ...x, unit: e.target.value } : x)))}
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-rose-600 mb-0.5"
                      onClick={() => setLineItems((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Plus className="h-3.5 w-3.5" />}
                onClick={() =>
                  setLineItems((prev) => [
                    ...prev,
                    { id: `li-${Date.now()}`, itemNumber: `1.${prev.length + 1}`, description: '', specification: '', quantity: 1, unit: 'Units' },
                  ])
                }
              >
                Add Line Item
              </Button>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="Add an eligibility requirement (e.g., ISO 9001 accreditation)..."
                  value={newEligibility}
                  onChange={(e) => setNewEligibility(e.target.value)}
                />
                <Button
                  variant="primary"
                  onClick={() => {
                    if (!newEligibility.trim()) return;
                    setEligibility((prev) => [...prev, newEligibility.trim()]);
                    setNewEligibility('');
                  }}
                >
                  Add
                </Button>
              </div>
              <ul className="space-y-2">
                {eligibility.map((req, idx) => (
                  <li key={idx} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-3.5 py-2.5 text-xs">
                    <span>{req}</span>
                    <button
                      type="button"
                      onClick={() => setEligibility((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-rose-600 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {step === 7 && (
            <div className="space-y-3">
              {requiredDocs.map((doc, idx) => (
                <div key={doc.code + idx} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end rounded-lg border border-slate-200 p-3">
                  <div className="sm:col-span-6">
                    <Input
                      label="Required Document Label"
                      value={doc.label}
                      onChange={(e) => setRequiredDocs((prev) => prev.map((d, i) => (i === idx ? { ...d, label: e.target.value } : d)))}
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <Select
                      label="Envelope"
                      value={doc.envelope}
                      onChange={(e) =>
                        setRequiredDocs((prev) =>
                          prev.map((d, i) => (i === idx ? { ...d, envelope: e.target.value as 'TECHNICAL' | 'FINANCIAL' | 'GENERAL' } : d)),
                        )
                      }
                      options={[
                        { value: 'TECHNICAL', label: 'Technical Envelope' },
                        { value: 'FINANCIAL', label: 'Financial Envelope' },
                        { value: 'GENERAL', label: 'General Compliance' },
                      ]}
                    />
                  </div>
                  <div className="sm:col-span-2 flex justify-end">
                    <Button variant="ghost" size="sm" className="text-rose-600" onClick={() => setRequiredDocs((prev) => prev.filter((_, i) => i !== idx))}>
                      Remove
                    </Button>
                  </div>
                </div>
              ))}
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Plus className="h-3.5 w-3.5" />}
                onClick={() =>
                  setRequiredDocs((prev) => [
                    ...prev,
                    { code: `DOC_${prev.length + 1}`, label: 'Additional Compliance Document', required: true, envelope: 'TECHNICAL' },
                  ])
                }
              >
                Add Required Document
              </Button>
            </div>
          )}

          {step === 8 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <Select
                  label="Evaluation Methodology"
                  value={form.evaluationMethod}
                  onChange={(e) => setForm({ ...form, evaluationMethod: e.target.value as EvaluationMethod })}
                  options={[
                    { value: 'TWO_ENVELOPE_WEIGHTED', label: 'Two-Envelope Weighted Technical & Financial' },
                    { value: 'QUALITY_AND_COST_BASED', label: 'Quality and Cost-Based Selection (QCBS)' },
                    { value: 'TECHNICAL_COMPLIANCE_LOWEST_PRICE', label: 'Technical Pass/Fail + Lowest Price' },
                    { value: 'LOWEST_EVALUATED_PRICE', label: 'Lowest Evaluated Compliant Price' },
                  ]}
                />
                <div className="pt-5">
                  <Badge tone={totalWeight === 100 ? 'emerald' : 'rose'}>
                    Total Criteria Weight: {totalWeight}% (must equal 100%)
                  </Badge>
                </div>
              </div>
              {criteria.map((cr, idx) => (
                <div key={cr.id} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end rounded-lg border border-slate-200 p-3">
                  <div className="sm:col-span-5">
                    <Input
                      label="Criterion Name"
                      value={cr.name}
                      onChange={(e) => setCriteria((prev) => prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))}
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <Select
                      label="Category"
                      value={cr.category}
                      onChange={(e) => setCriteria((prev) => prev.map((x, i) => (i === idx ? { ...x, category: e.target.value as 'TECHNICAL' | 'FINANCIAL' } : x)))}
                      options={[
                        { value: 'TECHNICAL', label: 'Technical' },
                        { value: 'FINANCIAL', label: 'Financial' },
                      ]}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Input
                      label="Weight %"
                      type="number"
                      min={0}
                      max={100}
                      value={cr.weightPercent}
                      onChange={(e) => setCriteria((prev) => prev.map((x, i) => (i === idx ? { ...x, weightPercent: Number(e.target.value) } : x)))}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Input
                      label="Pass Min"
                      type="number"
                      value={cr.passThreshold ?? 0}
                      onChange={(e) => setCriteria((prev) => prev.map((x, i) => (i === idx ? { ...x, passThreshold: Number(e.target.value) } : x)))}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {step === 9 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input label="Publication Date & Time" type="datetime-local" value={form.publicationDate} onChange={(e) => setForm({ ...form, publicationDate: e.target.value })} />
              <Input label="Clarification / Q&A Deadline" type="datetime-local" value={form.clarificationDeadline} onChange={(e) => setForm({ ...form, clarificationDeadline: e.target.value })} />
              <Input label="Bid Submission Deadline (Server-Enforced)" type="datetime-local" value={form.submissionDeadline} onChange={(e) => setForm({ ...form, submissionDeadline: e.target.value })} />
              <Input label="Scheduled Bid Opening" type="datetime-local" value={form.openingSchedule} onChange={(e) => setForm({ ...form, openingSchedule: e.target.value })} />
              <Input label="Bid Validity Period (Days)" type="number" min={15} max={365} value={form.validityPeriodDays} onChange={(e) => setForm({ ...form, validityPeriodDays: Number(e.target.value) })} />
            </div>
          )}

          {step === 10 && (
            <FileUploadDropzone
              label="Upload Public Tender Notice, Technical Annexes & BOQ Templates"
              existingFiles={publicDocs}
              onUploadFile={async (file, onProgress) => {
                const doc = await api.documents.uploadFile(
                  file,
                  { relatedEntityType: 'TENDER', relatedEntityId: id || 'new', documentType: 'TENDER_NOTICE', accessScope: 'PUBLIC' },
                  onProgress,
                );
                setPublicDocs((prev) => [...prev, doc]);
                return { id: doc.id, fileName: doc.fileName };
              }}
              onRemove={(docId) => setPublicDocs((prev) => prev.filter((d) => d.id !== docId))}
            />
          )}

          {step === 11 && (
            <div className="space-y-4 text-xs">
              <InlineBanner tone="info" message="Preview how this tender dossier will appear to external suppliers before publishing." />
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-navy-900">{form.referenceNumber}</span>
                  <Badge tone="teal">{humanizeEnum(form.procurementType)}</Badge>
                  <Badge tone="navy">{humanizeEnum(form.evaluationMethod)}</Badge>
                </div>
                <h3 className="text-lg font-bold text-slate-900">{form.title || 'Untitled Tender'}</h3>
                <p className="text-slate-600">{form.description}</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-200">
                  <div><span className="text-slate-500">Est. Budget:</span> <strong className="block text-navy-900">{formatCurrency(form.estimatedBudget)}</strong></div>
                  <div><span className="text-slate-500">Line Items:</span> <strong className="block">{lineItems.length}</strong></div>
                  <div><span className="text-slate-500">Criteria Weight:</span> <strong className="block">{totalWeight}%</strong></div>
                  <div><span className="text-slate-500">Public Docs:</span> <strong className="block">{publicDocs.length}</strong></div>
                </div>
              </div>
            </div>
          )}

          {step === 12 && (
            <div className="text-center py-6 space-y-4">
              <CheckCircle2 className="h-12 w-12 text-teal-600 mx-auto" />
              <h3 className="text-lg font-bold text-slate-900">Ready to Save or Publish</h3>
              <p className="text-xs text-slate-600 max-w-md mx-auto">
                Save as a private Draft for internal review, or Publish immediately to make{' '}
                <strong>{form.referenceNumber}</strong> discoverable on the Public Tender Portal.
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <Button
                  variant="outline"
                  loading={saveMutation.isPending}
                  onClick={() => saveMutation.mutate(false)}
                  leftIcon={<Save className="h-4 w-4" />}
                >
                  Save as Draft
                </Button>
                <Button
                  variant="accent"
                  onClick={() => setConfirmPublish(true)}
                  leftIcon={<Send className="h-4 w-4" />}
                >
                  Publish Tender Live
                </Button>
              </div>
            </div>
          )}
        </CardContent>

        <CardFooter>
          <Button
            variant="outline"
            size="sm"
            disabled={step === 0}
            onClick={() => {
              setStepError(null);
              setStep((s) => Math.max(0, s - 1));
            }}
            leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}
          >
            Previous Step
          </Button>
          {step < WIZARD_STEPS.length - 1 && (
            <Button
              variant="primary"
              size="sm"
              onClick={goNext}
              rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
            >
              Next: {WIZARD_STEPS[step + 1]}
            </Button>
          )}
        </CardFooter>
      </Card>

      <ConfirmDialog
        open={confirmPublish}
        onClose={() => setConfirmPublish(false)}
        loading={saveMutation.isPending}
        title="Confirm Live Tender Publication"
        description={`Publish ${form.referenceNumber} ("${form.title}") to the Public Tender Portal? Registered suppliers will be notified immediately.`}
        confirmLabel="Publish Now"
        onConfirm={async () => {
          await saveMutation.mutateAsync(true);
        }}
      />
    </PageTransition>
  );
}
