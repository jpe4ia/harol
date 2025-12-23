'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { 
  LogOut, 
  Settings, 
  Users, 
  Bot, 
  LayoutDashboard,
  Key,
  TrendingUp,
  Activity,
  AlertCircle,
  CheckCircle,
  XCircle,
  Play,
  Square,
  Pause,
  RefreshCw,
  Save,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  Edit,
  ChevronDown,
  Wallet,
  FileText,
  Download,
  Clock,
  ShieldCheck,
  ShieldX,
  FileCheck,
  Upload,
  X,
  User,
  Home,
  CreditCard,
  Archive,
  Ban,
  RotateCcw,
  ExternalLink,
  Menu,
  ChevronLeft,
  Briefcase,
  UserPlus,
  Target,
  Calendar,
  Mail,
  Phone,
  MapPin,
  Linkedin,
  BarChart3,
  DollarSign,
  Percent,
  Award,
  ThumbsUp,
  ThumbsDown,
  MessageSquare,
  ChevronRight
} from 'lucide-react'
import { createClient, Profile, ConfigSystem, Bot as BotType, KycDocument, KycSignature, KycDocumentType, OnboardingWorkflow, QuestionnaireResponse, PacteSignature, TraderCandidature, TraderProfile, TraderDailyPerformance, TraderMonthlyPerformance } from '@/lib/supabase'
import { useAutoLogout } from '@/hooks/useAutoLogout'
import SecuritySettings from '@/components/SecuritySettings'
import TradingDashboardPro from '@/components/TradingDashboardPro'

type TabType = 'dashboard' | 'api' | 'bots' | 'users' | 'actionnaires' | 'candidatures' | 'traders' | 'archives' | 'security'

interface NewUserForm {
  email: string
  password: string
  full_name: string
  role: Profile['role']
  investment_amount: string
  shares_percentage: string
}

