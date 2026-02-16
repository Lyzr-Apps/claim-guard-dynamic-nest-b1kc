'use client'

import { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import {
  HiShieldCheck,
  HiDocumentText,
  HiExclamationTriangle,
  HiCheckCircle,
  HiXCircle,
  HiClipboardDocumentList,
  HiMagnifyingGlass,
  HiPlus,
  HiArrowPath,
  HiChartBar,
  HiUser,
  HiCurrencyDollar,
  HiFlag,
  HiScale,
  HiChevronDown,
  HiChevronUp,
  HiBuildingOffice2,
  HiMapPin,
  HiCalendarDays,
  HiInformationCircle
} from 'react-icons/hi2'

// ---- TYPES ----

interface ClaimAssessment {
  claim_id: string
  status: string
  claimant_name: string
  policy_number: string
  incident_type: string
  incident_date: string
  incident_description: string
  claimed_amount: number
  location: string
  is_valid: boolean
  completeness_score: number
  missing_fields: string
  policy_eligible: boolean
  coverage_confirmed: boolean
  amount_within_limits: boolean
  validation_notes: string
  fraud_score: number
  risk_level: string
  fraud_indicators: string
  fraud_reasoning: string
  recommendation: string
  assessment_summary: string
  // Approval fields (added after review)
  approval_decision?: string
  approval_reasoning?: string
  disposition_summary?: string
  next_steps?: string
  payout_authorized?: boolean
  payout_amount?: number
  conditions?: string
  review_notes?: string
  processed_at: string
}

interface ClaimFormData {
  claimant_name: string
  policy_number: string
  incident_type: string
  incident_date: string
  location: string
  claimed_amount: string
  incident_description: string
  supporting_documents: string
}

// ---- AGENT IDS ----

const AGENT_IDS = {
  coordinator: '69930d6cf39e918121253b8b',
  intake: '69930d4c25f124ed758773d7',
  validation: '69930d4c1642f60bc66327b7',
  fraud: '69930d4c1e16b5280eb4a58b',
  approval: '69930d6c25f124ed758773da',
}

const AGENTS_INFO = [
  { id: AGENT_IDS.coordinator, name: 'Claims Processing Coordinator', role: 'Orchestrates the full claim pipeline' },
  { id: AGENT_IDS.intake, name: 'Intake Parser Agent', role: 'Extracts and structures claim data' },
  { id: AGENT_IDS.validation, name: 'Validation Agent', role: 'Verifies policy eligibility and completeness' },
  { id: AGENT_IDS.fraud, name: 'Fraud Detection Agent', role: 'Analyzes fraud risk indicators' },
  { id: AGENT_IDS.approval, name: 'Approval Agent', role: 'Executes final claim disposition' },
]

// ---- SAMPLE DATA ----

const SAMPLE_CLAIMS: ClaimAssessment[] = [
  {
    claim_id: 'CLM-48271',
    status: 'Auto-Approved',
    claimant_name: 'John Smith',
    policy_number: 'POL-2025-001234',
    incident_type: 'Auto',
    incident_date: '2026-02-10',
    incident_description: 'Rear-end collision at intersection of Main St and Oak Ave. Other driver ran a red light.',
    claimed_amount: 15000,
    location: 'Springfield, IL',
    is_valid: true,
    completeness_score: 95,
    missing_fields: 'None',
    policy_eligible: true,
    coverage_confirmed: true,
    amount_within_limits: true,
    validation_notes: 'All checks passed. Policy covers collision incidents.',
    fraud_score: 15,
    risk_level: 'low',
    fraud_indicators: 'None',
    fraud_reasoning: 'No fraud indicators detected. Claim details are consistent.',
    recommendation: 'Approve for standard processing',
    assessment_summary: 'Claim is complete, valid, and low-risk. Auto-approved for payout.',
    processed_at: '2026-02-11T09:30:00Z',
  },
  {
    claim_id: 'CLM-48272',
    status: 'Flagged for Review',
    claimant_name: 'Maria Garcia',
    policy_number: 'POL-2025-005678',
    incident_type: 'Property',
    incident_date: '2026-02-08',
    incident_description: 'Burst pipe caused flooding in basement, damaging furniture and electronics.',
    claimed_amount: 45000,
    location: 'Denver, CO',
    is_valid: true,
    completeness_score: 82,
    missing_fields: 'Detailed inventory list of damaged items',
    policy_eligible: true,
    coverage_confirmed: true,
    amount_within_limits: true,
    validation_notes: 'Missing detailed inventory. Amount is at the higher end for water damage claims.',
    fraud_score: 52,
    risk_level: 'medium',
    fraud_indicators: 'Amount anomaly detected, timing proximity to policy renewal',
    fraud_reasoning: 'Claimed amount is 35% above average for similar water damage claims. Claim filed 2 weeks after policy renewal with increased coverage.',
    recommendation: 'Manual review recommended before approval',
    assessment_summary: 'Claim requires human review due to medium fraud risk and missing documentation.',
    processed_at: '2026-02-09T14:15:00Z',
  },
  {
    claim_id: 'CLM-48273',
    status: 'Rejected',
    claimant_name: 'David Chen',
    policy_number: 'POL-2024-009012',
    incident_type: 'Health',
    incident_date: '2026-01-28',
    incident_description: 'Emergency room visit for chest pain. CT scan, blood work, and overnight observation.',
    claimed_amount: 78000,
    location: 'San Francisco, CA',
    is_valid: false,
    completeness_score: 60,
    missing_fields: 'Medical records, attending physician statement, itemized hospital bill',
    policy_eligible: false,
    coverage_confirmed: false,
    amount_within_limits: false,
    validation_notes: 'Policy expired on 2026-01-15. Claim amount exceeds previous policy limit of $50,000.',
    fraud_score: 78,
    risk_level: 'high',
    fraud_indicators: 'Expired policy, amount exceeds limits, duplicate claim pattern',
    fraud_reasoning: 'Policy was expired at time of incident. Similar claim was filed under a different policy number 3 months ago. Amount significantly exceeds policy limits.',
    recommendation: 'Reject claim. Refer to Special Investigations Unit.',
    assessment_summary: 'Claim rejected due to expired policy, excessive amount, and high fraud risk indicators.',
    processed_at: '2026-02-01T11:45:00Z',
  },
  {
    claim_id: 'CLM-48274',
    status: 'Auto-Approved',
    claimant_name: 'Sarah Johnson',
    policy_number: 'POL-2025-003456',
    incident_type: 'Auto',
    incident_date: '2026-02-12',
    incident_description: 'Fender bender in parking lot. Minor scratches and dent on rear bumper.',
    claimed_amount: 2500,
    location: 'Austin, TX',
    is_valid: true,
    completeness_score: 98,
    missing_fields: 'None',
    policy_eligible: true,
    coverage_confirmed: true,
    amount_within_limits: true,
    validation_notes: 'All documentation complete. Low-value claim within standard range.',
    fraud_score: 5,
    risk_level: 'low',
    fraud_indicators: 'None',
    fraud_reasoning: 'Very low risk. Claim amount is reasonable for minor parking lot damage.',
    recommendation: 'Approve immediately',
    assessment_summary: 'Simple, low-risk claim. Auto-approved for expedited payout.',
    processed_at: '2026-02-13T08:20:00Z',
  },
  {
    claim_id: 'CLM-48275',
    status: 'Flagged for Review',
    claimant_name: 'Robert Williams',
    policy_number: 'POL-2025-007890',
    incident_type: 'Property',
    incident_date: '2026-02-05',
    incident_description: 'Kitchen fire caused by faulty wiring. Significant damage to kitchen and adjacent dining room.',
    claimed_amount: 85000,
    location: 'Chicago, IL',
    is_valid: true,
    completeness_score: 88,
    missing_fields: 'Fire marshal report pending',
    policy_eligible: true,
    coverage_confirmed: true,
    amount_within_limits: true,
    validation_notes: 'Fire marshal report still pending. Claim amount is within policy limits but on the higher end.',
    fraud_score: 45,
    risk_level: 'medium',
    fraud_indicators: 'Pending official report, high claim amount',
    fraud_reasoning: 'Awaiting fire marshal confirmation of cause. Amount is significant but within range for kitchen fires.',
    recommendation: 'Hold for fire marshal report before final decision',
    assessment_summary: 'Claim on hold pending fire marshal report. Medium risk due to claim size.',
    processed_at: '2026-02-06T16:00:00Z',
  },
]

// ---- HELPERS ----

function parseAgentResult(result: any): any {
  let parsedResult: any = result?.response?.result
  if (typeof parsedResult === 'string') {
    try {
      parsedResult = JSON.parse(parsedResult)
    } catch {
      // keep as string
    }
  }
  if (typeof result?.response === 'string') {
    try {
      const parsed = JSON.parse(result.response)
      parsedResult = parsed?.result || parsed
    } catch {
      // fallback
    }
  }
  if (!parsedResult || (typeof parsedResult === 'object' && Object.keys(parsedResult).length === 0)) {
    if (result?.raw_response) {
      try {
        const raw = JSON.parse(result.raw_response)
        parsedResult = raw?.result || raw
      } catch {
        // fallback
      }
    }
  }
  return parsedResult
}

function getStatusColor(status: string): string {
  const s = (status ?? '').toLowerCase()
  if (s.includes('approved') || s.includes('auto-approved')) return 'bg-emerald-100 text-emerald-800 border-emerald-300'
  if (s.includes('flagged') || s.includes('review')) return 'bg-amber-100 text-amber-800 border-amber-300'
  if (s.includes('rejected') || s.includes('denied')) return 'bg-red-100 text-red-800 border-red-300'
  return 'bg-gray-100 text-gray-800 border-gray-300'
}

function getStatusIcon(status: string) {
  const s = (status ?? '').toLowerCase()
  if (s.includes('approved') || s.includes('auto-approved')) return <HiCheckCircle className="w-4 h-4" />
  if (s.includes('flagged') || s.includes('review')) return <HiExclamationTriangle className="w-4 h-4" />
  if (s.includes('rejected') || s.includes('denied')) return <HiXCircle className="w-4 h-4" />
  return <HiInformationCircle className="w-4 h-4" />
}

function getFraudScoreColor(score: number): string {
  if (score <= 30) return 'text-emerald-700'
  if (score <= 60) return 'text-amber-700'
  return 'text-red-700'
}

function getRiskBadge(level: string): string {
  const l = (level ?? '').toLowerCase()
  if (l === 'low') return 'bg-emerald-100 text-emerald-800 border-emerald-300'
  if (l === 'medium') return 'bg-amber-100 text-amber-800 border-amber-300'
  if (l === 'high') return 'bg-red-100 text-red-800 border-red-300'
  return 'bg-gray-100 text-gray-800 border-gray-300'
}

function formatCurrency(amount: number | undefined): string {
  if (amount === undefined || amount === null) return '$0.00'
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount)
}

