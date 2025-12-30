import { createBrowserClient } from '@supabase/ssr'

// Types pour les tables Supabase
export type UserRole = 'super_admin' | 'admin' | 'actionnaire' | 'trader'
export type UserStatus = 'active' | 'inactive' | 'pending' | 'suspended' | 'archived'
export type CandidatureStatus = 'pending' | 'under_review' | 'interview_scheduled' | 'accepted' | 'rejected'
export type BotStatus = 'running' | 'stopped' | 'paused' | 'error'
export type PayoutStatus = 'pending' | 'approved' | 'paid' | 'cancelled'
export type PayoutType = 'dividend' | 'withdrawal' | 'bonus'

export interface Profile {
  id: string
  email: string
  full_name: string | null
  role: UserRole
  phone: string | null
  investment_amount: number
  investment_date: string | null
  shares_percentage: number
  status: UserStatus
  notes: string | null
  created_at: string
  updated_at: string
  kyc_status: KycStatus | null
  kyc_completed_at: string | null
  kyc_approved_by: string | null
}

export interface ConfigSystem {
  id: string
  config_key: string
  config_value: string | null
  config_type: 'string' | 'number' | 'boolean' | 'json' | 'secret'
  description: string | null
  updated_by: string | null
  created_at: string
  updated_at: string
}

export interface Bot {
  id: string
  name: string
  code: string
  description: string | null
  status: BotStatus
  strategy_type: string | null
  config: Record<string, unknown>
  last_started_at: string | null
  last_stopped_at: string | null
  total_trades: number
  total_pnl: number
  visible_to_actionnaires: boolean
  created_at: string
  updated_at: string
}

export interface BotTrade {
  id: string
  bot_id: string
  trade_id: string | null
  symbol: string
  side: 'BUY' | 'SELL'
  quantity: number
  entry_price: number
  exit_price: number | null
  pnl: number | null
  fees: number
  entry_time: string
  exit_time: string | null
  status: 'open' | 'closed' | 'cancelled'
  notes: string | null
  raw_data: Record<string, unknown> | null
  created_at: string
}

export interface MonthlyPerformance {
  id: string
  year: number
  month: number
  starting_balance: number
  ending_balance: number
  total_pnl: number
  total_trades: number
  winning_trades: number
  losing_trades: number
  return_percentage: number
  max_drawdown: number
  notes: string | null
  created_at: string
  updated_at: string
}

export interface Payout {
  id: string
  actionnaire_id: string
  amount: number
  payout_type: PayoutType
  period_start: string | null
  period_end: string | null
  status: PayoutStatus
  payment_method: string | null
  payment_reference: string | null
  notes: string | null
  approved_by: string | null
  approved_at: string | null
  paid_at: string | null
  created_at: string
}

export interface Notification {
  id: string
  user_id: string
  title: string
  message: string | null
  type: 'info' | 'success' | 'warning' | 'error'
  is_read: boolean
  link: string | null
  created_at: string
}

// Types KYC
export type KycStatus = 'pending' | 'documents_uploaded' | 'under_review' | 'approved' | 'rejected'
export type KycDocumentType = 'identity_card' | 'proof_of_address' | 'rib' | 'other'
export type KycDocumentStatus = 'pending' | 'approved' | 'rejected' | 'expired'

export interface KycSignature {
  id: string
  user_id: string
  full_name: string
  signature_date: string
  signature_location: string
  ip_address: string | null
  user_agent: string | null
  signed_at: string
  document_version: string
}