export default function AdminPanel() {
  const router = useRouter()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [activeTab, setActiveTab] = useState<TabType>('dashboard')
  const [loading, setLoading] = useState(true)
  
  // State pour les différentes sections
  const [configs, setConfigs] = useState<ConfigSystem[]>([])
  const [bots, setBots] = useState<BotType[]>([])
  const [users, setUsers] = useState<Profile[]>([])
  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({})
  const [saving, setSaving] = useState(false)
  const [editingConfig, setEditingConfig] = useState<Record<string, string>>({})
  
  // State pour les bots VPS en temps réel
  interface VpsBotStatus {
    code: string
    name: string
    connected: boolean
    status: string
    running?: boolean
    inSpread?: boolean
    legSide?: string
    spread?: number
    zScore?: number
    mnqPrice?: number
    mesPrice?: number
    paperStats?: {
      totalTrades: number
      winRate: number
      totalPnL: number
    }
    lastUpdate?: string
    error?: string
  }
  const [vpsBots, setVpsBots] = useState<VpsBotStatus[]>([])
  const [loadingVpsBots, setLoadingVpsBots] = useState(false)
  
  // State pour le modal de création d'utilisateur
  const [showNewUserModal, setShowNewUserModal] = useState(false)
  const [newUserForm, setNewUserForm] = useState<NewUserForm>({
    email: '',
    password: '',
    full_name: '',
    role: 'actionnaire',
    investment_amount: '',
    shares_percentage: ''
  })
  const [creatingUser, setCreatingUser] = useState(false)
  const [userError, setUserError] = useState<string | null>(null)
  
  // State pour le modal d'édition d'utilisateur
  const [editingUser, setEditingUser] = useState<Profile | null>(null)
  const [editUserForm, setEditUserForm] = useState<{
    full_name: string
    investment_amount: string
    shares_percentage: string
    phone: string
    notes: string
  }>({
    full_name: '',
    investment_amount: '',
    shares_percentage: '',
    phone: '',
    notes: ''
  })
  const [savingUser, setSavingUser] = useState(false)
  
  // State pour l'onglet Actionnaires (KYC + Workflow)
  const [selectedActionnaire, setSelectedActionnaire] = useState<Profile | null>(null)
  const [actionnaireDocuments, setActionnaireDocuments] = useState<KycDocument[]>([])
  const [actionnaireSignature, setActionnaireSignature] = useState<KycSignature | null>(null)
  const [actionnaireWorkflow, setActionnaireWorkflow] = useState<OnboardingWorkflow | null>(null)
  const [actionnaireQuestionnaire, setActionnaireQuestionnaire] = useState<QuestionnaireResponse | null>(null)
  const [actionnairePacte, setActionnairePacte] = useState<PacteSignature | null>(null)
  const [loadingDocs, setLoadingDocs] = useState(false)
  
  // State pour le menu mobile
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  
  // State pour les candidatures traders
  const [candidatures, setCandidatures] = useState<TraderCandidature[]>([])
  const [selectedCandidature, setSelectedCandidature] = useState<TraderCandidature | null>(null)
  const [candidatureNotes, setCandidatureNotes] = useState('')
  const [loadingCandidatures, setLoadingCandidatures] = useState(false)
  
  // State pour les traders en attente de validation KYC
  const [tradersKycPending, setTradersKycPending] = useState<Profile[]>([])
  const [selectedTraderKyc, setSelectedTraderKyc] = useState<Profile | null>(null)
  const [traderKycWorkflow, setTraderKycWorkflow] = useState<OnboardingWorkflow | null>(null)
  const [traderKycDocs, setTraderKycDocs] = useState<KycDocument[]>([])
  
  // State pour les traders actifs
  const [traderProfiles, setTraderProfiles] = useState<(TraderProfile & { profile?: Profile })[]>([])
  const [selectedTrader, setSelectedTrader] = useState<TraderProfile | null>(null)
  const [traderDailyPerf, setTraderDailyPerf] = useState<TraderDailyPerformance[]>([])
  const [traderMonthlyPerf, setTraderMonthlyPerf] = useState<TraderMonthlyPerformance[]>([])
  const [loadingTraders, setLoadingTraders] = useState(false)

  // Déconnexion automatique après 5 minutes d'inactivité
  useAutoLogout()

  useEffect(() => {
    loadData()
  }, [])

  // Charger les données de l'onglet candidatures quand il est actif
  useEffect(() => {
    if (activeTab === 'candidatures') {
      loadCandidatures()
      loadTradersKycPending()
    }
    // Charger les bots VPS quand l'onglet bots est actif
    if (activeTab === 'bots') {
      loadVpsBots()
      // Rafraîchir toutes les 5 secondes
      const interval = setInterval(loadVpsBots, 5000)
      return () => clearInterval(interval)
    }
  }, [activeTab])

  const loadData = async () => {
    const supabase = createClient()
    
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      router.push('/client')
      return
    }

    const { data: profileData } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()

    if (!profileData || !['super_admin', 'admin'].includes(profileData.role)) {
      router.push('/portail')
      return
    }

    setProfile(profileData)

    // Charger les configs (super_admin only)
    if (profileData.role === 'super_admin') {
      const { data: configData } = await supabase
        .from('config_system')
        .select('*')
        .order('config_key')

      if (configData) {
        setConfigs(configData)
        const initialEdits: Record<string, string> = {}
        configData.forEach(c => {
          initialEdits[c.config_key] = c.config_value || ''
        })
        setEditingConfig(initialEdits)
      }
    }

    // Charger les bots
    const { data: botsData } = await supabase
      .from('bots')
      .select('*')
      .order('name')

    if (botsData) setBots(botsData)

    // Charger les utilisateurs
    const { data: usersData } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false })

    if (usersData) setUsers(usersData)

    setLoading(false)
  }

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
  }

  const saveConfig = async (key: string) => {
    setSaving(true)
    const supabase = createClient()
    
    const { error } = await supabase
      .from('config_system')
      .update({ 
        config_value: editingConfig[key],
        updated_by: profile?.id 
      })
      .eq('config_key', key)

    if (error) {
      alert('Erreur lors de la sauvegarde: ' + error.message)
    }
    
    setSaving(false)
  }

  // Charger l'état des bots VPS
  const loadVpsBots = async () => {
    setLoadingVpsBots(true)
    try {
      const response = await fetch('/api/bots')
      if (response.ok) {
        const data = await response.json()
        if (data.success && data.bots) {
          setVpsBots(data.bots)
        }
      }
    } catch (error) {
      console.error('Erreur chargement bots VPS:', error)
    } finally {
      setLoadingVpsBots(false)
    }
  }

  // Contrôler un bot VPS
  const controlVpsBot = async (botCode: string, action: 'start' | 'stop' | 'emergency-stop') => {
    try {
      const response = await fetch('/api/bots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ botCode, action }),
      })
      
      if (response.ok) {
        // Recharger l'état des bots
        await loadVpsBots()
      } else {
        const data = await response.json()
        alert('Erreur: ' + (data.error || 'Action échouée'))
      }
    } catch (error) {
      console.error('Erreur contrôle bot:', error)
      alert('Erreur de connexion au bot')
    }
  }

  const updateBotStatus = async (botId: string, newStatus: BotType['status']) => {
    const supabase = createClient()
    
    // Trouver le bot pour obtenir son code
    const bot = bots.find(b => b.id === botId)
    
    // Si c'est un bot VPS, appeler l'API VPS
    if (bot?.code && ['KBOT_A_SCALPING', 'KBOT_C_SPREADER', 'KBOT_B_SPREADER_ORIGINAL'].includes(bot.code)) {
      const action = newStatus === 'running' ? 'start' : 'stop'
      await controlVpsBot(bot.code, action)
    }
    
    const updates: Partial<BotType> = { status: newStatus }
    if (newStatus === 'running') {
      updates.last_started_at = new Date().toISOString()
    } else if (newStatus === 'stopped') {
      updates.last_stopped_at = new Date().toISOString()
    }

    const { error } = await supabase
      .from('bots')
      .update(updates)
      .eq('id', botId)

    if (!error) {
      setBots(bots.map(b => b.id === botId ? { ...b, ...updates } : b))
    }
  }

  const updateUserStatus = async (userId: string, newStatus: Profile['status']) => {
    const supabase = createClient()
    
    const { error } = await supabase
      .from('profiles')
      .update({ status: newStatus })
      .eq('id', userId)

    if (!error) {
      setUsers(users.map(u => u.id === userId ? { ...u, status: newStatus } : u))
    }
  }

  const updateUserRole = async (userId: string, newRole: Profile['role']) => {
    const supabase = createClient()
    
    const { error } = await supabase
      .from('profiles')
      .update({ role: newRole })
      .eq('id', userId)

    if (!error) {
      setUsers(users.map(u => u.id === userId ? { ...u, role: newRole } : u))
    }
  }

  // Archiver un utilisateur (ne pas supprimer, juste archiver)
  const archiveUser = async (userId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir archiver cet utilisateur ? Il ne pourra plus se connecter.')) {
      return
    }

    const supabase = createClient()
    
    const { error } = await supabase
      .from('profiles')
      .update({ 
        status: 'archived',
        role: 'actionnaire' // Retirer les droits admin si existants
      })
      .eq('id', userId)

    if (error) {
      console.error('Erreur archivage:', error)
      alert('Erreur lors de l\'archivage: ' + error.message)
    } else {
      setUsers(users.map(u => u.id === userId ? { ...u, status: 'archived' as Profile['status'], role: 'actionnaire' } : u))
    }
  }

  // Suspendre un utilisateur
  const suspendUser = async (userId: string) => {
    if (!confirm('Suspendre cet utilisateur ?')) return

    const supabase = createClient()
    
    const { error } = await supabase
      .from('profiles')
      .update({ status: 'suspended' })
      .eq('id', userId)

    if (error) {
      console.error('Erreur suspension:', error)
      alert('Erreur: ' + error.message)
    } else {
      setUsers(users.map(u => u.id === userId ? { ...u, status: 'suspended' as Profile['status'] } : u))
    }
  }

  // Réactiver un utilisateur
  const reactivateUser = async (userId: string) => {
    const supabase = createClient()
    
    const { error } = await supabase
      .from('profiles')
      .update({ status: 'active' })
      .eq('id', userId)

    if (error) {
      console.error('Erreur réactivation:', error)
      alert('Erreur: ' + error.message)
    } else {
      setUsers(users.map(u => u.id === userId ? { ...u, status: 'active' as Profile['status'] } : u))
    }
  }

  // Restaurer un utilisateur archivé
  const restoreUser = async (userId: string) => {
    const supabase = createClient()
    
    const { error } = await supabase
      .from('profiles')
      .update({ status: 'active' })
      .eq('id', userId)

    if (error) {
      console.error('Erreur restauration:', error)
      alert('Erreur: ' + error.message)
    } else {
      setUsers(users.map(u => u.id === userId ? { ...u, status: 'active' as Profile['status'] } : u))
    }
  }

  const openEditUser = (user: Profile) => {
    setEditingUser(user)
    setEditUserForm({
      full_name: user.full_name || '',
      investment_amount: user.investment_amount?.toString() || '',
      shares_percentage: user.shares_percentage ? (user.shares_percentage * 100).toString() : '',
      phone: user.phone || '',
      notes: user.notes || ''
    })
    setUserError(null)
  }

  const saveUserEdit = async () => {
    if (!editingUser) return
    
    setSavingUser(true)
    setUserError(null)

    try {
      const supabase = createClient()
      
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: editUserForm.full_name,
          investment_amount: parseFloat(editUserForm.investment_amount) || 0,
          shares_percentage: (parseFloat(editUserForm.shares_percentage) || 0) / 100,
          phone: editUserForm.phone || null,
          notes: editUserForm.notes || null,
          investment_date: parseFloat(editUserForm.investment_amount) > 0 && !editingUser.investment_date 
            ? new Date().toISOString() 
            : editingUser.investment_date
        })
        .eq('id', editingUser.id)

      if (error) throw error

      // Mettre à jour la liste locale
      setUsers(users.map(u => u.id === editingUser.id ? {
        ...u,
        full_name: editUserForm.full_name,
        investment_amount: parseFloat(editUserForm.investment_amount) || 0,
        shares_percentage: (parseFloat(editUserForm.shares_percentage) || 0) / 100,
        phone: editUserForm.phone || null,
        notes: editUserForm.notes || null
      } : u))

      setEditingUser(null)
    } catch (error) {
      setUserError(error instanceof Error ? error.message : 'Erreur lors de la sauvegarde')
    } finally {
      setSavingUser(false)
    }
  }

  const loadActionnaireDetails = async (user: Profile) => {
    setSelectedActionnaire(user)
    setLoadingDocs(true)
    setActionnaireWorkflow(null)
    setActionnaireQuestionnaire(null)
    setActionnairePacte(null)

    const supabase = createClient()

    // Charger les documents
    const { data: docs } = await supabase
      .from('kyc_documents')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (docs) setActionnaireDocuments(docs)

    // Charger la signature KYC
    const { data: sig } = await supabase
      .from('kyc_signatures')
      .select('*')
      .eq('user_id', user.id)
      .single()

    if (sig) setActionnaireSignature(sig)

    // Charger le workflow d'onboarding
    const { data: workflow } = await supabase
      .from('onboarding_workflow')
      .select('*')
      .eq('user_id', user.id)
      .single()

    if (workflow) {
      setActionnaireWorkflow(workflow)

      // Charger le questionnaire
      const { data: questionnaire } = await supabase
        .from('questionnaire_responses')
        .select('*')
        .eq('workflow_id', workflow.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .single()

      if (questionnaire) setActionnaireQuestionnaire(questionnaire)

      // Charger le pacte signé
      const { data: pacte } = await supabase
        .from('shareholder_agreements')
        .select('*')
        .eq('workflow_id', workflow.id)
        .single()

      if (pacte) setActionnairePacte(pacte)
    }

    setLoadingDocs(false)
  }

  const updateDocumentStatus = async (docId: string, status: 'approved' | 'rejected', reason?: string) => {
    const supabase = createClient()

    const { error } = await supabase
      .from('kyc_documents')
      .update({
        status,
        reviewed_by: profile?.id,
        reviewed_at: new Date().toISOString(),
        rejection_reason: reason || null
      })
      .eq('id', docId)

    if (!error && selectedActionnaire) {
      loadActionnaireDetails(selectedActionnaire)
    }
  }

  const updateKycStatus = async (userId: string, status: Profile['kyc_status'], rejectReason?: string) => {
    const supabase = createClient()

    const updates: Partial<Profile> = { kyc_status: status }
    if (status === 'approved') {
      updates.kyc_completed_at = new Date().toISOString()
      updates.kyc_approved_by = profile?.id || null
    }

    const { error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', userId)

    if (!error) {
      // IMPORTANT: Mettre à jour le workflow onboarding
      if (status === 'approved') {
        const { error: workflowError } = await supabase
          .from('onboarding_workflow')
          .update({
            step_kyc: 'validated',
            step_final: 'approved',
            kyc_completed_at: new Date().toISOString(),
            final_approved_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          })
          .eq('user_id', userId)

        if (workflowError) {
          console.error('Erreur mise à jour workflow:', workflowError)
        } else {
          // Mettre à jour l'état local du workflow
          if (actionnaireWorkflow?.user_id === userId) {
            setActionnaireWorkflow({
              ...actionnaireWorkflow,
              step_kyc: 'validated',
              step_final: 'approved',
              kyc_completed_at: new Date().toISOString(),
              final_approved_at: new Date().toISOString()
            })
          }
        }
      } else if (status === 'rejected') {
        const { error: workflowError } = await supabase
          .from('onboarding_workflow')
          .update({
            step_kyc: 'rejected',
            rejection_reason: rejectReason || 'Documents KYC rejetés',
            rejection_step: 'kyc',
            updated_at: new Date().toISOString()
          })
          .eq('user_id', userId)

        if (workflowError) {
          console.error('Erreur mise à jour workflow:', workflowError)
        } else {
          if (actionnaireWorkflow?.user_id === userId) {
            setActionnaireWorkflow({
              ...actionnaireWorkflow,
              step_kyc: 'rejected',
              rejection_reason: rejectReason || 'Documents KYC rejetés',
              rejection_step: 'kyc'
            })
          }
        }
      }

      // Trouver l'utilisateur pour l'email
      const targetUser = users.find(u => u.id === userId)
      
      // Envoyer l'email automatiquement
      if (targetUser) {
        const template = status === 'approved' ? 'kyc_approved' 
                       : status === 'rejected' ? 'kyc_rejected' 
                       : null
        
        if (template) {
          try {
            const emailResponse = await fetch('/api/send-email', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                to: targetUser.email,
                template,
                userName: targetUser.full_name || targetUser.email.split('@')[0],
                reason: rejectReason
              })
            })
            
            const emailResult = await emailResponse.json()
            if (emailResult.success) {
              console.log('Email envoyé:', emailResult.message)
            } else {
              console.error('Erreur email:', emailResult.error)
            }
          } catch (emailError) {
            console.error('Erreur envoi email:', emailError)
          }
        }
      }

      setUsers(users.map(u => u.id === userId ? { ...u, ...updates } : u))
      if (selectedActionnaire?.id === userId) {
        setSelectedActionnaire({ ...selectedActionnaire, ...updates })
      }
    }
  }

  const getDocumentUrl = async (filePath: string) => {
    const supabase = createClient()
    const { data } = await supabase.storage
      .from('kyc-documents')
      .createSignedUrl(filePath, 60) // URL valide 60 secondes

    return data?.signedUrl
  }

  const viewDocument = async (filePath: string) => {
    const url = await getDocumentUrl(filePath)
    if (url) {
      window.open(url, '_blank')
    }
  }

  // Upload d'un document par l'admin pour un actionnaire
  const adminUploadDocument = async (userId: string, file: File, docType: KycDocumentType) => {
    const supabase = createClient()
    
    const fileExt = file.name.split('.').pop()
    const fileName = `${docType}_${Date.now()}.${fileExt}`
    const filePath = `${userId}/${fileName}`

    // Upload vers Supabase Storage
    const { error: uploadError } = await supabase.storage
      .from('kyc-documents')
      .upload(filePath, file)

    if (uploadError) {
      console.error('Upload error:', uploadError)
      alert('Erreur lors de l\'upload: ' + uploadError.message)
      return
    }

    // Enregistrer dans la base de données
    const { error: dbError } = await supabase
      .from('kyc_documents')
      .insert({
        user_id: userId,
        document_type: docType,
        file_name: file.name,
        file_path: filePath,
        file_size: file.size,
        mime_type: file.type,
        uploaded_by: profile?.id,
        status: 'approved' // Approuvé automatiquement si uploadé par admin
      })

    if (dbError) {
      console.error('DB error:', dbError)
      alert('Erreur lors de l\'enregistrement: ' + dbError.message)
      return
    }

    // Recharger les documents
    if (selectedActionnaire) {
      loadActionnaireDetails(selectedActionnaire)
    }
  }

  const handleAdminFileUpload = (userId: string, docType: KycDocumentType) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/jpeg,image/png,image/webp,application/pdf'
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (file) {
        adminUploadDocument(userId, file, docType)
      }
    }
    input.click()
  }

  const createNewUser = async () => {
    if (!newUserForm.email || !newUserForm.password) {
      setUserError('Email et mot de passe requis')
      return
    }
    
    if (newUserForm.password.length < 6) {
      setUserError('Le mot de passe doit contenir au moins 6 caractères')
      return
    }

    setCreatingUser(true)
    setUserError(null)

    try {
      // Appeler l'API pour créer l'utilisateur
      const response = await fetch('/api/admin/create-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: newUserForm.email,
          password: newUserForm.password,
          full_name: newUserForm.full_name,
          role: newUserForm.role,
          investment_amount: parseFloat(newUserForm.investment_amount) || 0,
          shares_percentage: parseFloat(newUserForm.shares_percentage) / 100 || 0
        })
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Erreur lors de la création')
      }

      // Recharger les utilisateurs
      await loadData()
      
      // Fermer le modal et réinitialiser le formulaire
      setShowNewUserModal(false)
      setNewUserForm({
        email: '',
        password: '',
        full_name: '',
        role: 'actionnaire',
        investment_amount: '',
        shares_percentage: ''
      })
    } catch (error) {
      setUserError(error instanceof Error ? error.message : 'Erreur inconnue')
    } finally {
      setCreatingUser(false)
    }
  }

  // Charger les candidatures traders
  const loadCandidatures = async () => {
    setLoadingCandidatures(true)
    try {
      const response = await fetch('/api/candidature')
      const data = await response.json()
      if (data.success) {
        setCandidatures(data.candidatures || [])
      }
    } catch (error) {
      console.error('Erreur chargement candidatures:', error)
    } finally {
      setLoadingCandidatures(false)
    }
  }

  // Charger les traders en attente de validation KYC
  const loadTradersKycPending = async () => {
    console.log('Chargement traders KYC...')
    try {
      const supabase = createClient()
      
      // Récupérer tous les traders non archivés
      const { data: traders, error: tradersError } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'trader')
        .neq('status', 'archived')
      
      if (tradersError) {
        console.error('Erreur récup traders:', tradersError)
        throw tradersError
      }
      
      console.log('Traders trouvés:', traders?.length)
      
      if (!traders || traders.length === 0) {
        setTradersKycPending([])
        return
      }
      
      // Récupérer les workflows pour ces traders
      const traderIds = traders.map(t => t.id)
      const { data: workflows, error: workflowError } = await supabase
        .from('onboarding_workflow')
        .select('*')
        .in('user_id', traderIds)
      
      if (workflowError) {
        console.error('Erreur récup workflows:', workflowError)
      }
      
      console.log('Workflows trouvés:', workflows?.length)
      
      // Combiner les données et filtrer ceux en attente
      const tradersWithWorkflow = traders.map(trader => {
        const workflow = workflows?.find(w => w.user_id === trader.id)
        return { ...trader, onboarding_workflow: workflow ? [workflow] : [] }
      })
      
      // Filtrer: garder ceux qui ont un workflow non finalisé OU pas de workflow du tout
      const pendingTraders = tradersWithWorkflow.filter(t => {
        const workflow = t.onboarding_workflow?.[0]
        // Pas de workflow = en attente
        if (!workflow) return true
        // Workflow non approuvé = en attente
        return workflow.step_final !== 'approved'
      })
      
      console.log('Traders en attente KYC:', pendingTraders.length)
      setTradersKycPending(pendingTraders)
    } catch (error) {
      console.error('Erreur chargement traders KYC:', error)
    }
  }

  // Charger les détails KYC d'un trader
  const loadTraderKycDetails = async (trader: Profile) => {
    setSelectedTraderKyc(trader)
    try {
      const supabase = createClient()
      
      // Charger le workflow
      const { data: workflow } = await supabase
        .from('onboarding_workflow')
        .select('*')
        .eq('user_id', trader.id)
        .single()
      
      setTraderKycWorkflow(workflow)
      
      // Charger les documents KYC
      const { data: docs } = await supabase
        .from('kyc_documents')
        .select('*')
        .eq('user_id', trader.id)
      
      setTraderKycDocs(docs || [])
    } catch (error) {
      console.error('Erreur chargement KYC trader:', error)
    }
  }

  // Valider le KYC d'un trader
  const validateTraderKyc = async (traderId: string) => {
    try {
      const supabase = createClient()
      
      // Mettre à jour le workflow - valider TOUTES les étapes
      const { error } = await supabase
        .from('onboarding_workflow')
        .update({
          step_questionnaire: 'completed',
          step_pacte: 'completed',
          step_kyc: 'validated',
          step_final: 'approved',
          questionnaire_completed_at: new Date().toISOString(),
          pacte_signed_at: new Date().toISOString(),
          kyc_completed_at: new Date().toISOString(),
          final_approved_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('user_id', traderId)
      
      if (error) throw error
      
      // Approuver aussi tous les documents KYC
      const { error: docsError } = await supabase
        .from('kyc_documents')
        .update({ status: 'approved' })
        .eq('user_id', traderId)
      
      if (docsError) {
        console.error('Erreur approbation docs KYC:', docsError)
      }
      
      // Mettre à jour le statut KYC dans profiles aussi
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ 
          kyc_status: 'approved',
          updated_at: new Date().toISOString()
        })
        .eq('id', traderId)
      
      if (profileError) {
        console.error('Erreur mise à jour profil:', profileError)
      }
      
      // Recharger les données
      await loadTradersKycPending()
      setSelectedTraderKyc(null)
      
      // Envoyer un email de confirmation
      await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: traderId,
          type: 'kyc_approved'
        })
      })
      
      alert('KYC validé avec succès !')
    } catch (error) {
      console.error('Erreur validation KYC:', error)
      alert('Erreur lors de la validation')
    }
  }

  // Mettre à jour le statut d'une candidature
  const updateCandidatureStatus = async (id: string, status: string) => {
    try {
      const response = await fetch('/api/candidature', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          status,
          admin_notes: candidatureNotes,
          reviewed_by: profile?.id
        })
      })
      
      if (response.ok) {
        await loadCandidatures()
        setSelectedCandidature(null)
        setCandidatureNotes('')
      }
    } catch (error) {
      console.error('Erreur mise à jour candidature:', error)
    }
  }

  // Charger les traders actifs
  const loadTraders = async () => {
    setLoadingTraders(true)
    const supabase = createClient()
    
    try {
      const { data: traders } = await supabase
        .from('trader_profiles')
        .select(`
          *,
          profiles:user_id (
            id,
            email,
            full_name,
            status
          )
        `)
        .order('created_at', { ascending: false })

      if (traders) {
        setTraderProfiles(traders.map(t => ({
          ...t,
          profile: t.profiles as Profile | undefined
        })))
      }
    } catch (error) {
      console.error('Erreur chargement traders:', error)
    } finally {
      setLoadingTraders(false)
    }
  }

  // Charger les performances d'un trader
  const loadTraderPerformance = async (traderId: string) => {
    const supabase = createClient()
    
    // Performance journalière (30 derniers jours)
    const { data: daily } = await supabase
      .from('trader_daily_performance')
      .select('*')
      .eq('trader_id', traderId)
      .order('date', { ascending: false })
      .limit(30)
    
    if (daily) setTraderDailyPerf(daily)
    
    // Performance mensuelle (12 derniers mois)
    const { data: monthly } = await supabase
      .from('trader_monthly_performance')
      .select('*')
      .eq('trader_id', traderId)
      .order('year', { ascending: false })
      .order('month', { ascending: false })
      .limit(12)
    
    if (monthly) setTraderMonthlyPerf(monthly)
  }

  // Obtenir le label et la couleur du statut de candidature
  const getCandidatureStatusStyle = (status: string) => {
    switch (status) {
      case 'pending': return { label: 'En attente', color: 'bg-yellow-500/20 text-yellow-400' }
      case 'under_review': return { label: 'En cours d\'examen', color: 'bg-blue-500/20 text-blue-400' }
      case 'interview_scheduled': return { label: 'Entretien planifié', color: 'bg-purple-500/20 text-purple-400' }
      case 'accepted': return { label: 'Acceptée', color: 'bg-green-500/20 text-green-400' }
      case 'rejected': return { label: 'Refusée', color: 'bg-red-500/20 text-red-400' }
      default: return { label: status, color: 'bg-gray-500/20 text-gray-400' }
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-2 border-[#C5A052] border-t-transparent rounded-full animate-spin" />
          <p className="text-white/50">Chargement...</p>
        </div>
      </div>
    )
  }

  const tabs = [
    { id: 'dashboard' as TabType, label: 'Dashboard', icon: LayoutDashboard },
    ...(profile?.role === 'super_admin' ? [{ id: 'api' as TabType, label: 'Configuration API', icon: Key }] : []),
    { id: 'bots' as TabType, label: 'Bots Trading', icon: Bot },
    { id: 'traders' as TabType, label: 'Traders', icon: BarChart3 },
    { id: 'candidatures' as TabType, label: 'Candidatures', icon: UserPlus },
    { id: 'actionnaires' as TabType, label: 'Actionnaires', icon: Wallet },
    { id: 'users' as TabType, label: 'Utilisateurs', icon: Users },
    { id: 'archives' as TabType, label: 'Archives', icon: Archive },
    { id: 'security' as TabType, label: 'Sécurité', icon: Settings },
  ]

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col md:flex-row">
      {/* Mobile Header */}
      <header className="md:hidden flex items-center justify-between p-4 bg-black/50 border-b border-white/5 sticky top-0 z-40">
        <button
          onClick={() => setMobileMenuOpen(true)}
          className="p-2 text-white/70 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
        >
          <Menu className="w-6 h-6" />
        </button>
        <Link href="/">
          <Image
            src="/logo.png"
            alt="HAROL"
            width={120}
            height={40}
            className="h-8 w-auto"
          />
        </Link>
        <button
          onClick={handleLogout}
          className="p-2 text-red-400/70 hover:text-red-400 rounded-lg hover:bg-red-500/10 transition-colors"
        >
          <LogOut className="w-5 h-5" />
        </button>
      </header>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div 
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="absolute left-0 top-0 bottom-0 w-72 bg-[#0a0a0a] border-r border-white/10 flex flex-col animate-slide-in-left">
            <div className="p-4 border-b border-white/5 flex items-center justify-between">
              <div>
                <Image
                  src="/logo.png"
                  alt="HAROL"
                  width={160}
                  height={50}
                  className="h-10 w-auto"
                />
                <p className="text-xs text-[#C5A052] mt-1 tracking-widest">ADMINISTRATION</p>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-white/50 hover:text-white rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 p-3 overflow-y-auto">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id)
                    setMobileMenuOpen(false)
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-lg mb-1 transition-all ${
                    activeTab === tab.id 
                      ? 'bg-[#C5A052]/10 text-[#C5A052]' 
                      : 'text-white/50 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <tab.icon className="w-5 h-5" />
                  <span className="text-sm font-medium">{tab.label}</span>
                </button>
              ))}
            </nav>

            <div className="p-4 border-t border-white/5">
              <div className="flex items-center gap-3 mb-4 p-3 bg-white/5 rounded-lg">
                <div className="w-10 h-10 rounded-full bg-[#C5A052]/20 flex items-center justify-center">
                  <span className="text-[#C5A052] font-semibold">
                    {profile?.full_name?.charAt(0) || 'A'}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white truncate">{profile?.full_name || 'Admin'}</p>
                  <p className="text-xs text-[#C5A052]">
                    {profile?.role === 'super_admin' ? 'Super Admin' : 'Admin'}
                  </p>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-red-500/10 text-red-400 rounded-lg hover:bg-red-500/20 transition-colors text-sm font-medium"
              >
                <LogOut className="w-4 h-4" />
                Déconnexion
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 bg-black/50 border-r border-white/5 flex-col sticky top-0 h-screen">
        <div className="p-6 border-b border-white/5">
          <Link href="/">
            <Image
              src="/logo.png"
              alt="HAROL"
              width={240}
              height={80}
              className="h-16 w-auto"
            />
          </Link>
          <p className="text-xs text-[#C5A052] mt-2 tracking-widest">ADMINISTRATION</p>
        </div>

        <nav className="flex-1 p-4 overflow-y-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-1 transition-all ${
                activeTab === tab.id 
                  ? 'bg-[#C5A052]/10 text-[#C5A052]' 
                  : 'text-white/50 hover:text-white hover:bg-white/5'
              }`}
            >
              <tab.icon className="w-5 h-5" />
              <span className="text-sm">{tab.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-white/5">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-[#C5A052]/20 flex items-center justify-center">
              <span className="text-[#C5A052] font-semibold">
                {profile?.full_name?.charAt(0) || 'A'}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-white truncate">{profile?.full_name || 'Admin'}</p>
              <p className="text-xs text-[#C5A052]">
                {profile?.role === 'super_admin' ? 'Super Admin' : 'Admin'}
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-red-500/10 text-red-400 rounded-lg hover:bg-red-500/20 transition-colors text-sm"
          >
            <LogOut className="w-4 h-4" />
            Déconnexion
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <div className="p-4 md:p-8">
          {/* Dashboard Tab */}
          {activeTab === 'dashboard' && (
            <div>
              <h1 className="text-xl md:text-2xl font-light text-white mb-6 md:mb-8">Dashboard</h1>
              
              {/* Stats */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mb-6 md:mb-8">
                <div className="glass-card rounded-xl p-4 md:p-6">
                  <div className="flex items-center justify-between mb-2 md:mb-4">
                    <Activity className="w-4 md:w-5 h-4 md:h-5 text-green-400" />
                    <span className="text-[10px] md:text-xs text-white/40">Bots actifs</span>
                  </div>
                  <p className="text-2xl md:text-3xl font-semibold text-white">
                    {bots.filter(b => b.status === 'running').length}
                  </p>
                  <p className="text-xs md:text-sm text-white/50">sur {bots.length} bots</p>
                </div>

                <div className="glass-card rounded-xl p-4 md:p-6">
                  <div className="flex items-center justify-between mb-2 md:mb-4">
                    <Users className="w-4 md:w-5 h-4 md:h-5 text-blue-400" />
                    <span className="text-[10px] md:text-xs text-white/40">Actionnaires</span>
                  </div>
                  <p className="text-2xl md:text-3xl font-semibold text-white">
                    {users.filter(u => u.role === 'actionnaire').length}
                  </p>
                  <p className="text-xs md:text-sm text-white/50">utilisateurs actifs</p>
                </div>

                <div className="glass-card rounded-xl p-4 md:p-6">
                  <div className="flex items-center justify-between mb-2 md:mb-4">
                    <TrendingUp className="w-4 md:w-5 h-4 md:h-5 text-[#C5A052]" />
                    <span className="text-[10px] md:text-xs text-white/40">P&L Total</span>
                  </div>
                  <p className="text-xl md:text-3xl font-semibold text-white">
                    {bots.reduce((sum, b) => sum + b.total_pnl, 0).toLocaleString('fr-FR')} €
                  </p>
                  <p className="text-xs md:text-sm text-white/50 hidden md:block">tous bots confondus</p>
                </div>

                <div className="glass-card rounded-xl p-4 md:p-6">
                  <div className="flex items-center justify-between mb-2 md:mb-4">
                    <Wallet className="w-4 md:w-5 h-4 md:h-5 text-purple-400" />
                    <span className="text-[10px] md:text-xs text-white/40">Capital géré</span>
                  </div>
                  <p className="text-xl md:text-3xl font-semibold text-white">
                    {users.reduce((sum, u) => sum + u.investment_amount, 0).toLocaleString('fr-FR')} €
                  </p>
                  <p className="text-xs md:text-sm text-white/50 hidden md:block">investissements totaux</p>
                </div>
              </div>

              {/* Bots Status */}
              <div className="glass-card rounded-xl p-4 md:p-6 mb-6 md:mb-8">
                <h2 className="text-base md:text-lg font-semibold text-white mb-3 md:mb-4">État des Bots</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
                  {bots.map(bot => (
                    <div key={bot.id} className="flex items-center justify-between p-3 md:p-4 bg-white/5 rounded-lg">
                      <div className="flex items-center gap-2 md:gap-3">
                        <div className={`w-2.5 md:w-3 h-2.5 md:h-3 rounded-full flex-shrink-0 ${
                          bot.status === 'running' ? 'bg-green-400 animate-pulse' :
                          bot.status === 'paused' ? 'bg-yellow-400' :
                          bot.status === 'error' ? 'bg-red-400' :
                          'bg-gray-400'
                        }`} />
                        <div className="min-w-0">
                          <p className="text-white font-medium text-sm md:text-base truncate">{bot.name}</p>
                          <p className="text-[10px] md:text-xs text-white/50">{bot.strategy_type}</p>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0 ml-2">
                        <p className={`text-xs md:text-sm font-semibold ${bot.total_pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                          {bot.total_pnl >= 0 ? '+' : ''}{bot.total_pnl.toLocaleString('fr-FR')} €
                        </p>
                        <p className="text-[10px] md:text-xs text-white/40">{bot.total_trades} trades</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* API Configuration Tab (Super Admin only) */}
          {activeTab === 'api' && profile?.role === 'super_admin' && (
            <div>
              <h1 className="text-2xl font-light text-white mb-2">Configuration API</h1>
              <p className="text-white/50 mb-8">Gérez les paramètres de connexion à l&apos;API Tradovate</p>

              <div className="glass-card rounded-xl p-6">
                <div className="space-y-6">
                  {configs.filter(c => c.config_key.startsWith('TRADOVATE')).map(config => (
                    <div key={config.id} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-sm text-white/70">{config.description || config.config_key}</label>
                        <span className={`text-xs px-2 py-0.5 rounded ${
                          config.config_type === 'secret' ? 'bg-red-500/20 text-red-400' : 'bg-blue-500/20 text-blue-400'
                        }`}>
                          {config.config_type}
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <input
                            type={config.config_type === 'secret' && !showSecrets[config.config_key] ? 'password' : 'text'}
                            value={editingConfig[config.config_key] || ''}
                            onChange={(e) => setEditingConfig({
                              ...editingConfig,
                              [config.config_key]: e.target.value
                            })}
                            placeholder={config.config_type === 'secret' ? '••••••••' : 'Valeur...'}
                            className="w-full bg-white/5 border border-white/10 rounded-lg py-2.5 px-4 text-white placeholder:text-white/30 focus:outline-none focus:border-[#C5A052]/50 font-mono text-sm"
                          />
                          {config.config_type === 'secret' && (
                            <button
                              type="button"
                              onClick={() => setShowSecrets({
                                ...showSecrets,
                                [config.config_key]: !showSecrets[config.config_key]
                              })}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60"
                            >
                              {showSecrets[config.config_key] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                          )}
                        </div>
                        <button
                          onClick={() => saveConfig(config.config_key)}
                          disabled={saving}
                          className="px-4 py-2 bg-[#C5A052] text-black rounded-lg hover:bg-[#C5A052]/90 transition-colors flex items-center gap-2 disabled:opacity-50"
                        >
                          <Save className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-8 p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-yellow-400 font-medium text-sm">Sécurité</p>
                      <p className="text-yellow-400/70 text-sm mt-1">
                        Les credentials sont stockés de manière sécurisée dans Supabase. 
                        Ne partagez jamais ces informations.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Configuration Yousign */}
              <div className="glass-card rounded-xl p-6 mt-8">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
                      <ShieldCheck className="w-5 h-5 text-green-400" />
                    </div>
                    <div>
                      <h2 className="text-lg font-medium text-white">Signature Électronique Yousign</h2>
                      <p className="text-white/50 text-sm">Signature avancée conforme eIDAS</p>
                    </div>
                  </div>
                </div>

                {/* Toggle Yousign */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                    <div>
                      <p className="text-white font-medium">Activer Yousign</p>
                      <p className="text-white/50 text-sm">Proposer la signature électronique avancée aux actionnaires</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingConfig['yousign_enabled'] === 'true'}
                        onChange={(e) => {
                          setEditingConfig({
                            ...editingConfig,
                            'yousign_enabled': e.target.checked ? 'true' : 'false'
                          })
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-500"></div>
                    </label>
                  </div>

                  <button
                    onClick={() => saveConfig('yousign_enabled')}
                    disabled={saving}
                    className="w-full px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    Sauvegarder la configuration Yousign
                  </button>
                </div>

                {/* Info box */}
                <div className="mt-6 p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
                  <div className="flex items-start gap-3">
                    <ShieldCheck className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-green-400 font-medium text-sm">Signature Avancée eIDAS</p>
                      <p className="text-green-400/70 text-sm mt-1">
                        Yousign fournit une signature électronique avancée avec valeur juridique renforcée.
                        Les variables d&apos;environnement <code className="bg-white/10 px-1 rounded">YOUSIGN_API_KEY</code> et 
                        <code className="bg-white/10 px-1 rounded ml-1">YOUSIGN_API_URL</code> doivent être configurées sur Vercel.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Bots Tab */}
          {activeTab === 'bots' && (
            <div>
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h1 className="text-2xl font-light text-white mb-2">Bots Trading</h1>
                  <p className="text-white/50">Gérez vos bots de trading automatisé</p>
                </div>
                <button
                  onClick={loadData}
                  className="flex items-center gap-2 px-4 py-2 bg-white/5 text-white rounded-lg hover:bg-white/10 transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                  Actualiser
                </button>
              </div>

              <div className="space-y-4">
                {bots.map(bot => (
                  <div key={bot.id} className="glass-card rounded-xl p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-4">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                          bot.status === 'running' ? 'bg-green-500/20' :
                          bot.status === 'paused' ? 'bg-yellow-500/20' :
                          bot.status === 'error' ? 'bg-red-500/20' :
                          'bg-white/10'
                        }`}>
                          <Bot className={`w-6 h-6 ${
                            bot.status === 'running' ? 'text-green-400' :
                            bot.status === 'paused' ? 'text-yellow-400' :
                            bot.status === 'error' ? 'text-red-400' :
                            'text-white/50'
                          }`} />
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold text-white">{bot.name}</h3>
                          <p className="text-sm text-white/50">{bot.description}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs bg-white/10 px-2 py-0.5 rounded text-white/60">
                              {bot.code}
                            </span>
                            <span className="text-xs bg-[#C5A052]/20 px-2 py-0.5 rounded text-[#C5A052]">
                              {bot.strategy_type}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className={`px-3 py-1.5 rounded-full text-sm font-medium ${
                        bot.status === 'running' ? 'bg-green-500/20 text-green-400' :
                        bot.status === 'paused' ? 'bg-yellow-500/20 text-yellow-400' :
                        bot.status === 'error' ? 'bg-red-500/20 text-red-400' :
                        'bg-white/10 text-white/50'
                      }`}>
                        {bot.status === 'running' ? 'En cours' :
                         bot.status === 'paused' ? 'En pause' :
                         bot.status === 'error' ? 'Erreur' : 'Arrêté'}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                      <div className="bg-white/5 rounded-lg p-3">
                        <p className="text-xs text-white/40 mb-1">P&L Total</p>
                        <p className={`text-lg font-semibold ${bot.total_pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                          {bot.total_pnl >= 0 ? '+' : ''}{bot.total_pnl.toLocaleString('fr-FR')} €
                        </p>
                      </div>
                      <div className="bg-white/5 rounded-lg p-3">
                        <p className="text-xs text-white/40 mb-1">Trades</p>
                        <p className="text-lg font-semibold text-white">{bot.total_trades}</p>
                      </div>
                      <div className="bg-white/5 rounded-lg p-3">
                        <p className="text-xs text-white/40 mb-1">Dernier démarrage</p>
                        <p className="text-sm text-white">
                          {bot.last_started_at 
                            ? new Date(bot.last_started_at).toLocaleString('fr-FR')
                            : '-'
                          }
                        </p>
                      </div>
                      <div className="bg-white/5 rounded-lg p-3">
                        <p className="text-xs text-white/40 mb-1">Dernier arrêt</p>
                        <p className="text-sm text-white">
                          {bot.last_stopped_at 
                            ? new Date(bot.last_stopped_at).toLocaleString('fr-FR')
                            : '-'
                          }
                        </p>
                      </div>
                    </div>

                    {profile?.role === 'super_admin' && (
                      <div className="flex items-center gap-2 pt-4 border-t border-white/5">
                        {bot.status !== 'running' && (
                          <button
                            onClick={() => updateBotStatus(bot.id, 'running')}
                            className="flex items-center gap-2 px-4 py-2 bg-green-500/20 text-green-400 rounded-lg hover:bg-green-500/30 transition-colors"
                          >
                            <Play className="w-4 h-4" />
                            Démarrer
                          </button>
                        )}
                        {bot.status === 'running' && (
                          <>
                            <button
                              onClick={() => updateBotStatus(bot.id, 'paused')}
                              className="flex items-center gap-2 px-4 py-2 bg-yellow-500/20 text-yellow-400 rounded-lg hover:bg-yellow-500/30 transition-colors"
                            >
                              <Pause className="w-4 h-4" />
                              Pause
                            </button>
                            <button
                              onClick={() => updateBotStatus(bot.id, 'stopped')}
                              className="flex items-center gap-2 px-4 py-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition-colors"
                            >
                              <Square className="w-4 h-4" />
                              Arrêter
                            </button>
                          </>
                        )}
                        {bot.status === 'paused' && (
                          <button
                            onClick={() => updateBotStatus(bot.id, 'stopped')}
                            className="flex items-center gap-2 px-4 py-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition-colors"
                          >
                            <Square className="w-4 h-4" />
                            Arrêter
                          </button>
                        )}
                        <button
                          className="flex items-center gap-2 px-4 py-2 bg-white/5 text-white/60 rounded-lg hover:bg-white/10 transition-colors ml-auto"
                        >
                          <Settings className="w-4 h-4" />
                          Configurer
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* VPS Bots Live Status */}
              <div className="mt-8">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-light text-white flex items-center gap-2">
                    <Activity className="w-5 h-5 text-green-400" />
                    Bots VPS - Temps Réel
                  </h2>
                  <button
                    onClick={loadVpsBots}
                    disabled={loadingVpsBots}
                    className="flex items-center gap-2 px-3 py-1.5 bg-white/5 text-white/70 rounded-lg hover:bg-white/10 transition-colors text-sm"
                  >
                    <RefreshCw className={`w-4 h-4 ${loadingVpsBots ? 'animate-spin' : ''}`} />
                    Actualiser
                  </button>
                </div>
                
                <div className="grid md:grid-cols-3 gap-4">
                  {vpsBots.map(vpsBot => (
                    <div key={vpsBot.code} className={`rounded-xl p-4 border ${
                      vpsBot.connected 
                        ? vpsBot.running 
                          ? 'bg-green-500/10 border-green-500/30' 
                          : 'bg-white/5 border-white/10'
                        : 'bg-red-500/10 border-red-500/30'
                    }`}>
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-white font-medium">{vpsBot.name}</h3>
                        <span className={`w-2 h-2 rounded-full ${
                          vpsBot.connected 
                            ? vpsBot.running ? 'bg-green-400 animate-pulse' : 'bg-yellow-400'
                            : 'bg-red-400'
                        }`} />
                      </div>
                      
                      {vpsBot.connected ? (
                        <>
                          <div className="grid grid-cols-2 gap-2 text-sm mb-3">
                            <div className="bg-black/20 rounded p-2">
                              <p className="text-white/40 text-xs">MNQ</p>
                              <p className="text-white font-mono">{vpsBot.mnqPrice?.toFixed(2) || '-'}</p>
                            </div>
                            <div className="bg-black/20 rounded p-2">
                              <p className="text-white/40 text-xs">MES</p>
                              <p className="text-white font-mono">{vpsBot.mesPrice?.toFixed(2) || '-'}</p>
                            </div>
                            <div className="bg-black/20 rounded p-2">
                              <p className="text-white/40 text-xs">Z-Score</p>
                              <p className={`font-mono ${
                                (vpsBot.zScore || 0) > 0 ? 'text-green-400' : 'text-red-400'
                              }`}>{vpsBot.zScore?.toFixed(2) || '-'}</p>
                            </div>
                            <div className="bg-black/20 rounded p-2">
                              <p className="text-white/40 text-xs">Position</p>
                              <p className={`font-medium ${
                                vpsBot.inSpread ? 'text-yellow-400' : 'text-white/50'
                              }`}>{vpsBot.inSpread ? vpsBot.legSide : 'Aucune'}</p>
                            </div>
                          </div>
                          
                          {vpsBot.paperStats && (
                            <div className="flex items-center justify-between text-xs mb-3 px-2">
                              <span className="text-white/40">Trades: {vpsBot.paperStats.totalTrades}</span>
                              <span className="text-white/40">WR: {vpsBot.paperStats.winRate?.toFixed(0)}%</span>
                              <span className={vpsBot.paperStats.totalPnL >= 0 ? 'text-green-400' : 'text-red-400'}>
                                P&L: ${vpsBot.paperStats.totalPnL?.toFixed(0)}
                              </span>
                            </div>
                          )}
                          
                          {profile?.role === 'super_admin' && (
                            <div className="flex gap-2">
                              {!vpsBot.running ? (
                                <button
                                  onClick={() => controlVpsBot(vpsBot.code, 'start')}
                                  className="flex-1 flex items-center justify-center gap-1 px-3 py-2 bg-green-500/20 text-green-400 rounded-lg hover:bg-green-500/30 transition-colors text-sm"
                                >
                                  <Play className="w-3 h-3" />
                                  Start
                                </button>
                              ) : (
                                <>
                                  <button
                                    onClick={() => controlVpsBot(vpsBot.code, 'stop')}
                                    className="flex-1 flex items-center justify-center gap-1 px-3 py-2 bg-yellow-500/20 text-yellow-400 rounded-lg hover:bg-yellow-500/30 transition-colors text-sm"
                                  >
                                    <Square className="w-3 h-3" />
                                    Stop
                                  </button>
                                  <button
                                    onClick={() => controlVpsBot(vpsBot.code, 'emergency-stop')}
                                    className="px-3 py-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition-colors text-sm"
                                    title="Arrêt d'urgence"
                                  >
                                    <AlertCircle className="w-4 h-4" />
                                  </button>
                                </>
                              )}
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="text-center py-4">
                          <p className="text-red-400 text-sm mb-2">Non connecté</p>
                          <p className="text-white/40 text-xs">{vpsBot.error || 'VPS inaccessible'}</p>
                        </div>
                      )}
                    </div>
                  ))}
                  
                  {vpsBots.length === 0 && (
                    <div className="col-span-3 text-center py-8 text-white/40">
                      {loadingVpsBots ? 'Chargement...' : 'Aucun bot VPS détecté'}
                    </div>
                  )}
                </div>
              </div>
              
              <div className="mt-6 p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
                <p className="text-green-400 text-sm">
                  <strong>✅ Connexion VPS active</strong> - Les bots sont hébergés sur le serveur dédié (82.165.129.230).
                  Les données sont rafraîchies automatiquement toutes les 5 secondes.
                </p>
              </div>
            </div>
          )}

          {/* Actionnaires Tab */}
          {activeTab === 'actionnaires' && (
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 md:mb-8">
                <div>
                  <h1 className="text-xl md:text-2xl font-light text-white mb-1 md:mb-2">Actionnaires</h1>
                  <p className="text-white/50 text-sm md:text-base">Gérez les documents KYC et la conformité</p>
                </div>
              </div>

              <div className="grid lg:grid-cols-3 gap-4 md:gap-6">
                {/* Liste des actionnaires */}
                <div className="lg:col-span-1 glass-card rounded-xl p-3 md:p-4 h-fit">
                  <h3 className="text-white font-semibold mb-3 md:mb-4 text-sm md:text-base">Liste des actionnaires</h3>
                  <div className="space-y-2 max-h-[300px] md:max-h-[600px] overflow-y-auto">
                    {users.filter(u => u.role === 'actionnaire' && u.status !== 'archived').map(user => (
                      <button
                        key={user.id}
                        onClick={() => loadActionnaireDetails(user)}
                        className={`w-full p-3 rounded-lg text-left transition-all ${
                          selectedActionnaire?.id === user.id 
                            ? 'bg-[#C5A052]/20 border border-[#C5A052]/50' 
                            : 'bg-white/5 hover:bg-white/10 border border-transparent'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-[#C5A052]/20 flex items-center justify-center flex-shrink-0">
                            <span className="text-[#C5A052] font-semibold">
                              {user.full_name?.charAt(0) || user.email.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-white font-medium truncate">{user.full_name || 'Sans nom'}</p>
                            <p className="text-xs text-white/50 truncate">{user.email}</p>
                          </div>
                          <div className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                            user.kyc_status === 'approved' ? 'bg-green-500/20 text-green-400' :
                            user.kyc_status === 'documents_uploaded' || user.kyc_status === 'under_review' ? 'bg-yellow-500/20 text-yellow-400' :
                            user.kyc_status === 'rejected' ? 'bg-red-500/20 text-red-400' :
                            'bg-white/10 text-white/50'
                          }`}>
                            {user.kyc_status === 'approved' ? 'Validé' :
                             user.kyc_status === 'documents_uploaded' ? 'En attente' :
                             user.kyc_status === 'under_review' ? 'En revue' :
                             user.kyc_status === 'rejected' ? 'Rejeté' : 'Incomplet'}
                          </div>
                        </div>
                      </button>
                    ))}
                    {users.filter(u => u.role === 'actionnaire' && u.status !== 'archived').length === 0 && (
                      <p className="text-white/40 text-center py-8">Aucun actionnaire</p>
                    )}
                  </div>
                </div>

                {/* Détails de l'actionnaire sélectionné */}
                <div className="lg:col-span-2">
                  {selectedActionnaire ? (
                    <div className="space-y-3 md:space-y-4">
                      {/* Header actionnaire */}
                      <div className="glass-card rounded-xl p-4 md:p-6">
                        <div className="flex flex-col sm:flex-row sm:items-start gap-4 mb-4">
                          <div className="flex items-center gap-3 md:gap-4">
                            <div className="w-12 md:w-16 h-12 md:h-16 rounded-full bg-[#C5A052]/20 flex items-center justify-center flex-shrink-0">
                              <span className="text-[#C5A052] text-xl md:text-2xl font-semibold">
                                {selectedActionnaire.full_name?.charAt(0) || selectedActionnaire.email.charAt(0).toUpperCase()}
                              </span>
                            </div>
                            <div className="min-w-0 flex-1">
                              <h2 className="text-lg md:text-xl text-white font-semibold truncate">{selectedActionnaire.full_name || 'Sans nom'}</h2>
                              <p className="text-white/50 text-sm md:text-base truncate">{selectedActionnaire.email}</p>
                              {selectedActionnaire.phone && (
                                <p className="text-white/50 text-xs md:text-sm">{selectedActionnaire.phone}</p>
                              )}
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-2 sm:ml-auto">
                            {(() => {
                              // Vérifier si toutes les étapes sont complétées
                              const isQuestionnaireComplete = actionnaireWorkflow?.step_questionnaire === 'completed'
                              const isPacteComplete = actionnaireWorkflow?.step_pacte === 'completed'
                              const areDocsUploaded = actionnaireDocuments.length >= 3 // ID, domicile, RIB
                              const allStepsComplete = isQuestionnaireComplete && isPacteComplete && areDocsUploaded

                              if (selectedActionnaire.kyc_status === 'approved') {
                                return (
                                  <span className="px-2.5 md:px-3 py-1 md:py-1.5 bg-green-500/20 text-green-400 rounded-lg text-xs md:text-sm flex items-center gap-1">
                                    <CheckCircle className="w-3.5 md:w-4 h-3.5 md:h-4" />
                                    KYC Validé
                                  </span>
                                )
                              }
                              if (selectedActionnaire.kyc_status === 'rejected') {
                                return (
                                  <span className="px-2.5 md:px-3 py-1 md:py-1.5 bg-red-500/20 text-red-400 rounded-lg text-xs md:text-sm flex items-center gap-1">
                                    <ShieldX className="w-3.5 md:w-4 h-3.5 md:h-4" />
                                    KYC Rejeté
                                  </span>
                                )
                              }
                              
                              return (
                                <>
                                  {allStepsComplete ? (
                                    <>
                                      <button
                                        onClick={() => updateKycStatus(selectedActionnaire.id, 'approved')}
                                        className="px-2.5 md:px-3 py-1 md:py-1.5 bg-green-500/20 text-green-400 rounded-lg hover:bg-green-500/30 text-xs md:text-sm flex items-center gap-1"
                                      >
                                        <ShieldCheck className="w-3.5 md:w-4 h-3.5 md:h-4" />
                                        <span className="hidden sm:inline">Valider</span> KYC
                                      </button>
                                      <button
                                        onClick={() => {
                                          const reason = prompt('Motif du rejet (optionnel):')
                                          updateKycStatus(selectedActionnaire.id, 'rejected', reason || undefined)
                                        }}
                                        className="px-2.5 md:px-3 py-1 md:py-1.5 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 text-xs md:text-sm flex items-center gap-1"
                                      >
                                        <ShieldX className="w-3.5 md:w-4 h-3.5 md:h-4" />
                                        Rejeter
                                      </button>
                                    </>
                                  ) : (
                                    <span className="px-2.5 md:px-3 py-1 md:py-1.5 bg-yellow-500/20 text-yellow-400 rounded-lg text-xs md:text-sm flex items-center gap-1" title="Toutes les étapes doivent être complétées avant validation">
                                      <Clock className="w-3.5 md:w-4 h-3.5 md:h-4" />
                                      Incomplet
                                    </span>
                                  )}
                                </>
                              )
                            })()}
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2 md:gap-4">
                          <div className="bg-white/5 rounded-lg p-2 md:p-3">
                            <p className="text-[10px] md:text-xs text-white/40">Investissement</p>
                            <p className="text-white font-semibold text-sm md:text-base">
                              {selectedActionnaire.investment_amount?.toLocaleString('fr-FR') || 0} €
                            </p>
                          </div>
                          <div className="bg-white/5 rounded-lg p-2 md:p-3">
                            <p className="text-[10px] md:text-xs text-white/40">Parts</p>
                            <p className="text-white font-semibold text-sm md:text-base">
                              {selectedActionnaire.shares_percentage 
                                ? `${(selectedActionnaire.shares_percentage * 100).toFixed(2)}%` 
                                : '-'}
                            </p>
                          </div>
                          <div className="bg-white/5 rounded-lg p-2 md:p-3">
                            <p className="text-[10px] md:text-xs text-white/40">Statut</p>
                            <p className={`font-semibold text-sm md:text-base ${
                              selectedActionnaire.kyc_status === 'approved' ? 'text-green-400' :
                              selectedActionnaire.kyc_status === 'rejected' ? 'text-red-400' :
                              'text-yellow-400'
                            }`}>
                              {selectedActionnaire.kyc_status === 'approved' ? 'Validé' :
                               selectedActionnaire.kyc_status === 'documents_uploaded' ? 'En attente' :
                               selectedActionnaire.kyc_status === 'under_review' ? 'En revue' :
                               selectedActionnaire.kyc_status === 'rejected' ? 'Rejeté' : 'Incomplet'}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Workflow d'onboarding */}
                      {loadingDocs ? (
                        <div className="glass-card rounded-xl p-6 flex items-center justify-center">
                          <RefreshCw className="w-6 h-6 text-[#C5A052] animate-spin" />
                        </div>
                      ) : (
                        <>
                          {/* Progression du workflow */}
                          <div className="glass-card rounded-xl p-6">
                            <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                              <Activity className="w-5 h-5 text-[#C5A052]" />
                              Parcours d&apos;intégration
                            </h3>
                            <div className="space-y-3">
                              {/* Étape 1 - Questionnaire */}
                              <div className={`flex items-center gap-3 p-3 rounded-lg ${
                                actionnaireWorkflow?.step_questionnaire === 'completed' 
                                  ? 'bg-green-500/10 border border-green-500/30' 
                                  : actionnaireWorkflow?.step_questionnaire === 'eliminated'
                                  ? 'bg-red-500/10 border border-red-500/30'
                                  : 'bg-white/5 border border-white/10'
                              }`}>
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                                  actionnaireWorkflow?.step_questionnaire === 'completed' 
                                    ? 'bg-green-500/20 text-green-400' 
                                    : actionnaireWorkflow?.step_questionnaire === 'eliminated'
                                    ? 'bg-red-500/20 text-red-400'
                                    : 'bg-white/10 text-white/40'
                                }`}>
                                  {actionnaireWorkflow?.step_questionnaire === 'completed' 
                                    ? <CheckCircle className="w-4 h-4" />
                                    : actionnaireWorkflow?.step_questionnaire === 'eliminated'
                                    ? <XCircle className="w-4 h-4" />
                                    : '1'}
                                </div>
                                <div className="flex-1">
                                  <p className="text-white text-sm font-medium">Questionnaire Investisseur</p>
                                  <p className="text-white/50 text-xs">
                                    {actionnaireQuestionnaire ? (
                                      <>
                                        Version {actionnaireQuestionnaire.questionnaire_version} – 
                                        {actionnaireQuestionnaire.is_eligible 
                                          ? ' Éligible' 
                                          : ` Non éligible (${actionnaireQuestionnaire.elimination_reasons?.length || 0} motifs)`}
                                      </>
                                    ) : 'Non complété'}
                                  </p>
                                </div>
                                {/* Tag de statut */}
                                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1 ${
                                  actionnaireWorkflow?.step_questionnaire === 'completed' 
                                    ? 'bg-green-500 text-white' 
                                    : actionnaireWorkflow?.step_questionnaire === 'eliminated'
                                    ? 'bg-red-500 text-white'
                                    : actionnaireQuestionnaire?.has_warning
                                    ? 'bg-yellow-500 text-black'
                                    : 'bg-gray-500 text-white'
                                }`}>
                                  {actionnaireWorkflow?.step_questionnaire === 'completed' 
                                    ? <>✓ Validé</>
                                    : actionnaireWorkflow?.step_questionnaire === 'eliminated'
                                    ? <>✗ Éliminé</>
                                    : actionnaireQuestionnaire?.has_warning
                                    ? <>⚠ Alerte</>
                                    : <>○ En attente</>}
                                </span>
                                {/* Bouton téléchargement */}
                                {actionnaireQuestionnaire && (
                                  <a
                                    href={`/api/documents/generate-pdf?type=questionnaire&userId=${selectedActionnaire.id}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-1.5 rounded-lg bg-[#C5A052]/20 text-[#C5A052] hover:bg-[#C5A052]/30 transition-colors"
                                    title="Voir le document"
                                  >
                                    <Download className="w-4 h-4" />
                                  </a>
                                )}
                              </div>

                              {/* Étape 2 - Pacte */}
                              <div className={`flex items-center gap-3 p-3 rounded-lg ${
                                actionnaireWorkflow?.step_pacte === 'completed' 
                                  ? 'bg-green-500/10 border border-green-500/30' 
                                  : 'bg-white/5 border border-white/10'
                              }`}>
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                                  actionnaireWorkflow?.step_pacte === 'completed' 
                                    ? 'bg-green-500/20 text-green-400' 
                                    : 'bg-white/10 text-white/40'
                                }`}>
                                  {actionnaireWorkflow?.step_pacte === 'completed' 
                                    ? <CheckCircle className="w-4 h-4" />
                                    : '2'}
                                </div>
                                <div className="flex-1">
                                  <p className="text-white text-sm font-medium">Pacte d&apos;Actionnaires</p>
                                  <p className="text-white/50 text-xs">
                                    {actionnairePacte ? (
                                      <>
                                        Signé le {new Date(actionnairePacte.signed_at).toLocaleDateString('fr-FR')} 
                                        par {actionnairePacte.signatory_name} à {actionnairePacte.signature_location}
                                      </>
                                    ) : 'Non signé'}
                                  </p>
                                </div>
                                {/* Tag de statut */}
                                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                                  actionnaireWorkflow?.step_pacte === 'completed' 
                                    ? 'bg-green-500 text-white' 
                                    : 'bg-gray-500 text-white'
                                }`}>
                                  {actionnaireWorkflow?.step_pacte === 'completed' 
                                    ? <>✓ Signé</>
                                    : <>○ Non signé</>}
                                </span>
                                {/* Bouton téléchargement */}
                                {actionnairePacte && (
                                  <a
                                    href={`/api/documents/generate-pdf?type=pacte&userId=${selectedActionnaire.id}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-1.5 rounded-lg bg-green-500/20 text-green-400 hover:bg-green-500/30 transition-colors"
                                    title="Voir le document"
                                  >
                                    <Download className="w-4 h-4" />
                                  </a>
                                )}
                              </div>

                              {/* Étape 3 - KYC */}
                              <div className={`flex items-center gap-3 p-3 rounded-lg ${
                                actionnaireWorkflow?.step_kyc === 'validated' 
                                  ? 'bg-green-500/10 border border-green-500/30' 
                                  : actionnaireWorkflow?.step_kyc === 'rejected'
                                  ? 'bg-red-500/10 border border-red-500/30'
                                  : actionnaireWorkflow?.step_kyc === 'uploaded'
                                  ? 'bg-yellow-500/10 border border-yellow-500/30'
                                  : 'bg-white/5 border border-white/10'
                              }`}>
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                                  actionnaireWorkflow?.step_kyc === 'validated' 
                                    ? 'bg-green-500/20 text-green-400' 
                                    : actionnaireWorkflow?.step_kyc === 'rejected'
                                    ? 'bg-red-500/20 text-red-400'
                                    : actionnaireWorkflow?.step_kyc === 'uploaded'
                                    ? 'bg-yellow-500/20 text-yellow-400'
                                    : 'bg-white/10 text-white/40'
                                }`}>
                                  {actionnaireWorkflow?.step_kyc === 'validated' 
                                    ? <CheckCircle className="w-4 h-4" />
                                    : actionnaireWorkflow?.step_kyc === 'rejected'
                                    ? <XCircle className="w-4 h-4" />
                                    : '3'}
                                </div>
                                <div className="flex-1">
                                  <p className="text-white text-sm font-medium">Documents KYC</p>
                                  <p className="text-white/50 text-xs">
                                    {actionnaireDocuments.length > 0 
                                      ? `${actionnaireDocuments.length} document(s) uploadé(s)` 
                                      : 'En attente de documents'}
                                    {actionnaireDocuments.length > 0 && actionnaireDocuments.length < 3 && (
                                      <span className="text-yellow-400"> – Incomplet (3 requis)</span>
                                    )}
                                  </p>
                                </div>
                                {/* Tag de statut */}
                                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                                  actionnaireWorkflow?.step_kyc === 'validated' || (actionnaireDocuments.length >= 3 && actionnaireDocuments.every(d => d.status === 'approved'))
                                    ? 'bg-green-500 text-white' 
                                    : actionnaireWorkflow?.step_kyc === 'rejected'
                                    ? 'bg-red-500 text-white'
                                    : actionnaireDocuments.length >= 3
                                    ? 'bg-blue-500 text-white'
                                    : actionnaireDocuments.length > 0
                                    ? 'bg-yellow-500 text-black'
                                    : 'bg-gray-500 text-white'
                                }`}>
                                  {actionnaireWorkflow?.step_kyc === 'validated' || (actionnaireDocuments.length >= 3 && actionnaireDocuments.every(d => d.status === 'approved'))
                                    ? <>✓ Validé</>
                                    : actionnaireWorkflow?.step_kyc === 'rejected'
                                    ? <>✗ Rejeté</>
                                    : actionnaireDocuments.length >= 3
                                    ? <>📋 À valider</>
                                    : actionnaireDocuments.length > 0
                                    ? <>{actionnaireDocuments.length}/3 docs</>
                                    : <>○ En attente</>}
                                </span>
                                {/* Bouton téléchargement attestation KYC */}
                                {actionnaireSignature && (
                                  <a
                                    href={`/api/documents/generate-pdf?type=kyc&userId=${selectedActionnaire.id}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-1.5 rounded-lg bg-purple-500/20 text-purple-400 hover:bg-purple-500/30 transition-colors"
                                    title="Voir l'attestation KYC"
                                  >
                                    <Download className="w-4 h-4" />
                                  </a>
                                )}
                              </div>

                              {/* Statut final */}
                              <div className={`mt-4 p-4 rounded-lg text-center ${
                                actionnaireWorkflow?.step_final === 'approved' 
                                  ? 'bg-green-500/20 border border-green-500/50' 
                                  : actionnaireWorkflow?.step_final === 'rejected'
                                  ? 'bg-red-500/20 border border-red-500/50'
                                  : 'bg-white/5 border border-white/10'
                              }`}>
                                <p className={`font-semibold ${
                                  actionnaireWorkflow?.step_final === 'approved' 
                                    ? 'text-green-400' 
                                    : actionnaireWorkflow?.step_final === 'rejected'
                                    ? 'text-red-400'
                                    : 'text-white/50'
                                }`}>
                                  {actionnaireWorkflow?.step_final === 'approved' 
                                    ? '✓ Parcours validé – Accès portail autorisé' 
                                    : actionnaireWorkflow?.step_final === 'rejected'
                                    ? '✗ Parcours rejeté'
                                    : 'Parcours en cours'}
                                </p>
                              </div>
                            </div>
                          </div>

                          {/* Signature KYC */}
                          <div className="glass-card rounded-xl p-6">
                            <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                              <FileCheck className="w-5 h-5 text-[#C5A052]" />
                              Signature KYC
                            </h3>
                            {actionnaireSignature ? (
                              <div className="bg-white/5 rounded-lg p-4">
                                <div className="grid grid-cols-2 gap-4 text-sm">
                                  <div>
                                    <p className="text-white/50">Signataire</p>
                                    <p className="text-white">{actionnaireSignature.full_name}</p>
                                  </div>
                                  <div>
                                    <p className="text-white/50">Date de signature</p>
                                    <p className="text-white">
                                      {new Date(actionnaireSignature.signature_date).toLocaleDateString('fr-FR')}
                                    </p>
                                  </div>
                                  <div>
                                    <p className="text-white/50">Lieu</p>
                                    <p className="text-white">{actionnaireSignature.signature_location}</p>
                                  </div>
                                  <div>
                                    <p className="text-white/50">Version document</p>
                                    <p className="text-white">v{actionnaireSignature.document_version}</p>
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <p className="text-white/40 text-center py-4">KYC non signé</p>
                            )}
                          </div>

                          {/* Documents */}
                          <div className="glass-card rounded-xl p-6">
                            <div className="flex items-center justify-between mb-4">
                              <h3 className="text-white font-semibold flex items-center gap-2">
                                <FileText className="w-5 h-5 text-[#C5A052]" />
                                Documents justificatifs
                              </h3>
                              {/* Boutons d'upload admin */}
                              <div className="flex gap-2">
                                <button
                                  onClick={() => handleAdminFileUpload(selectedActionnaire!.id, 'identity_card')}
                                  className="flex items-center gap-1 px-2 py-1 text-xs bg-blue-500/20 text-blue-400 rounded hover:bg-blue-500/30"
                                  title="Uploader pièce d'identité"
                                >
                                  <Upload className="w-3 h-3" />
                                  ID
                                </button>
                                <button
                                  onClick={() => handleAdminFileUpload(selectedActionnaire!.id, 'proof_of_address')}
                                  className="flex items-center gap-1 px-2 py-1 text-xs bg-purple-500/20 text-purple-400 rounded hover:bg-purple-500/30"
                                  title="Uploader justificatif domicile"
                                >
                                  <Upload className="w-3 h-3" />
                                  Domicile
                                </button>
                                <button
                                  onClick={() => handleAdminFileUpload(selectedActionnaire!.id, 'rib')}
                                  className="flex items-center gap-1 px-2 py-1 text-xs bg-green-500/20 text-green-400 rounded hover:bg-green-500/30"
                                  title="Uploader RIB"
                                >
                                  <Upload className="w-3 h-3" />
                                  RIB
                                </button>
                              </div>
                            </div>
                            {actionnaireDocuments.length > 0 ? (
                              <div className="space-y-3">
                                {actionnaireDocuments.map(doc => (
                                  <div key={doc.id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                                    <div className="flex items-center gap-3">
                                      <div className={`p-2 rounded-lg ${
                                        doc.document_type === 'identity_card' ? 'bg-blue-500/20 text-blue-400' :
                                        doc.document_type === 'proof_of_address' ? 'bg-purple-500/20 text-purple-400' :
                                        doc.document_type === 'rib' ? 'bg-green-500/20 text-green-400' :
                                        'bg-white/10 text-white/50'
                                      }`}>
                                        {doc.document_type === 'identity_card' ? <User className="w-4 h-4" /> :
                                         doc.document_type === 'proof_of_address' ? <Home className="w-4 h-4" /> :
                                         doc.document_type === 'rib' ? <CreditCard className="w-4 h-4" /> :
                                         <FileText className="w-4 h-4" />}
                                      </div>
                                      <div>
                                        <p className="text-white text-sm">
                                          {doc.document_type === 'identity_card' ? 'Pièce d\'identité' :
                                           doc.document_type === 'proof_of_address' ? 'Justificatif de domicile' :
                                           doc.document_type === 'rib' ? 'RIB' : 'Autre'}
                                        </p>
                                        <p className="text-white/40 text-xs">{doc.file_name}</p>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <span className={`px-2 py-0.5 rounded text-xs ${
                                        doc.status === 'approved' ? 'bg-green-500/20 text-green-400' :
                                        doc.status === 'rejected' ? 'bg-red-500/20 text-red-400' :
                                        'bg-yellow-500/20 text-yellow-400'
                                      }`}>
                                        {doc.status === 'approved' ? 'Validé' :
                                         doc.status === 'rejected' ? 'Rejeté' : 'En attente'}
                                      </span>
                                      <button
                                        onClick={() => viewDocument(doc.file_path)}
                                        className="p-2 bg-white/10 text-white/70 rounded hover:bg-white/20 hover:text-white"
                                        title="Voir le document"
                                      >
                                        <Eye className="w-4 h-4" />
                                      </button>
                                      {doc.status === 'pending' && (
                                        <>
                                          <button
                                            onClick={() => updateDocumentStatus(doc.id, 'approved')}
                                            className="p-2 bg-green-500/20 text-green-400 rounded hover:bg-green-500/30"
                                            title="Approuver"
                                          >
                                            <CheckCircle className="w-4 h-4" />
                                          </button>
                                          <button
                                            onClick={() => updateDocumentStatus(doc.id, 'rejected', 'Document non conforme')}
                                            className="p-2 bg-red-500/20 text-red-400 rounded hover:bg-red-500/30"
                                            title="Rejeter"
                                          >
                                            <XCircle className="w-4 h-4" />
                                          </button>
                                        </>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-white/40 text-center py-4">Aucun document uploadé</p>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="glass-card rounded-xl p-12 flex flex-col items-center justify-center text-center">
                      <Wallet className="w-16 h-16 text-white/20 mb-4" />
                      <h3 className="text-white/50 text-lg mb-2">Sélectionnez un actionnaire</h3>
                      <p className="text-white/30 text-sm">
                        Cliquez sur un actionnaire dans la liste pour voir ses documents et son statut KYC
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Users Tab */}
          {activeTab === 'users' && (
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 md:mb-8">
                <div>
                  <h1 className="text-xl md:text-2xl font-light text-white mb-1 md:mb-2">Utilisateurs</h1>
                  <p className="text-white/50 text-sm md:text-base">Gérez les actionnaires et administrateurs</p>
                </div>
                <button
                  onClick={() => setShowNewUserModal(true)}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 bg-[#C5A052] text-black rounded-lg hover:bg-[#C5A052]/90 transition-colors font-medium w-full sm:w-auto"
                >
                  <Plus className="w-4 h-4" />
                  Nouvel utilisateur
                </button>
              </div>

              {/* Desktop Table */}
              <div className="hidden lg:block glass-card rounded-xl overflow-hidden">
                <table className="w-full">
                  <thead className="bg-white/5">
                    <tr>
                      <th className="text-left text-xs text-white/50 font-medium px-6 py-4">Utilisateur</th>
                      <th className="text-left text-xs text-white/50 font-medium px-6 py-4">Rôle</th>
                      <th className="text-left text-xs text-white/50 font-medium px-6 py-4">Investissement</th>
                      <th className="text-left text-xs text-white/50 font-medium px-6 py-4">Parts</th>
                      <th className="text-left text-xs text-white/50 font-medium px-6 py-4">Statut</th>
                      <th className="text-right text-xs text-white/50 font-medium px-6 py-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {users.filter(u => u.status !== 'archived').map(user => (
                      <tr key={user.id} className="hover:bg-white/5 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-[#C5A052]/20 flex items-center justify-center">
                              <span className="text-[#C5A052] font-semibold">
                                {user.full_name?.charAt(0) || user.email.charAt(0).toUpperCase()}
                              </span>
                            </div>
                            <div>
                              <p className="text-white font-medium">{user.full_name || '-'}</p>
                              <p className="text-xs text-white/50">{user.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          {profile?.role === 'super_admin' ? (
                            <div className="relative">
                              <select
                                value={user.role}
                                onChange={(e) => updateUserRole(user.id, e.target.value as Profile['role'])}
                                className="appearance-none bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-[#C5A052]/50 pr-8"
                              >
                                <option value="actionnaire">Actionnaire</option>
                                <option value="admin">Admin</option>
                                <option value="super_admin">Super Admin</option>
                              </select>
                              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-white/50 pointer-events-none" />
                            </div>
                          ) : (
                            <span className={`text-xs px-2 py-1 rounded-full ${
                              user.role === 'super_admin' ? 'bg-purple-500/20 text-purple-400' :
                              user.role === 'admin' ? 'bg-blue-500/20 text-blue-400' :
                              'bg-green-500/20 text-green-400'
                            }`}>
                              {user.role === 'super_admin' ? 'Super Admin' :
                               user.role === 'admin' ? 'Admin' : 'Actionnaire'}
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-white">
                          {user.investment_amount > 0 
                            ? `${user.investment_amount.toLocaleString('fr-FR')} €`
                            : '-'
                          }
                        </td>
                        <td className="px-6 py-4 text-white">
                          {user.shares_percentage > 0 
                            ? `${(user.shares_percentage * 100).toFixed(2)}%`
                            : '-'
                          }
                        </td>
                        <td className="px-6 py-4">
                          <div className={`flex items-center gap-1.5 text-xs px-2 py-1 rounded-full w-fit ${
                            user.status === 'active' 
                              ? 'bg-green-500/20 text-green-400' 
                              : user.status === 'suspended'
                              ? 'bg-orange-500/20 text-orange-400'
                              : 'bg-red-500/20 text-red-400'
                          }`}>
                            {user.status === 'active' 
                              ? <><CheckCircle className="w-3 h-3" /> Actif</>
                              : user.status === 'suspended'
                              ? <><Ban className="w-3 h-3" /> Suspendu</>
                              : <><XCircle className="w-3 h-3" /> Inactif</>
                            }
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-end gap-1">
                            <button 
                              onClick={() => openEditUser(user)}
                              className="p-2 text-white/50 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                              title="Modifier"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            {user.id !== profile?.id && (
                              <>
                                {user.status === 'suspended' ? (
                                  <button 
                                    onClick={() => reactivateUser(user.id)}
                                    className="p-2 text-white/50 hover:text-green-400 hover:bg-green-500/10 rounded-lg transition-colors"
                                    title="Réactiver"
                                  >
                                    <RotateCcw className="w-4 h-4" />
                                  </button>
                                ) : (
                                  <button 
                                    onClick={() => suspendUser(user.id)}
                                    className="p-2 text-white/50 hover:text-orange-400 hover:bg-orange-500/10 rounded-lg transition-colors"
                                    title="Suspendre"
                                  >
                                    <Ban className="w-4 h-4" />
                                  </button>
                                )}
                                <button 
                                  onClick={() => archiveUser(user.id)}
                                  className="p-2 text-white/50 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                                  title="Archiver"
                                >
                                  <Archive className="w-4 h-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="lg:hidden space-y-3">
                {users.filter(u => u.status !== 'archived').map(user => (
                  <div key={user.id} className="glass-card rounded-xl p-4">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="w-10 h-10 rounded-full bg-[#C5A052]/20 flex items-center justify-center flex-shrink-0">
                          <span className="text-[#C5A052] font-semibold">
                            {user.full_name?.charAt(0) || user.email.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-white font-medium truncate">{user.full_name || '-'}</p>
                          <p className="text-xs text-white/50 truncate">{user.email}</p>
                        </div>
                      </div>
                      <div className={`flex items-center gap-1 text-[10px] px-2 py-1 rounded-full flex-shrink-0 ${
                        user.status === 'active' 
                          ? 'bg-green-500/20 text-green-400' 
                          : user.status === 'suspended'
                          ? 'bg-orange-500/20 text-orange-400'
                          : 'bg-red-500/20 text-red-400'
                      }`}>
                        {user.status === 'active' 
                          ? <><CheckCircle className="w-3 h-3" /> Actif</>
                          : user.status === 'suspended'
                          ? <><Ban className="w-3 h-3" /> Susp.</>
                          : <><XCircle className="w-3 h-3" /> Inactif</>
                        }
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-2 mb-3 text-center">
                      <div className="bg-white/5 rounded-lg p-2">
                        <p className="text-[10px] text-white/40">Rôle</p>
                        <p className={`text-xs font-medium ${
                          user.role === 'super_admin' ? 'text-purple-400' :
                          user.role === 'admin' ? 'text-blue-400' :
                          'text-green-400'
                        }`}>
                          {user.role === 'super_admin' ? 'Super' :
                           user.role === 'admin' ? 'Admin' : 'Action.'}
                        </p>
                      </div>
                      <div className="bg-white/5 rounded-lg p-2">
                        <p className="text-[10px] text-white/40">Invest.</p>
                        <p className="text-xs text-white font-medium">
                          {user.investment_amount > 0 
                            ? `${(user.investment_amount / 1000).toFixed(0)}k€`
                            : '-'
                          }
                        </p>
                      </div>
                      <div className="bg-white/5 rounded-lg p-2">
                        <p className="text-[10px] text-white/40">Parts</p>
                        <p className="text-xs text-white font-medium">
                          {user.shares_percentage > 0 
                            ? `${(user.shares_percentage * 100).toFixed(1)}%`
                            : '-'
                          }
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-white/5">
                      {profile?.role === 'super_admin' && (
                        <select
                          value={user.role}
                          onChange={(e) => updateUserRole(user.id, e.target.value as Profile['role'])}
                          className="appearance-none bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-[#C5A052]/50"
                        >
                          <option value="actionnaire">Actionnaire</option>
                          <option value="admin">Admin</option>
                          <option value="super_admin">Super Admin</option>
                        </select>
                      )}
                      <div className="flex items-center gap-1 ml-auto">
                        <button 
                          onClick={() => openEditUser(user)}
                          className="p-2 text-white/50 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                          title="Modifier"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        {user.id !== profile?.id && (
                          <>
                            {user.status === 'suspended' ? (
                              <button 
                                onClick={() => reactivateUser(user.id)}
                                className="p-2 text-green-400/70 hover:text-green-400 hover:bg-green-500/10 rounded-lg transition-colors"
                                title="Réactiver"
                              >
                                <RotateCcw className="w-4 h-4" />
                              </button>
                            ) : (
                              <button 
                                onClick={() => suspendUser(user.id)}
                                className="p-2 text-orange-400/70 hover:text-orange-400 hover:bg-orange-500/10 rounded-lg transition-colors"
                                title="Suspendre"
                              >
                                <Ban className="w-4 h-4" />
                              </button>
                            )}
                            <button 
                              onClick={() => archiveUser(user.id)}
                              className="p-2 text-red-400/70 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                              title="Archiver"
                            >
                              <Archive className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Archives Tab */}
          {activeTab === 'archives' && (
            <div>
              <div className="flex items-center justify-between mb-6 md:mb-8">
                <div>
                  <h1 className="text-xl md:text-2xl font-light text-white mb-1 md:mb-2">Archives</h1>
                  <p className="text-white/50 text-sm md:text-base">Utilisateurs archivés</p>
                </div>
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block glass-card rounded-xl overflow-hidden">
                <table className="w-full">
                  <thead className="bg-white/5">
                    <tr>
                      <th className="text-left text-xs text-white/50 font-medium px-6 py-4">Utilisateur</th>
                      <th className="text-left text-xs text-white/50 font-medium px-6 py-4">Ancien Rôle</th>
                      <th className="text-left text-xs text-white/50 font-medium px-6 py-4">Investissement</th>
                      <th className="text-left text-xs text-white/50 font-medium px-6 py-4">KYC</th>
                      <th className="text-right text-xs text-white/50 font-medium px-6 py-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {users.filter(u => u.status === 'archived').map(user => (
                      <tr key={user.id} className="hover:bg-white/5 transition-colors opacity-60">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-gray-500/20 flex items-center justify-center">
                              <span className="text-gray-400 font-semibold">
                                {user.full_name?.charAt(0) || user.email.charAt(0).toUpperCase()}
                              </span>
                            </div>
                            <div>
                              <p className="text-white/70 font-medium">{user.full_name || '-'}</p>
                              <p className="text-xs text-white/40">{user.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-xs px-2 py-1 rounded-full bg-gray-500/20 text-gray-400">
                            Actionnaire
                          </span>
                        </td>
                        <td className="px-6 py-4 text-white/50">
                          {user.investment_amount > 0 
                            ? `${user.investment_amount.toLocaleString('fr-FR')} €`
                            : '-'
                          }
                        </td>
                        <td className="px-6 py-4">
                          <span className={`text-xs px-2 py-1 rounded-full ${
                            user.kyc_status === 'approved' ? 'bg-green-500/20 text-green-400' :
                            user.kyc_status === 'rejected' ? 'bg-red-500/20 text-red-400' :
                            'bg-yellow-500/20 text-yellow-400'
                          }`}>
                            {user.kyc_status === 'approved' ? 'Validé' :
                             user.kyc_status === 'rejected' ? 'Rejeté' : 'En cours'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-end gap-2">
                            <button 
                              onClick={() => restoreUser(user.id)}
                              className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-white/50 hover:text-green-400 hover:bg-green-500/10 rounded-lg transition-colors"
                              title="Restaurer l'utilisateur"
                            >
                              <RotateCcw className="w-4 h-4" />
                              Restaurer
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {users.filter(u => u.status === 'archived').length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-6 py-12 text-center">
                          <Archive className="w-12 h-12 text-white/20 mx-auto mb-3" />
                          <p className="text-white/40">Aucun utilisateur archivé</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="md:hidden space-y-3">
                {users.filter(u => u.status === 'archived').map(user => (
                  <div key={user.id} className="glass-card rounded-xl p-4 opacity-70">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="w-10 h-10 rounded-full bg-gray-500/20 flex items-center justify-center flex-shrink-0">
                          <span className="text-gray-400 font-semibold">
                            {user.full_name?.charAt(0) || user.email.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-white/70 font-medium truncate">{user.full_name || '-'}</p>
                          <p className="text-xs text-white/40 truncate">{user.email}</p>
                        </div>
                      </div>
                      <span className={`text-[10px] px-2 py-1 rounded-full flex-shrink-0 ${
                        user.kyc_status === 'approved' ? 'bg-green-500/20 text-green-400' :
                        user.kyc_status === 'rejected' ? 'bg-red-500/20 text-red-400' :
                        'bg-yellow-500/20 text-yellow-400'
                      }`}>
                        {user.kyc_status === 'approved' ? 'KYC OK' :
                         user.kyc_status === 'rejected' ? 'Rejeté' : 'En cours'}
                      </span>
                    </div>
                    
                    <div className="flex items-center justify-between pt-3 border-t border-white/5">
                      <div className="text-sm text-white/50">
                        {user.investment_amount > 0 
                          ? `${user.investment_amount.toLocaleString('fr-FR')} €`
                          : '-'
                        }
                      </div>
                      <button 
                        onClick={() => restoreUser(user.id)}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-green-400/70 hover:text-green-400 hover:bg-green-500/10 rounded-lg transition-colors"
                      >
                        <RotateCcw className="w-4 h-4" />
                        Restaurer
                      </button>
                    </div>
                  </div>
                ))}
                {users.filter(u => u.status === 'archived').length === 0 && (
                  <div className="glass-card rounded-xl p-8 text-center">
                    <Archive className="w-12 h-12 text-white/20 mx-auto mb-3" />
                    <p className="text-white/40">Aucun utilisateur archivé</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Candidatures Tab */}
          {activeTab === 'candidatures' && (
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 md:mb-8">
                <div>
                  <h1 className="text-xl md:text-2xl font-light text-white mb-2">Candidatures Traders</h1>
                  <p className="text-white/50 text-sm">Gérez les candidatures pour rejoindre l'équipe HAROL</p>
                </div>
                <button
                  onClick={loadCandidatures}
                  className="flex items-center gap-2 px-4 py-2 text-white/70 hover:text-white border border-white/10 rounded-lg transition-colors"
                >
                  <RefreshCw className={`w-4 h-4 ${loadingCandidatures ? 'animate-spin' : ''}`} />
                  Actualiser
                </button>
              </div>

              {selectedCandidature ? (
                /* Détail d'une candidature */
                <div className="glass-card rounded-xl p-6">
                  <div className="flex items-center justify-between mb-6">
                    <button
                      onClick={() => setSelectedCandidature(null)}
                      className="flex items-center gap-2 text-white/60 hover:text-white transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      Retour à la liste
                    </button>
                    <span className={`text-xs px-3 py-1.5 rounded-full ${getCandidatureStatusStyle(selectedCandidature.status).color}`}>
                      {getCandidatureStatusStyle(selectedCandidature.status).label}
                    </span>
                  </div>

                  <div className="grid md:grid-cols-2 gap-6">
                    {/* Infos candidat */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                        <User className="w-5 h-5 text-[#C5A052]" />
                        Informations du candidat
                      </h3>
                      <div className="space-y-3">
                        <div>
                          <span className="text-white/50 text-sm">Nom complet</span>
                          <p className="text-white">{selectedCandidature.full_name}</p>
                        </div>
                        <div className="flex items-center gap-2 text-white/70">
                          <Mail className="w-4 h-4" />
                          <a href={`mailto:${selectedCandidature.email}`} className="hover:text-[#C5A052]">
                            {selectedCandidature.email}
                          </a>
                        </div>
                        {selectedCandidature.phone && (
                          <div className="flex items-center gap-2 text-white/70">
                            <Phone className="w-4 h-4" />
                            {selectedCandidature.phone}
                          </div>
                        )}
                        {selectedCandidature.city && (
                          <div className="flex items-center gap-2 text-white/70">
                            <MapPin className="w-4 h-4" />
                            {selectedCandidature.city}, {selectedCandidature.country}
                          </div>
                        )}
                        {selectedCandidature.linkedin_url && (
                          <a
                            href={selectedCandidature.linkedin_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 text-blue-400 hover:text-blue-300"
                          >
                            <Linkedin className="w-4 h-4" />
                            Profil LinkedIn
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Expérience trading */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                        <TrendingUp className="w-5 h-5 text-[#C5A052]" />
                        Expérience Trading
                      </h3>
                      <div className="space-y-3">
                        <div>
                          <span className="text-white/50 text-sm">Années d'expérience</span>
                          <p className="text-white text-lg font-semibold">{selectedCandidature.trading_experience_years} ans</p>
                        </div>
                        <div>
                          <span className="text-white/50 text-sm">Marchés tradés</span>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {selectedCandidature.markets_traded?.map((market, i) => (
                              <span key={i} className="text-xs bg-white/10 text-white/70 px-2 py-1 rounded">
                                {market}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div>
                          <span className="text-white/50 text-sm">Stratégies</span>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {selectedCandidature.strategies_used?.map((strat, i) => (
                              <span key={i} className="text-xs bg-[#C5A052]/20 text-[#C5A052] px-2 py-1 rounded">
                                {strat}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <span className="text-white/50 text-sm">Rendement mensuel</span>
                            <p className="text-white">{selectedCandidature.average_monthly_return || '-'}</p>
                          </div>
                          <div>
                            <span className="text-white/50 text-sm">Max Drawdown</span>
                            <p className="text-white">{selectedCandidature.max_drawdown_experienced || '-'}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Motivation */}
                  <div className="mt-6 pt-6 border-t border-white/10">
                    <h3 className="text-lg font-semibold text-white flex items-center gap-2 mb-3">
                      <MessageSquare className="w-5 h-5 text-[#C5A052]" />
                      Motivation
                    </h3>
                    <p className="text-white/70 whitespace-pre-wrap">{selectedCandidature.motivation}</p>
                  </div>

                  {/* Actions */}
                  <div className="mt-6 pt-6 border-t border-white/10">
                    <div className="mb-4">
                      <label className="block text-sm text-white/70 mb-2">Notes admin</label>
                      <textarea
                        value={candidatureNotes}
                        onChange={(e) => setCandidatureNotes(e.target.value)}
                        rows={3}
                        className="w-full bg-white/5 border border-white/10 rounded-lg py-3 px-4 text-white placeholder:text-white/30 focus:outline-none focus:border-[#C5A052]/50 resize-none"
                        placeholder="Ajouter des notes sur ce candidat..."
                      />
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <button
                        onClick={() => updateCandidatureStatus(selectedCandidature.id, 'under_review')}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-500/20 text-blue-400 rounded-lg hover:bg-blue-500/30 transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                        Mettre en examen
                      </button>
                      <button
                        onClick={() => updateCandidatureStatus(selectedCandidature.id, 'interview_scheduled')}
                        className="flex items-center gap-2 px-4 py-2 bg-purple-500/20 text-purple-400 rounded-lg hover:bg-purple-500/30 transition-colors"
                      >
                        <Calendar className="w-4 h-4" />
                        Planifier entretien
                      </button>
                      {selectedCandidature.status !== 'accepted' && (
                        <button
                          onClick={() => updateCandidatureStatus(selectedCandidature.id, 'accepted')}
                          className="flex items-center gap-2 px-4 py-2 bg-green-500/20 text-green-400 rounded-lg hover:bg-green-500/30 transition-colors"
                        >
                          <ThumbsUp className="w-4 h-4" />
                          Accepter
                        </button>
                      )}
                      {selectedCandidature.status === 'accepted' && (
                        <button
                          onClick={() => {
                            // Pré-remplir le formulaire avec les infos du candidat
                            setNewUserForm({
                              email: selectedCandidature.email,
                              password: '',
                              full_name: selectedCandidature.full_name,
                              role: 'trader',
                              investment_amount: '',
                              shares_percentage: ''
                            })
                            setShowNewUserModal(true)
                          }}
                          className="flex items-center gap-2 px-4 py-2 bg-[#C5A052] text-black rounded-lg hover:bg-[#C5A052]/90 transition-colors font-medium"
                        >
                          <UserPlus className="w-4 h-4" />
                          Créer l'accès Trader
                        </button>
                      )}
                      <button
                        onClick={() => updateCandidatureStatus(selectedCandidature.id, 'rejected')}
                        className="flex items-center gap-2 px-4 py-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition-colors"
                      >
                        <ThumbsDown className="w-4 h-4" />
                        Refuser
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                /* Liste des candidatures */
                <div className="glass-card rounded-xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-white/5">
                        <tr>
                          <th className="text-left px-6 py-4 text-sm font-medium text-white/50">Candidat</th>
                          <th className="text-left px-6 py-4 text-sm font-medium text-white/50 hidden md:table-cell">Expérience</th>
                          <th className="text-left px-6 py-4 text-sm font-medium text-white/50 hidden lg:table-cell">Marchés</th>
                          <th className="text-left px-6 py-4 text-sm font-medium text-white/50">Statut</th>
                          <th className="text-left px-6 py-4 text-sm font-medium text-white/50 hidden sm:table-cell">Date</th>
                          <th className="text-right px-6 py-4 text-sm font-medium text-white/50">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {candidatures.map(candidature => (
                          <tr key={candidature.id} className="hover:bg-white/5 transition-colors">
                            <td className="px-6 py-4">
                              <div>
                                <p className="text-white font-medium">{candidature.full_name}</p>
                                <p className="text-xs text-white/50">{candidature.email}</p>
                              </div>
                            </td>
                            <td className="px-6 py-4 hidden md:table-cell">
                              <span className="text-white">{candidature.trading_experience_years} ans</span>
                            </td>
                            <td className="px-6 py-4 hidden lg:table-cell">
                              <div className="flex flex-wrap gap-1 max-w-[200px]">
                                {candidature.markets_traded?.slice(0, 2).map((m, i) => (
                                  <span key={i} className="text-xs bg-white/10 text-white/60 px-2 py-0.5 rounded">
                                    {m}
                                  </span>
                                ))}
                                {candidature.markets_traded?.length > 2 && (
                                  <span className="text-xs text-white/40">+{candidature.markets_traded.length - 2}</span>
                                )}
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <span className={`text-xs px-2 py-1 rounded-full ${getCandidatureStatusStyle(candidature.status).color}`}>
                                {getCandidatureStatusStyle(candidature.status).label}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-white/50 text-sm hidden sm:table-cell">
                              {new Date(candidature.created_at).toLocaleDateString('fr-FR')}
                            </td>
                            <td className="px-6 py-4 text-right">
                              <button
                                onClick={() => {
                                  setSelectedCandidature(candidature)
                                  setCandidatureNotes(candidature.admin_notes || '')
                                }}
                                className="text-[#C5A052] hover:text-[#C5A052]/80 transition-colors"
                              >
                                <Eye className="w-5 h-5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                        {candidatures.length === 0 && (
                          <tr>
                            <td colSpan={6} className="px-6 py-12 text-center">
                              <UserPlus className="w-12 h-12 text-white/20 mx-auto mb-3" />
                              <p className="text-white/40">Aucune candidature pour le moment</p>
                              <button
                                onClick={loadCandidatures}
                                className="mt-3 text-[#C5A052] hover:underline text-sm"
                              >
                                Charger les candidatures
                              </button>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Section Validation KYC Traders */}
              <div className="mt-8">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                    <FileCheck className="w-5 h-5 text-[#C5A052]" />
                    Validation KYC Traders
                  </h2>
                  <button
                    onClick={loadTradersKycPending}
                    className="flex items-center gap-2 px-3 py-1.5 text-white/60 hover:text-white text-sm border border-white/10 rounded-lg transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Actualiser
                  </button>
                </div>

                {selectedTraderKyc ? (
                  /* Détail KYC d'un trader */
                  <div className="glass-card rounded-xl p-6">
                    <div className="flex items-center justify-between mb-6">
                      <button
                        onClick={() => {
                          setSelectedTraderKyc(null)
                          setTraderKycWorkflow(null)
                          setTraderKycDocs([])
                        }}
                        className="flex items-center gap-2 text-white/60 hover:text-white transition-colors"
                      >
                        <ChevronLeft className="w-4 h-4" />
                        Retour
                      </button>
                      <h3 className="text-white font-medium">{selectedTraderKyc.full_name || selectedTraderKyc.email}</h3>
                    </div>

                    {/* Statut du workflow */}
                    {traderKycWorkflow && (
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
                        <div className={`p-3 rounded-lg border ${
                          traderKycWorkflow.step_questionnaire === 'completed' 
                            ? 'bg-green-500/10 border-green-500/30' 
                            : 'bg-white/5 border-white/10'
                        }`}>
                          <p className="text-xs text-white/50">Questionnaire</p>
                          <p className={`font-medium ${
                            traderKycWorkflow.step_questionnaire === 'completed' ? 'text-green-400' : 'text-white/40'
                          }`}>
                            {traderKycWorkflow.step_questionnaire === 'completed' ? '✓ Complété' : 'En attente'}
                          </p>
                        </div>
                        <div className={`p-3 rounded-lg border ${
                          traderKycWorkflow.step_pacte === 'completed' 
                            ? 'bg-green-500/10 border-green-500/30' 
                            : 'bg-white/5 border-white/10'
                        }`}>
                          <p className="text-xs text-white/50">Pacte</p>
                          <p className={`font-medium ${
                            traderKycWorkflow.step_pacte === 'completed' ? 'text-green-400' : 'text-white/40'
                          }`}>
                            {traderKycWorkflow.step_pacte === 'completed' ? '✓ Signé' : 'En attente'}
                          </p>
                        </div>
                        <div className={`p-3 rounded-lg border ${
                          traderKycWorkflow.step_kyc === 'uploaded' || traderKycWorkflow.step_kyc === 'validated'
                            ? 'bg-green-500/10 border-green-500/30' 
                            : 'bg-white/5 border-white/10'
                        }`}>
                          <p className="text-xs text-white/50">Documents KYC</p>
                          <p className={`font-medium ${
                            traderKycWorkflow.step_kyc === 'validated' ? 'text-green-400' : 
                            traderKycWorkflow.step_kyc === 'uploaded' ? 'text-orange-400' : 'text-white/40'
                          }`}>
                            {traderKycWorkflow.step_kyc === 'validated' ? '✓ Validé' : 
                             traderKycWorkflow.step_kyc === 'uploaded' ? '⏳ À valider' : 'En attente'}
                          </p>
                        </div>
                        <div className={`p-3 rounded-lg border ${
                          traderKycWorkflow.step_final === 'approved' 
                            ? 'bg-green-500/10 border-green-500/30' 
                            : 'bg-white/5 border-white/10'
                        }`}>
                          <p className="text-xs text-white/50">Statut Final</p>
                          <p className={`font-medium ${
                            traderKycWorkflow.step_final === 'approved' ? 'text-green-400' : 'text-white/40'
                          }`}>
                            {traderKycWorkflow.step_final === 'approved' ? '✓ Approuvé' : 'En attente'}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Documents KYC */}
                    <div className="mb-6">
                      <h4 className="text-white font-medium mb-3">Documents soumis</h4>
                      {traderKycDocs.length > 0 ? (
                        <div className="grid md:grid-cols-3 gap-3">
                          {traderKycDocs.map(doc => (
                            <div key={doc.id} className="p-3 bg-white/5 rounded-lg border border-white/10">
                              <div className="flex items-center gap-2 mb-2">
                                <FileText className="w-4 h-4 text-[#C5A052]" />
                                <span className="text-white text-sm font-medium">
                                  {doc.document_type === 'identity_card' ? 'Pièce d\'identité' :
                                   doc.document_type === 'proof_of_address' ? 'Justificatif domicile' : 
                                   doc.document_type === 'rib' ? 'RIB' : 'Autre'}
                                </span>
                              </div>
                              <p className="text-xs text-white/50 truncate">{doc.file_name}</p>
                              <span className={`text-xs px-2 py-0.5 rounded mt-2 inline-block ${
                                doc.status === 'approved' ? 'bg-green-500/20 text-green-400' :
                                doc.status === 'pending' ? 'bg-orange-500/20 text-orange-400' :
                                'bg-red-500/20 text-red-400'
                              }`}>
                                {doc.status === 'approved' ? 'Approuvé' :
                                 doc.status === 'pending' ? 'En attente' : 'Rejeté'}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-white/40 text-sm">Aucun document soumis</p>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3">
                      <button
                        onClick={() => validateTraderKyc(selectedTraderKyc.id)}
                        className="flex items-center gap-2 px-4 py-2 bg-green-500/20 text-green-400 rounded-lg hover:bg-green-500/30 transition-colors"
                      >
                        <CheckCircle className="w-4 h-4" />
                        Valider le KYC
                      </button>
                      <button
                        className="flex items-center gap-2 px-4 py-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition-colors"
                      >
                        <XCircle className="w-4 h-4" />
                        Refuser
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Liste des traders en attente */
                  <div className="glass-card rounded-xl overflow-hidden">
                    {tradersKycPending.length > 0 ? (
                      <div className="divide-y divide-white/5">
                        {tradersKycPending.map(trader => {
                          const workflow = (trader as any).onboarding_workflow?.[0]
                          return (
                            <div
                              key={trader.id}
                              onClick={() => loadTraderKycDetails(trader)}
                              className="p-4 flex items-center justify-between hover:bg-white/5 cursor-pointer transition-colors"
                            >
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-[#C5A052]/20 flex items-center justify-center">
                                  <User className="w-5 h-5 text-[#C5A052]" />
                                </div>
                                <div>
                                  <p className="text-white font-medium">{trader.full_name || trader.email}</p>
                                  <p className="text-xs text-white/50">{trader.email}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className={`text-xs px-2 py-1 rounded-full ${
                                  workflow?.step_kyc === 'uploaded' 
                                    ? 'bg-orange-500/20 text-orange-400' 
                                    : 'bg-white/10 text-white/50'
                                }`}>
                                  {workflow?.step_kyc === 'uploaded' ? 'KYC à valider' : 'En cours'}
                                </span>
                                <ChevronRight className="w-4 h-4 text-white/30" />
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    ) : (
                      <div className="p-8 text-center">
                        <CheckCircle className="w-12 h-12 text-green-400/30 mx-auto mb-3" />
                        <p className="text-white/40">Aucun trader en attente de validation KYC</p>
                        <button
                          onClick={loadTradersKycPending}
                          className="mt-3 text-[#C5A052] hover:underline text-sm"
                        >
                          Actualiser
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Traders Tab - Trading Dashboard Pro */}
          {activeTab === 'traders' && (
            <TradingDashboardPro />
          )}

          {/* Security Tab */}
          {activeTab === 'security' && (
            <div>
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h1 className="text-2xl font-light text-white mb-2">Sécurité</h1>
                  <p className="text-white/50">Paramètres de sécurité de votre compte administrateur</p>
                </div>
              </div>

              <div className="max-w-2xl">
                <SecuritySettings />
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Modal Nouvel Utilisateur */}
      {showNewUserModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setShowNewUserModal(false)}
          />
          <div className="relative bg-[#0a0a0a] border border-white/10 rounded-xl w-full max-w-md p-6 shadow-2xl">
            <h2 className="text-xl font-semibold text-white mb-6">Nouvel Utilisateur</h2>
            
            {userError && (
              <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-400" />
                <p className="text-red-400 text-sm">{userError}</p>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-sm text-white/70 mb-1">Email *</label>
                <input
                  type="email"
                  value={newUserForm.email}
                  onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-lg py-2.5 px-4 text-white placeholder:text-white/30 focus:outline-none focus:border-[#C5A052]/50"
                  placeholder="email@exemple.com"
                />
              </div>

              <div>
                <label className="block text-sm text-white/70 mb-1">Mot de passe *</label>
                <input
                  type="password"
                  value={newUserForm.password}
                  onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-lg py-2.5 px-4 text-white placeholder:text-white/30 focus:outline-none focus:border-[#C5A052]/50"
                  placeholder="Minimum 6 caractères"
                />
              </div>

              <div>
                <label className="block text-sm text-white/70 mb-1">Nom complet</label>
                <input
                  type="text"
                  value={newUserForm.full_name}
                  onChange={(e) => setNewUserForm({ ...newUserForm, full_name: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-lg py-2.5 px-4 text-white placeholder:text-white/30 focus:outline-none focus:border-[#C5A052]/50"
                  placeholder="Jean Dupont"
                />
              </div>

              <div>
                <label className="block text-sm text-white/70 mb-1">Rôle</label>
                <select
                  value={newUserForm.role}
                  onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value as Profile['role'] })}
                  className="w-full bg-white/5 border border-white/10 rounded-lg py-2.5 px-4 text-white focus:outline-none focus:border-[#C5A052]/50"
                >
                  <option value="actionnaire">Actionnaire</option>
                  <option value="trader">Trader</option>
                  <option value="admin">Admin</option>
                  <option value="super_admin">Super Admin</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-white/70 mb-1">Investissement (€)</label>
                  <input
                    type="number"
                    value={newUserForm.investment_amount}
                    onChange={(e) => setNewUserForm({ ...newUserForm, investment_amount: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg py-2.5 px-4 text-white placeholder:text-white/30 focus:outline-none focus:border-[#C5A052]/50"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="block text-sm text-white/70 mb-1">Parts (%)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={newUserForm.shares_percentage}
                    onChange={(e) => setNewUserForm({ ...newUserForm, shares_percentage: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg py-2.5 px-4 text-white placeholder:text-white/30 focus:outline-none focus:border-[#C5A052]/50"
                    placeholder="0"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowNewUserModal(false)}
                className="flex-1 px-4 py-2.5 bg-white/5 text-white rounded-lg hover:bg-white/10 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={createNewUser}
                disabled={creatingUser}
                className="flex-1 px-4 py-2.5 bg-[#C5A052] text-black font-semibold rounded-lg hover:bg-[#C5A052]/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {creatingUser ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Création...
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    Créer
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Édition Utilisateur */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setEditingUser(null)}
          />
          <div className="relative bg-[#0a0a0a] border border-white/10 rounded-xl w-full max-w-md p-6 shadow-2xl">
            <h2 className="text-xl font-semibold text-white mb-2">Modifier l&apos;utilisateur</h2>
            <p className="text-white/50 text-sm mb-6">{editingUser.email}</p>
            
            {userError && (
              <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-400" />
                <p className="text-red-400 text-sm">{userError}</p>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-sm text-white/70 mb-1">Nom complet</label>
                <input
                  type="text"
                  value={editUserForm.full_name}
                  onChange={(e) => setEditUserForm({ ...editUserForm, full_name: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-lg py-2.5 px-4 text-white placeholder:text-white/30 focus:outline-none focus:border-[#C5A052]/50"
                  placeholder="Jean Dupont"
                />
              </div>

              <div>
                <label className="block text-sm text-white/70 mb-1">Téléphone</label>
                <input
                  type="tel"
                  value={editUserForm.phone}
                  onChange={(e) => setEditUserForm({ ...editUserForm, phone: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-lg py-2.5 px-4 text-white placeholder:text-white/30 focus:outline-none focus:border-[#C5A052]/50"
                  placeholder="+33 6 12 34 56 78"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-white/70 mb-1">Investissement (€)</label>
                  <input
                    type="number"
                    value={editUserForm.investment_amount}
                    onChange={(e) => setEditUserForm({ ...editUserForm, investment_amount: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg py-2.5 px-4 text-white placeholder:text-white/30 focus:outline-none focus:border-[#C5A052]/50"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="block text-sm text-white/70 mb-1">Parts (%)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editUserForm.shares_percentage}
                    onChange={(e) => setEditUserForm({ ...editUserForm, shares_percentage: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg py-2.5 px-4 text-white placeholder:text-white/30 focus:outline-none focus:border-[#C5A052]/50"
                    placeholder="0"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm text-white/70 mb-1">Notes</label>
                <textarea
                  value={editUserForm.notes}
                  onChange={(e) => setEditUserForm({ ...editUserForm, notes: e.target.value })}
                  rows={3}
                  className="w-full bg-white/5 border border-white/10 rounded-lg py-2.5 px-4 text-white placeholder:text-white/30 focus:outline-none focus:border-[#C5A052]/50 resize-none"
                  placeholder="Notes internes..."
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setEditingUser(null)}
                className="flex-1 px-4 py-2.5 bg-white/5 text-white rounded-lg hover:bg-white/10 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={saveUserEdit}
                disabled={savingUser}
                className="flex-1 px-4 py-2.5 bg-[#C5A052] text-black font-semibold rounded-lg hover:bg-[#C5A052]/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {savingUser ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Sauvegarde...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    Sauvegarder
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