function formatDate(dateStr: string | undefined): string {
  if (!dateStr) return 'N/A'
  try {
    return new Date(dateStr).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
  } catch {
    return dateStr
  }
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

// ---- INLINE COMPONENTS ----

function StatCard({ icon, label, value, accent }: { icon: React.ReactNode; label: string; value: number; accent?: string }) {
  return (
    <Card className="shadow-md border border-border/50">
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground tracking-wide">{label}</p>
            <p className={`text-3xl font-bold mt-1 font-serif ${accent ?? 'text-foreground'}`}>{value}</p>
          </div>
          <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function ValidationCheck({ label, value }: { label: string; value: boolean | undefined }) {
  const isTrue = value === true
  return (
    <div className="flex items-center justify-between py-2 px-3 rounded-md bg-background/60">
      <span className="text-sm text-muted-foreground">{label}</span>
      {isTrue ? (
        <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-300 gap-1">
          <HiCheckCircle className="w-3.5 h-3.5" /> Pass
        </Badge>
      ) : (
        <Badge variant="outline" className="bg-red-50 text-red-700 border-red-300 gap-1">
          <HiXCircle className="w-3.5 h-3.5" /> Fail
        </Badge>
      )}
    </div>
  )
}

function FraudGauge({ score }: { score: number }) {
  const safeScore = score ?? 0
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative w-32 h-32">
        <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r="50" fill="none" stroke="hsl(var(--muted))" strokeWidth="10" />
          <circle
            cx="60"
            cy="60"
            r="50"
            fill="none"
            stroke={safeScore <= 30 ? '#059669' : safeScore <= 60 ? '#d97706' : '#dc2626'}
            strokeWidth="10"
            strokeDasharray={`${(safeScore / 100) * 314.16} 314.16`}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-3xl font-bold font-serif ${getFraudScoreColor(safeScore)}`}>{safeScore}</span>
          <span className="text-xs text-muted-foreground">/100</span>
        </div>
      </div>
      <span className="text-sm font-medium text-muted-foreground">Fraud Risk Score</span>
    </div>
  )
}

function ReviewClaimCard({
  claim,
  onApprove,
  onReject,
  isProcessing,
  activeAction,
}: {
  claim: ClaimAssessment
  onApprove: (claim: ClaimAssessment) => void
  onReject: (claim: ClaimAssessment) => void
  isProcessing: boolean
  activeAction: string | null
}) {
  const [expanded, setExpanded] = useState(false)

  return (
    <Card className="shadow-md border border-border/50">
      <CardContent className="p-5">
        <div className="flex items-start justify-between mb-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-serif font-bold text-lg text-foreground">{claim?.claim_id ?? 'N/A'}</span>
              <Badge variant="outline" className={getRiskBadge(claim?.risk_level ?? '')}>
                {(claim?.risk_level ?? 'unknown').toUpperCase()} RISK
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">{claim?.claimant_name ?? 'Unknown'}</p>
          </div>
          <div className="text-right">
            <p className="font-serif font-bold text-lg text-foreground">{formatCurrency(claim?.claimed_amount)}</p>
            <p className="text-xs text-muted-foreground">{claim?.incident_type ?? 'N/A'}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-3">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <HiShieldCheck className="w-4 h-4 text-primary" />
            <span>Fraud Score: <strong className={getFraudScoreColor(claim?.fraud_score ?? 0)}>{claim?.fraud_score ?? 0}</strong></span>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <HiChartBar className="w-4 h-4 text-primary" />
            <span>Completeness: <strong>{claim?.completeness_score ?? 0}%</strong></span>
          </div>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-md p-3 mb-3">
          <p className="text-sm text-amber-800">{claim?.fraud_reasoning ?? 'No fraud reasoning available.'}</p>
        </div>

        {claim?.approval_decision && (
          <Collapsible open={expanded} onOpenChange={setExpanded}>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" size="sm" className="w-full gap-2 text-muted-foreground mb-2">
                {expanded ? <HiChevronUp className="w-4 h-4" /> : <HiChevronDown className="w-4 h-4" />}
                View Disposition
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="bg-background rounded-md p-3 space-y-2 border border-border/50">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">Decision:</span>
                  <Badge variant="outline" className={getStatusColor(claim.approval_decision)}>
                    {claim.approval_decision}
                  </Badge>
                </div>
                {claim.disposition_summary && (
                  <div>
                    <span className="text-sm font-medium">Summary:</span>
                    <p className="text-sm text-muted-foreground mt-1">{claim.disposition_summary}</p>
                  </div>
                )}
                {claim.next_steps && (
                  <div>
                    <span className="text-sm font-medium">Next Steps:</span>
                    <p className="text-sm text-muted-foreground mt-1">{claim.next_steps}</p>
                  </div>
                )}
                {claim.payout_authorized && (
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">Payout:</span>
                    <span className="text-sm text-emerald-700 font-semibold">{formatCurrency(claim.payout_amount)}</span>
                  </div>
                )}
                {claim.review_notes && (
                  <div>
                    <span className="text-sm font-medium">Review Notes:</span>
                    <p className="text-sm text-muted-foreground mt-1">{claim.review_notes}</p>
                  </div>
                )}
              </div>
            </CollapsibleContent>
          </Collapsible>
        )}

        {!claim?.approval_decision && (
          <div className="flex gap-3 mt-2">
            <Button
              onClick={() => onApprove(claim)}
              disabled={isProcessing}
              className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
            >
              {isProcessing && activeAction === 'approve' ? (
                <HiArrowPath className="w-4 h-4 animate-spin" />
              ) : (
                <HiCheckCircle className="w-4 h-4" />
              )}
              Approve Claim
            </Button>
            <Button
              onClick={() => onReject(claim)}
              disabled={isProcessing}
              variant="destructive"
              className="flex-1 gap-2"
            >
              {isProcessing && activeAction === 'reject' ? (
                <HiArrowPath className="w-4 h-4 animate-spin" />
              ) : (
                <HiXCircle className="w-4 h-4" />
              )}
              Reject Claim
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ---- MAIN PAGE ----

export default function Page() {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [claims, setClaims] = useState<ClaimAssessment[]>([])
  const [selectedClaim, setSelectedClaim] = useState<ClaimAssessment | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [reviewProcessingId, setReviewProcessingId] = useState<string | null>(null)
  const [reviewAction, setReviewAction] = useState<string | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [showSampleData, setShowSampleData] = useState(false)

  const [formData, setFormData] = useState<ClaimFormData>({
    claimant_name: '',
    policy_number: '',
    incident_type: '',
    incident_date: '',
    location: '',
    claimed_amount: '',
    incident_description: '',
    supporting_documents: '',
  })

  // Load claims from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('claimguard_claims')
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed)) {
          setClaims(parsed)
        }
      }
    } catch {
      // ignore parse errors
    }
  }, [])

  // Persist claims to localStorage
  useEffect(() => {
    if (claims.length > 0) {
      try {
        localStorage.setItem('claimguard_claims', JSON.stringify(claims))
      } catch {
        // ignore
      }
    }
  }, [claims])

  const displayClaims = showSampleData && claims.length === 0 ? SAMPLE_CLAIMS : claims

  // Stats
  const totalClaims = displayClaims.length
  const autoApproved = displayClaims.filter(c => (c?.status ?? '').toLowerCase().includes('approved')).length
  const flaggedForReview = displayClaims.filter(c => (c?.status ?? '').toLowerCase().includes('flagged') || (c?.status ?? '').toLowerCase().includes('review')).length
  const rejected = displayClaims.filter(c => (c?.status ?? '').toLowerCase().includes('rejected')).length

  const reviewQueue = displayClaims.filter(c => {
    const s = (c?.status ?? '').toLowerCase()
    return (s.includes('flagged') || s.includes('review')) && !c?.approval_decision
  })

  // Submit new claim
  const handleSubmitClaim = useCallback(async () => {
    if (!formData.claimant_name.trim() || !formData.policy_number.trim() || !formData.incident_type || !formData.incident_description.trim()) {
      setError('Please fill in all required fields: Claimant Name, Policy Number, Incident Type, and Incident Description.')
      return
    }

    setIsProcessing(true)
    setError(null)
    setActiveAgentId(AGENT_IDS.coordinator)

    const message = `Process the following insurance claim:

Claimant Name: ${formData.claimant_name}
Policy Number: ${formData.policy_number}
Incident Type: ${formData.incident_type}
Incident Date: ${formData.incident_date || 'Not provided'}
Location: ${formData.location || 'Not provided'}
Claimed Amount: $${formData.claimed_amount || '0'}
Incident Description: ${formData.incident_description}
Supporting Documents: ${formData.supporting_documents || 'None provided'}

Please parse, validate, check for fraud, and provide a complete assessment with claim_id, status, validation scores, and fraud analysis.`

    try {
      const result = await callAIAgent(message, AGENT_IDS.coordinator)

      if (result?.success) {
        const data = parseAgentResult(result)

        if (data && typeof data === 'object') {
          const newClaim: ClaimAssessment = {
            claim_id: data?.claim_id ?? `CLM-${Date.now().toString().slice(-5)}`,
            status: data?.status ?? 'Pending',
            claimant_name: data?.claimant_name ?? formData.claimant_name,
            policy_number: data?.policy_number ?? formData.policy_number,
            incident_type: data?.incident_type ?? formData.incident_type,
            incident_date: data?.incident_date ?? formData.incident_date,
            incident_description: data?.incident_description ?? formData.incident_description,
            claimed_amount: typeof data?.claimed_amount === 'number' ? data.claimed_amount : parseFloat(formData.claimed_amount) || 0,
            location: data?.location ?? formData.location,
            is_valid: data?.is_valid ?? false,
            completeness_score: typeof data?.completeness_score === 'number' ? data.completeness_score : 0,
            missing_fields: data?.missing_fields ?? 'Unknown',
            policy_eligible: data?.policy_eligible ?? false,
            coverage_confirmed: data?.coverage_confirmed ?? false,
            amount_within_limits: data?.amount_within_limits ?? false,
            validation_notes: data?.validation_notes ?? '',
            fraud_score: typeof data?.fraud_score === 'number' ? data.fraud_score : 0,
            risk_level: data?.risk_level ?? 'unknown',
            fraud_indicators: data?.fraud_indicators ?? '',
            fraud_reasoning: data?.fraud_reasoning ?? '',
            recommendation: data?.recommendation ?? '',
            assessment_summary: data?.assessment_summary ?? '',
            processed_at: new Date().toISOString(),
          }

          setClaims(prev => [newClaim, ...prev])
          setSelectedClaim(newClaim)
          setFormData({
            claimant_name: '',
            policy_number: '',
            incident_type: '',
            incident_date: '',
            location: '',
            claimed_amount: '',
            incident_description: '',
            supporting_documents: '',
          })
          setActiveTab('assessment')
        } else {
          setError('Received an unexpected response format from the agent. Please try again.')
        }
      } else {
        setError(result?.error ?? 'Failed to process claim. Please try again.')
      }
    } catch (err) {
      setError('An unexpected error occurred while processing the claim.')
    } finally {
      setIsProcessing(false)
      setActiveAgentId(null)
    }
  }, [formData])

  // Review queue actions
  const handleReviewAction = useCallback(async (claim: ClaimAssessment, action: 'approve' | 'reject') => {
    setReviewProcessingId(claim?.claim_id ?? null)
    setReviewAction(action)
    setActiveAgentId(AGENT_IDS.approval)

    const decision = action === 'approve' ? 'Approved' : 'Rejected'
    const message = `Review and ${action} the following insurance claim:

Claim ID: ${claim?.claim_id ?? 'Unknown'}
Claimant: ${claim?.claimant_name ?? 'Unknown'}
Policy: ${claim?.policy_number ?? 'Unknown'}
Incident Type: ${claim?.incident_type ?? 'Unknown'}
Claimed Amount: ${formatCurrency(claim?.claimed_amount)}
Fraud Score: ${claim?.fraud_score ?? 0}/100
Risk Level: ${claim?.risk_level ?? 'unknown'}
Fraud Indicators: ${claim?.fraud_indicators ?? 'None'}
Fraud Reasoning: ${claim?.fraud_reasoning ?? 'None'}
Assessment Summary: ${claim?.assessment_summary ?? 'None'}

Decision: ${decision}
Please provide the final disposition with reasoning, next steps, payout details, and any conditions.`

    try {
      const result = await callAIAgent(message, AGENT_IDS.approval)

      if (result?.success) {
        const data = parseAgentResult(result)

        if (data && typeof data === 'object') {
          setClaims(prev =>
            prev.map(c => {
              if (c?.claim_id === claim?.claim_id) {
                return {
                  ...c,
                  status: data?.decision ?? decision,
                  approval_decision: data?.decision ?? decision,
                  approval_reasoning: data?.decision_reasoning ?? '',
                  disposition_summary: data?.disposition_summary ?? '',
                  next_steps: data?.next_steps ?? '',
                  payout_authorized: data?.payout_authorized ?? false,
                  payout_amount: typeof data?.payout_amount === 'number' ? data.payout_amount : 0,
                  conditions: data?.conditions ?? '',
                  review_notes: data?.review_notes ?? '',
                }
              }
              return c
            })
          )
        }
      }
    } catch {
      // silently handle
    } finally {
      setReviewProcessingId(null)
      setReviewAction(null)
      setActiveAgentId(null)
    }
  }, [])

  const handleViewAssessment = useCallback((claim: ClaimAssessment) => {
    setSelectedClaim(claim)
    setActiveTab('assessment')
  }, [])

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="border-b border-border/40 bg-card shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
                <HiShieldCheck className="w-6 h-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-2xl font-bold font-serif text-foreground tracking-tight">ClaimGuard AI</h1>
                <p className="text-sm text-muted-foreground">Intelligent Claims Processing & Fraud Detection</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Label htmlFor="sample-toggle" className="text-sm text-muted-foreground cursor-pointer">Sample Data</Label>
              <Switch
                id="sample-toggle"
                checked={showSampleData}
                onCheckedChange={setShowSampleData}
              />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6 bg-card border border-border/50 shadow-sm h-11">
            <TabsTrigger value="dashboard" className="gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <HiChartBar className="w-4 h-4" /> Dashboard
            </TabsTrigger>
            <TabsTrigger value="new-claim" className="gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <HiPlus className="w-4 h-4" /> New Claim
            </TabsTrigger>
            <TabsTrigger value="assessment" className="gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <HiDocumentText className="w-4 h-4" /> Assessment
            </TabsTrigger>
            <TabsTrigger value="review" className="gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <HiScale className="w-4 h-4" /> Review Queue
              {reviewQueue.length > 0 && (
                <Badge variant="secondary" className="ml-1 bg-amber-100 text-amber-800 border-amber-300 px-1.5 py-0 text-xs">{reviewQueue.length}</Badge>
              )}
            </TabsTrigger>
          </TabsList>

          {/* ---- DASHBOARD TAB ---- */}
          <TabsContent value="dashboard" className="space-y-6">
            {/* Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard icon={<HiClipboardDocumentList className="w-6 h-6" />} label="Total Claims" value={totalClaims} />
              <StatCard icon={<HiCheckCircle className="w-6 h-6" />} label="Auto-Approved" value={autoApproved} accent="text-emerald-700" />
              <StatCard icon={<HiExclamationTriangle className="w-6 h-6" />} label="Flagged for Review" value={flaggedForReview} accent="text-amber-700" />
              <StatCard icon={<HiXCircle className="w-6 h-6" />} label="Rejected" value={rejected} accent="text-red-700" />
            </div>

            {/* Claims Activity Table */}
            <Card className="shadow-md border border-border/50">
              <CardHeader className="pb-3">
                <CardTitle className="font-serif text-lg flex items-center gap-2">
                  <HiClipboardDocumentList className="w-5 h-5 text-primary" />
                  Claims Activity
                </CardTitle>
                <CardDescription>All processed claims and their current status</CardDescription>
              </CardHeader>
              <CardContent>
                {displayClaims.length === 0 ? (
                  <div className="text-center py-12">
                    <HiDocumentText className="w-12 h-12 text-muted-foreground/40 mx-auto mb-3" />
                    <p className="text-muted-foreground font-medium">No claims processed yet</p>
                    <p className="text-sm text-muted-foreground mt-1">Submit a new claim to see it appear here, or enable Sample Data.</p>
                    <Button variant="outline" className="mt-4 gap-2" onClick={() => setActiveTab('new-claim')}>
                      <HiPlus className="w-4 h-4" /> Submit New Claim
                    </Button>
                  </div>
                ) : (
                  <ScrollArea className="w-full">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="font-semibold">Claim ID</TableHead>
                          <TableHead className="font-semibold">Claimant</TableHead>
                          <TableHead className="font-semibold">Type</TableHead>
                          <TableHead className="font-semibold text-right">Amount</TableHead>
                          <TableHead className="font-semibold text-center">Fraud Score</TableHead>
                          <TableHead className="font-semibold">Status</TableHead>
                          <TableHead className="font-semibold">Date</TableHead>
                          <TableHead className="font-semibold text-right">Action</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {displayClaims.map((claim, idx) => (
                          <TableRow key={claim?.claim_id ?? idx} className="cursor-pointer hover:bg-muted/30 transition-colors">
                            <TableCell className="font-medium font-serif">{claim?.claim_id ?? 'N/A'}</TableCell>
                            <TableCell>{claim?.claimant_name ?? 'Unknown'}</TableCell>
                            <TableCell>
                              <Badge variant="outline" className="bg-secondary/50 font-normal">
                                {claim?.incident_type ?? 'N/A'}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right font-medium">{formatCurrency(claim?.claimed_amount)}</TableCell>
                            <TableCell className="text-center">
                              <span className={`font-bold ${getFraudScoreColor(claim?.fraud_score ?? 0)}`}>
                                {claim?.fraud_score ?? 0}
                              </span>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className={`gap-1 ${getStatusColor(claim?.status ?? '')}`}>
                                {getStatusIcon(claim?.status ?? '')}
                                {claim?.status ?? 'Unknown'}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-muted-foreground text-sm">{formatDate(claim?.processed_at)}</TableCell>
                            <TableCell className="text-right">
                              <Button variant="ghost" size="sm" className="gap-1 text-primary" onClick={() => handleViewAssessment(claim)}>
                                <HiMagnifyingGlass className="w-4 h-4" /> View
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ---- NEW CLAIM TAB ---- */}
          <TabsContent value="new-claim" className="space-y-6">
            <Card className="shadow-md border border-border/50 max-w-3xl mx-auto">
              <CardHeader>
                <CardTitle className="font-serif text-lg flex items-center gap-2">
                  <HiPlus className="w-5 h-5 text-primary" />
                  Submit New Insurance Claim
                </CardTitle>
                <CardDescription>Fill in the claim details below. The AI pipeline will parse, validate, and assess the claim automatically.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                {error && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2">
                    <HiExclamationTriangle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-red-800">{error}</p>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="claimant_name" className="flex items-center gap-1.5">
                      <HiUser className="w-4 h-4 text-primary" /> Claimant Name <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="claimant_name"
                      placeholder="e.g. John Smith"
                      value={formData.claimant_name}
                      onChange={(e) => setFormData(prev => ({ ...prev, claimant_name: e.target.value }))}
                      disabled={isProcessing}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="policy_number" className="flex items-center gap-1.5">
                      <HiDocumentText className="w-4 h-4 text-primary" /> Policy Number <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="policy_number"
                      placeholder="POL-XXXX-XXXXXX"
                      value={formData.policy_number}
                      onChange={(e) => setFormData(prev => ({ ...prev, policy_number: e.target.value }))}
                      disabled={isProcessing}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="incident_type" className="flex items-center gap-1.5">
                      <HiFlag className="w-4 h-4 text-primary" /> Incident Type <span className="text-red-500">*</span>
                    </Label>
                    <Select
                      value={formData.incident_type}
                      onValueChange={(val) => setFormData(prev => ({ ...prev, incident_type: val }))}
                      disabled={isProcessing}
                    >
                      <SelectTrigger id="incident_type">
                        <SelectValue placeholder="Select type..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Health">Health</SelectItem>
                        <SelectItem value="Auto">Auto</SelectItem>
                        <SelectItem value="Property">Property</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="incident_date" className="flex items-center gap-1.5">
                      <HiCalendarDays className="w-4 h-4 text-primary" /> Incident Date
                    </Label>
                    <Input
                      id="incident_date"
                      type="date"
                      value={formData.incident_date}
                      onChange={(e) => setFormData(prev => ({ ...prev, incident_date: e.target.value }))}
                      disabled={isProcessing}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="location" className="flex items-center gap-1.5">
                      <HiMapPin className="w-4 h-4 text-primary" /> Location
                    </Label>
                    <Input
                      id="location"
                      placeholder="e.g. Springfield, IL"
                      value={formData.location}
                      onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                      disabled={isProcessing}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="claimed_amount" className="flex items-center gap-1.5">
                      <HiCurrencyDollar className="w-4 h-4 text-primary" /> Claimed Amount
                    </Label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-medium">$</span>
                      <Input
                        id="claimed_amount"
                        type="number"
                        placeholder="0.00"
                        className="pl-7"
                        value={formData.claimed_amount}
                        onChange={(e) => setFormData(prev => ({ ...prev, claimed_amount: e.target.value }))}
                        disabled={isProcessing}
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="incident_description" className="flex items-center gap-1.5">
                    <HiDocumentText className="w-4 h-4 text-primary" /> Incident Description <span className="text-red-500">*</span>
                  </Label>
                  <Textarea
                    id="incident_description"
                    placeholder="Describe the incident in detail..."
                    rows={4}
                    value={formData.incident_description}
                    onChange={(e) => setFormData(prev => ({ ...prev, incident_description: e.target.value }))}
                    disabled={isProcessing}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="supporting_documents" className="flex items-center gap-1.5">
                    <HiClipboardDocumentList className="w-4 h-4 text-primary" /> Supporting Documents Description
                  </Label>
                  <Textarea
                    id="supporting_documents"
                    placeholder="List any supporting documents (e.g., police reports, photos, medical records)..."
                    rows={3}
                    value={formData.supporting_documents}
                    onChange={(e) => setFormData(prev => ({ ...prev, supporting_documents: e.target.value }))}
                    disabled={isProcessing}
                  />
                </div>

                <Separator />

                <Button
                  onClick={handleSubmitClaim}
                  disabled={isProcessing}
                  className="w-full h-12 text-base font-semibold gap-2"
                >
                  {isProcessing ? (
                    <>
                      <HiArrowPath className="w-5 h-5 animate-spin" />
                      Processing claim through AI pipeline...
                    </>
                  ) : (
                    <>
                      <HiShieldCheck className="w-5 h-5" />
                      Submit Claim
                    </>
                  )}
                </Button>

                {isProcessing && (
                  <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 space-y-3">
                    <div className="flex items-center gap-2 text-sm text-primary font-medium">
                      <HiArrowPath className="w-4 h-4 animate-spin" />
                      AI Pipeline Active
                    </div>
                    <div className="space-y-2 text-xs text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                        Intake Parser: Extracting claim data...
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-primary/50 animate-pulse" />
                        Validation Agent: Checking policy & completeness...
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-primary/30 animate-pulse" />
                        Fraud Detection: Analyzing risk indicators...
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ---- ASSESSMENT TAB ---- */}
          <TabsContent value="assessment" className="space-y-6">
            {selectedClaim ? (
              <>
                {/* Status Banner */}
                {(selectedClaim?.status ?? '').toLowerCase().includes('approved') && !(selectedClaim?.status ?? '').toLowerCase().includes('flagged') && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 flex items-center gap-3">
                    <HiCheckCircle className="w-6 h-6 text-emerald-600 flex-shrink-0" />
                    <div>
                      <p className="font-semibold text-emerald-800">Claim Auto-Approved</p>
                      <p className="text-sm text-emerald-700">This claim has passed all validation and fraud checks and has been automatically approved for processing.</p>
                    </div>
                  </div>
                )}
                {((selectedClaim?.status ?? '').toLowerCase().includes('flagged') || (selectedClaim?.status ?? '').toLowerCase().includes('review')) && (
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <HiExclamationTriangle className="w-6 h-6 text-amber-600 flex-shrink-0" />
                      <div>
                        <p className="font-semibold text-amber-800">Claim Flagged for Review</p>
                        <p className="text-sm text-amber-700">This claim requires human review before a final decision can be made.</p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      className="border-amber-400 text-amber-800 hover:bg-amber-100 gap-2"
                      onClick={() => setActiveTab('review')}
                    >
                      <HiScale className="w-4 h-4" /> Go to Review Queue
                    </Button>
                  </div>
                )}
                {(selectedClaim?.status ?? '').toLowerCase().includes('rejected') && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
                    <HiXCircle className="w-6 h-6 text-red-600 flex-shrink-0" />
                    <div>
                      <p className="font-semibold text-red-800">Claim Rejected</p>
                      <p className="text-sm text-red-700">This claim has been rejected based on validation failures or high fraud risk.</p>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Left Column - Claim Summary + Validation */}
                  <div className="lg:col-span-2 space-y-6">
                    {/* Claim Summary */}
                    <Card className="shadow-md border border-border/50">
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <CardTitle className="font-serif text-lg flex items-center gap-2">
                            <HiDocumentText className="w-5 h-5 text-primary" />
                            Claim Summary
                          </CardTitle>
                          <Badge variant="outline" className={`text-sm px-3 py-1 gap-1.5 ${getStatusColor(selectedClaim?.status ?? '')}`}>
                            {getStatusIcon(selectedClaim?.status ?? '')}
                            {selectedClaim?.status ?? 'Unknown'}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <span className="text-xs text-muted-foreground uppercase tracking-wider">Claim ID</span>
                            <p className="font-serif font-bold text-lg">{selectedClaim?.claim_id ?? 'N/A'}</p>
                          </div>
                          <div className="space-y-1">
                            <span className="text-xs text-muted-foreground uppercase tracking-wider">Claimant</span>
                            <p className="font-medium flex items-center gap-1.5"><HiUser className="w-4 h-4 text-primary" />{selectedClaim?.claimant_name ?? 'Unknown'}</p>
                          </div>
                          <div className="space-y-1">
                            <span className="text-xs text-muted-foreground uppercase tracking-wider">Policy Number</span>
                            <p className="font-medium">{selectedClaim?.policy_number ?? 'N/A'}</p>
                          </div>
                          <div className="space-y-1">
                            <span className="text-xs text-muted-foreground uppercase tracking-wider">Incident Type</span>
                            <Badge variant="outline" className="bg-secondary/50">{selectedClaim?.incident_type ?? 'N/A'}</Badge>
                          </div>
                          <div className="space-y-1">
                            <span className="text-xs text-muted-foreground uppercase tracking-wider">Incident Date</span>
                            <p className="font-medium flex items-center gap-1.5"><HiCalendarDays className="w-4 h-4 text-primary" />{formatDate(selectedClaim?.incident_date)}</p>
                          </div>
                          <div className="space-y-1">
                            <span className="text-xs text-muted-foreground uppercase tracking-wider">Claimed Amount</span>
                            <p className="font-serif font-bold text-lg text-foreground">{formatCurrency(selectedClaim?.claimed_amount)}</p>
                          </div>
                          <div className="space-y-1 sm:col-span-2">
                            <span className="text-xs text-muted-foreground uppercase tracking-wider">Location</span>
                            <p className="font-medium flex items-center gap-1.5"><HiMapPin className="w-4 h-4 text-primary" />{selectedClaim?.location ?? 'N/A'}</p>
                          </div>
                          <div className="space-y-1 sm:col-span-2">
                            <span className="text-xs text-muted-foreground uppercase tracking-wider">Incident Description</span>
                            <p className="text-sm text-muted-foreground leading-relaxed">{selectedClaim?.incident_description ?? 'No description provided.'}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Validation Results */}
                    <Card className="shadow-md border border-border/50">
                      <CardHeader className="pb-3">
                        <CardTitle className="font-serif text-lg flex items-center gap-2">
                          <HiClipboardDocumentList className="w-5 h-5 text-primary" />
                          Validation Results
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium">Completeness Score</span>
                            <span className="text-sm font-bold">{selectedClaim?.completeness_score ?? 0}%</span>
                          </div>
                          <Progress value={selectedClaim?.completeness_score ?? 0} className="h-3" />
                        </div>

                        <div className="space-y-1">
                          <ValidationCheck label="Claim Valid" value={selectedClaim?.is_valid} />
                          <ValidationCheck label="Policy Eligible" value={selectedClaim?.policy_eligible} />
                          <ValidationCheck label="Coverage Confirmed" value={selectedClaim?.coverage_confirmed} />
                          <ValidationCheck label="Amount Within Limits" value={selectedClaim?.amount_within_limits} />
                        </div>

                        {selectedClaim?.missing_fields && selectedClaim.missing_fields.toLowerCase() !== 'none' && (
                          <div className="bg-amber-50 border border-amber-200 rounded-md p-3">
                            <span className="text-xs text-amber-700 uppercase tracking-wider font-semibold">Missing Fields</span>
                            <p className="text-sm text-amber-800 mt-1">{selectedClaim.missing_fields}</p>
                          </div>
                        )}

                        {selectedClaim?.validation_notes && (
                          <div className="bg-background/60 rounded-md p-3">
                            <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Validation Notes</span>
                            <div className="mt-1">{renderMarkdown(selectedClaim.validation_notes)}</div>
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    {/* Overall Assessment */}
                    <Card className="shadow-md border border-border/50">
                      <CardHeader className="pb-3">
                        <CardTitle className="font-serif text-lg flex items-center gap-2">
                          <HiScale className="w-5 h-5 text-primary" />
                          Overall Assessment
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-medium text-muted-foreground">Final Status:</span>
                          <Badge className={`text-sm px-3 py-1.5 gap-1.5 ${getStatusColor(selectedClaim?.status ?? '')}`}>
                            {getStatusIcon(selectedClaim?.status ?? '')}
                            {selectedClaim?.status ?? 'Unknown'}
                          </Badge>
                        </div>
                        {selectedClaim?.assessment_summary && (
                          <div className="bg-background/60 rounded-md p-4">
                            {renderMarkdown(selectedClaim.assessment_summary)}
                          </div>
                        )}
                        {selectedClaim?.recommendation && (
                          <div className="bg-primary/5 border border-primary/20 rounded-md p-4">
                            <span className="text-xs text-primary uppercase tracking-wider font-semibold">Recommendation</span>
                            <div className="mt-1">{renderMarkdown(selectedClaim.recommendation)}</div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>

                  {/* Right Column - Fraud Analysis */}
                  <div className="space-y-6">
                    <Card className="shadow-md border border-border/50">
                      <CardHeader className="pb-3">
                        <CardTitle className="font-serif text-lg flex items-center gap-2">
                          <HiShieldCheck className="w-5 h-5 text-primary" />
                          Fraud Analysis
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-5">
                        <div className="flex justify-center">
                          <FraudGauge score={selectedClaim?.fraud_score ?? 0} />
                        </div>

                        <div className="flex justify-center">
                          <Badge variant="outline" className={`text-sm px-4 py-1.5 ${getRiskBadge(selectedClaim?.risk_level ?? '')}`}>
                            {(selectedClaim?.risk_level ?? 'unknown').toUpperCase()} RISK
                          </Badge>
                        </div>

                        <Separator />

                        {selectedClaim?.fraud_indicators && (
                          <div className="space-y-1">
                            <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Indicators</span>
                            <p className="text-sm">{selectedClaim.fraud_indicators}</p>
                          </div>
                        )}

                        {selectedClaim?.fraud_reasoning && (
                          <div className="space-y-1">
                            <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Reasoning</span>
                            <div className="text-sm">{renderMarkdown(selectedClaim.fraud_reasoning)}</div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </>
            ) : (
              <Card className="shadow-md border border-border/50 max-w-xl mx-auto">
                <CardContent className="text-center py-16">
                  <HiDocumentText className="w-14 h-14 text-muted-foreground/40 mx-auto mb-4" />
                  <p className="text-lg font-serif font-bold text-foreground mb-2">No Assessment Selected</p>
                  <p className="text-sm text-muted-foreground mb-4">Submit a new claim or select a claim from the Dashboard to view its assessment.</p>
                  <div className="flex gap-3 justify-center">
                    <Button variant="outline" className="gap-2" onClick={() => setActiveTab('new-claim')}>
                      <HiPlus className="w-4 h-4" /> New Claim
                    </Button>
                    <Button variant="outline" className="gap-2" onClick={() => setActiveTab('dashboard')}>
                      <HiChartBar className="w-4 h-4" /> Dashboard
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* ---- REVIEW QUEUE TAB ---- */}
          <TabsContent value="review" className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-serif font-bold text-foreground flex items-center gap-2">
                  <HiScale className="w-6 h-6 text-primary" />
                  Review Queue
                </h2>
                <p className="text-sm text-muted-foreground mt-1">Claims flagged for human review. Approve or reject each claim after evaluation.</p>
              </div>
              {reviewQueue.length > 0 && (
                <Badge variant="outline" className="bg-amber-100 text-amber-800 border-amber-300 text-sm px-3 py-1">
                  {reviewQueue.length} pending
                </Badge>
              )}
            </div>

            {reviewQueue.length === 0 ? (
              <Card className="shadow-md border border-border/50">
                <CardContent className="text-center py-16">
                  <HiCheckCircle className="w-14 h-14 text-emerald-300 mx-auto mb-4" />
                  <p className="text-lg font-serif font-bold text-foreground mb-2">Review Queue Clear</p>
                  <p className="text-sm text-muted-foreground">No claims are currently awaiting review. All flagged claims have been processed.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {reviewQueue.map((claim, idx) => (
                  <ReviewClaimCard
                    key={claim?.claim_id ?? idx}
                    claim={claim}
                    onApprove={(c) => handleReviewAction(c, 'approve')}
                    onReject={(c) => handleReviewAction(c, 'reject')}
                    isProcessing={reviewProcessingId === claim?.claim_id}
                    activeAction={reviewProcessingId === claim?.claim_id ? reviewAction : null}
                  />
                ))}
              </div>
            )}

            {/* Resolved claims */}
            {(() => {
              const resolvedFromReview = displayClaims.filter(c => c?.approval_decision)
              if (resolvedFromReview.length === 0) return null
              return (
                <div className="space-y-4 mt-8">
                  <h3 className="text-lg font-serif font-bold text-foreground flex items-center gap-2">
                    <HiClipboardDocumentList className="w-5 h-5 text-primary" />
                    Resolved Claims
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {resolvedFromReview.map((claim, idx) => (
                      <ReviewClaimCard
                        key={claim?.claim_id ?? `resolved-${idx}`}
                        claim={claim}
                        onApprove={() => {}}
                        onReject={() => {}}
                        isProcessing={false}
                        activeAction={null}
                      />
                    ))}
                  </div>
                </div>
              )
            })()}
          </TabsContent>
        </Tabs>

        {/* Agent Info Section */}
        <Card className="shadow-sm border border-border/50 mt-8">
          <CardContent className="py-4 px-5">
            <div className="flex items-center gap-2 mb-3">
              <HiBuildingOffice2 className="w-4 h-4 text-primary" />
              <span className="text-sm font-semibold text-foreground">AI Agents Powering This Application</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
              {AGENTS_INFO.map((agent) => (
                <div
                  key={agent.id}
                  className={`flex items-start gap-2 p-2 rounded-md text-xs transition-colors ${activeAgentId === agent.id ? 'bg-primary/10 border border-primary/30' : 'bg-background/50'}`}
                >
                  <div className={`w-2 h-2 rounded-full mt-1 flex-shrink-0 ${activeAgentId === agent.id ? 'bg-primary animate-pulse' : 'bg-muted-foreground/30'}`} />
                  <div>
                    <p className="font-medium text-foreground leading-tight">{agent.name}</p>
                    <p className="text-muted-foreground leading-tight mt-0.5">{agent.role}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