export interface KycDocument {
  id: string
  user_id: string
  document_type: KycDocumentType
  file_name: string
  file_path: string
  file_size: number | null
  mime_type: string | null
  status: KycDocumentStatus
  uploaded_by: string | null
  reviewed_by: string | null
  reviewed_at: string | null
  rejection_reason: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

// Types Workflow Onboarding
export type WorkflowStepStatus = 'pending' | 'completed' | 'rejected' | 'eliminated'
export type WorkflowKycStatus = 'pending' | 'uploaded' | 'validated' | 'rejected'
export type WorkflowFinalStatus = 'pending' | 'approved' | 'rejected'

export interface OnboardingWorkflow {
  id: string
  user_id: string
  step_questionnaire: WorkflowStepStatus
  step_pacte: 'pending' | 'completed'
  step_kyc: WorkflowKycStatus
  step_final: WorkflowFinalStatus
  questionnaire_completed_at: string | null
  pacte_signed_at: string | null
  kyc_completed_at: string | null
  final_approved_at: string | null
  rejection_reason: string | null
  rejection_step: string | null
  created_at: string
  updated_at: string
}

export interface QuestionnaireResponse {
  id: string
  user_id: string
  workflow_id: string
  questionnaire_version: string
  identity_confirmed: boolean
  annual_income: string
  financial_patrimony: string
  patrimony_share: string
  funds_not_essential: boolean
  investment_experience: string[]
  investment_seniority: string
  experienced_30_loss: boolean | null
  understands_leverage: boolean
  understands_scalping_losses: boolean
  understands_drawdowns: boolean
  understands_rapid_loss: boolean
  understands_past_performance: boolean
  futures_risk_answer: string
  accepts_algo_trading: boolean
  accepts_spread_strategies: boolean
  understands_technical_risks: boolean
  accepts_no_capital_guarantee: boolean
  accepts_no_performance_promise: boolean
  accepts_potential_total_loss: boolean
  accepts_obligation_moyens: boolean
  accepts_no_financial_advice: boolean
  accepts_irrevocably: boolean
  understands_shareholder_status: boolean
  understands_prop_trading: boolean
  funds_lawful_origin: boolean
  signature_name: string
  signature_date: string
  signature_confirmed: boolean
  ip_address: string | null
  user_agent: string | null
  submitted_at: string
  is_eligible: boolean
  elimination_reasons: string[]
  has_warning: boolean
  created_at: string
}

export interface WorkflowAuditLog {
  id: string
  workflow_id: string
  user_id: string
  action: string
  step: string | null
  details: Record<string, unknown>
  performed_by: string | null
  ip_address: string | null
  created_at: string
}

export interface PacteSignature {
  id: string
  user_id: string
  workflow_id: string
  pacte_version: string
  signatory_name: string
  signature_location: string
  signature_date: string
  confirms_article_2: boolean
  confirms_article_3: boolean
  confirms_article_5: boolean
  confirms_article_6: boolean
  confirms_article_7: boolean
  confirms_article_8: boolean
  confirms_article_9: boolean
  accepts_full_agreement: boolean
  questionnaire_id: string | null
  ip_address: string | null
  user_agent: string | null
  yousign_signature_id: string | null
  signed_at: string
  created_at: string
}

// Yousign Signatures
export type YousignStatus = 'pending' | 'in_progress' | 'completed' | 'expired' | 'declined' | 'cancelled'

export interface YousignSignature {
  id: string
  user_id: string
  signature_request_id: string
  document_id: string | null
  document_type: string
  status: YousignStatus
  signer_url: string | null
  signed_document_url: string | null
  decline_reason: string | null
  completed_at: string | null
  created_at: string
  updated_at: string
}

// Candidatures Traders
export interface TraderCandidature {
  id: string
  full_name: string
  email: string
  phone: string | null
  city: string | null
  country: string
  trading_experience_years: number
  markets_traded: string[]
  strategies_used: string[]
  average_monthly_return: string | null
  max_drawdown_experienced: string | null
  capital_available: string
  available_hours_per_day: number
  has_own_setup: boolean
  motivation: string
  linkedin_url: string | null
  cv_file_path: string | null
  status: CandidatureStatus
  admin_notes: string | null
  interview_date: string | null
  reviewed_by: string | null
  reviewed_at: string | null
  ip_address: string | null
  created_at: string
  updated_at: string
}

// Trader Performance & Dashboard
export interface TraderProfile {
  id: string
  user_id: string
  trader_code: string
  trading_capital: number
  max_daily_loss: number
  max_total_drawdown: number
  profit_share_percentage: number
  is_active: boolean
  started_at: string
  created_at: string
  updated_at: string
}

export interface TraderTrade {
  id: string
  trader_id: string
  trade_date: string
  symbol: string
  side: 'LONG' | 'SHORT'
  entry_price: number
  exit_price: number | null
  quantity: number
  pnl: number | null
  pnl_percentage: number | null
  fees: number
  entry_time: string
  exit_time: string | null
  status: 'open' | 'closed' | 'cancelled'
  strategy: string | null
  notes: string | null
  created_at: string
}

export interface TraderDailyPerformance {
  id: string
  trader_id: string
  date: string
  starting_balance: number
  ending_balance: number
  daily_pnl: number
  daily_return_percentage: number
  total_trades: number
  winning_trades: number
  losing_trades: number
  max_drawdown: number
  created_at: string
}

export interface TraderMonthlyPerformance {
  id: string
  trader_id: string
  year: number
  month: number
  starting_balance: number
  ending_balance: number
  monthly_pnl: number
  monthly_return_percentage: number
  total_trades: number
  winning_trades: number
  losing_trades: number
  win_rate: number
  profit_factor: number | null
  max_drawdown: number
  sharpe_ratio: number | null
  created_at: string
}

// Client Supabase côté navigateur
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

// Helpers pour les requêtes communes
export async function getCurrentUser() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

export async function getCurrentProfile(): Promise<Profile | null> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return null
  
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()
  
  if (error) {
    console.error('Error fetching profile:', error)
    return null
  }
  
  return data as Profile
}

export async function isUserAdmin(): Promise<boolean> {
  const profile = await getCurrentProfile()
  return profile?.role === 'super_admin' || profile?.role === 'admin'
}

export async function isUserSuperAdmin(): Promise<boolean> {
  const profile = await getCurrentProfile()
  return profile?.role === 'super_admin'
}

