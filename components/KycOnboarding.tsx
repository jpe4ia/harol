'use client'

import { useState, useRef, useEffect } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { 
  FileText, 
  Upload, 
  CheckCircle, 
  AlertCircle, 
  X, 
  CreditCard,
  Home,
  User,
  Loader2,
  ChevronRight,
  ChevronLeft,
  FileCheck,
  LogOut
} from 'lucide-react'
import { createClient, Profile, KycDocumentType, KycDocument } from '@/lib/supabase'

interface KycOnboardingProps {
  profile: Profile
  onComplete: () => void
}

interface UploadedDoc {
  type: KycDocumentType
  file: File | null
  uploaded: boolean
  uploading: boolean
  error: string | null
}

const DOCUMENT_LABELS: Record<KycDocumentType, { label: string; description: string; icon: React.ReactNode }> = {
  identity_card: { 
    label: 'Pièce d\'identité', 
    description: 'CNI, passeport ou permis de conduire en cours de validité',
    icon: <User className="w-6 h-6" />
  },
  proof_of_address: { 
    label: 'Justificatif de domicile', 
    description: 'Facture de moins de 3 mois (électricité, gaz, internet, etc.)',
    icon: <Home className="w-6 h-6" />
  },
  rib: { 
    label: 'RIB bancaire', 
    description: 'Relevé d\'identité bancaire au nom de l\'actionnaire',
    icon: <CreditCard className="w-6 h-6" />
  },
  other: { label: 'Autre', description: '', icon: <FileText className="w-6 h-6" /> }
}

export default function KycOnboarding({ profile, onComplete }: KycOnboardingProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [step, setStep] = useState(1)
  const [signatureName, setSignatureName] = useState(profile.full_name || '')
  const [signatureLocation, setSignatureLocation] = useState('')
  const [signing, setSigning] = useState(false)
  const [signatureError, setSignatureError] = useState<string | null>(null)
  const [signatureComplete, setSignatureComplete] = useState(false)
  
  const [documents, setDocuments] = useState<Record<KycDocumentType, UploadedDoc>>({
    identity_card: { type: 'identity_card', file: null, uploaded: false, uploading: false, error: null },
    proof_of_address: { type: 'proof_of_address', file: null, uploaded: false, uploading: false, error: null },
    rib: { type: 'rib', file: null, uploaded: false, uploading: false, error: null },
    other: { type: 'other', file: null, uploaded: false, uploading: false, error: null }
  })
  
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({})

  // Vérifier l'état KYC existant au chargement
  useEffect(() => {
    checkExistingKycStatus()
  }, [])

  const checkExistingKycStatus = async () => {
    const supabase = createClient()

    // Vérifier si signature existe déjà
    const { data: signature } = await supabase
      .from('kyc_signatures')
      .select('*')
      .eq('user_id', profile.id)
      .single()

    if (signature) {
      setSignatureComplete(true)
      setStep(2)
    }

    // Charger les documents existants
    const { data: existingDocs } = await supabase
      .from('kyc_documents')
      .select('*')
      .eq('user_id', profile.id)

    if (existingDocs && existingDocs.length > 0) {
      const updatedDocs = { ...documents }
      existingDocs.forEach((doc: KycDocument) => {
        if (updatedDocs[doc.document_type]) {
          updatedDocs[doc.document_type] = {
            ...updatedDocs[doc.document_type],
            uploaded: true
          }
        }
      })
      setDocuments(updatedDocs)
    }

    setLoading(false)
  }

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
  }

  const handleSignKyc = async () => {
    if (!signatureName.trim()) {
      setSignatureError('Veuillez saisir votre nom complet')
      return
    }
    if (!signatureLocation.trim()) {
      setSignatureError('Veuillez saisir le lieu de signature')
      return
    }

    setSigning(true)
    setSignatureError(null)

    try {
      const supabase = createClient()
      const today = new Date().toISOString().split('T')[0]

      // Utiliser upsert pour éviter les erreurs si déjà signé
      const { error } = await supabase
        .from('kyc_signatures')
        .upsert({
          user_id: profile.id,
          full_name: signatureName.trim(),
          signature_date: today,
          signature_location: signatureLocation.trim(),
          ip_address: null,
          user_agent: navigator.userAgent,
          document_version: '1.0'
        }, {
          onConflict: 'user_id'
        })

      if (error) throw error

      setSignatureComplete(true)
      setStep(2)
    } catch (error) {
      setSignatureError(error instanceof Error ? error.message : 'Erreur lors de la signature')
    } finally {
      setSigning(false)
    }
  }

  const handleFileSelect = (type: KycDocumentType, file: File | null) => {
    if (!file) return
    
    // Vérifier le type de fichier
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
    if (!allowedTypes.includes(file.type)) {
      setDocuments(prev => ({
        ...prev,
        [type]: { ...prev[type], error: 'Format non supporté. Utilisez PDF, JPG, PNG ou WebP.' }
      }))
      return
    }

    // Vérifier la taille (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      setDocuments(prev => ({
        ...prev,
        [type]: { ...prev[type], error: 'Fichier trop volumineux. Maximum 10 Mo.' }
      }))
      return
    }

    setDocuments(prev => ({
      ...prev,
      [type]: { ...prev[type], file, error: null }
    }))
  }

  const uploadDocument = async (type: KycDocumentType) => {
    const doc = documents[type]
    if (!doc.file) return

    setDocuments(prev => ({
      ...prev,
      [type]: { ...prev[type], uploading: true, error: null }
    }))

    try {
      const supabase = createClient()
      const fileExt = doc.file.name.split('.').pop()
      const fileName = `${type}_${Date.now()}.${fileExt}`
      const filePath = `${profile.id}/${fileName}`

      // Upload vers Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from('kyc-documents')
        .upload(filePath, doc.file)

      if (uploadError) throw uploadError

      // Enregistrer dans la base de données
      const { error: dbError } = await supabase
        .from('kyc_documents')
        .insert({
          user_id: profile.id,
          document_type: type,
          file_name: doc.file.name,
          file_path: filePath,
          file_size: doc.file.size,
          mime_type: doc.file.type,
          uploaded_by: profile.id,
          status: 'pending'
        })

      if (dbError) throw dbError

      setDocuments(prev => ({
        ...prev,
        [type]: { ...prev[type], uploaded: true, uploading: false }
      }))
    } catch (error) {
      setDocuments(prev => ({
        ...prev,
        [type]: { ...prev[type], uploading: false, error: error instanceof Error ? error.message : 'Erreur upload' }
      }))
    }
  }

  const uploadAllDocuments = async () => {
    const requiredDocs: KycDocumentType[] = ['identity_card', 'proof_of_address', 'rib']
    
    for (const type of requiredDocs) {
      if (documents[type].file && !documents[type].uploaded) {
        await uploadDocument(type)
      }
    }
  }

  const handleComplete = async () => {
    // Uploader tous les documents
    await uploadAllDocuments()

    // Vérifier que tout est uploadé
    const requiredDocs: KycDocumentType[] = ['identity_card', 'proof_of_address', 'rib']
    const allUploaded = requiredDocs.every(type => documents[type].uploaded)

    if (!allUploaded) {
      return
    }

    const supabase = createClient()

    // Mettre à jour le statut KYC du profil
    await supabase
      .from('profiles')
      .update({ kyc_status: 'documents_uploaded' })
      .eq('id', profile.id)

    // Mettre à jour le workflow - étape KYC uploadée
    await supabase
      .from('onboarding_workflow')
      .update({ 
        step_kyc: 'uploaded',
        kyc_completed_at: new Date().toISOString()
      })
      .eq('user_id', profile.id)

    onComplete()
  }

  const requiredDocs: KycDocumentType[] = ['identity_card', 'proof_of_address', 'rib']
  const allDocsReady = requiredDocs.every(type => documents[type].file || documents[type].uploaded)
  const allDocsUploaded = requiredDocs.every(type => documents[type].uploaded)
  const anyUploading = requiredDocs.some(type => documents[type].uploading)

  // Écran de chargement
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

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-3 sm:p-4 safe-top safe-bottom">
      <div className="w-full max-w-2xl mobile-container">
        {/* Header avec bouton déconnexion */}
        <div className="flex justify-end mb-3 sm:mb-4">
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-3 py-2 text-white/50 hover:text-white hover:bg-white/10 rounded-lg transition-colors text-xs sm:text-sm touch-target"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden xs:inline">Déconnexion</span>
          </button>
        </div>

        <div className="text-center mb-5 sm:mb-8">
          <Image
            src="/logo.png"
            alt="HAROL"
            width={160}
            height={53}
            className="mx-auto mb-4 sm:mb-6 w-[140px] sm:w-[200px] h-auto"
          />
          <h1 className="text-xl sm:text-2xl font-serif text-white mb-2">
            Documents KYC
          </h1>
          <p className="text-white/50 text-sm sm:text-base px-2">
            Étape finale - Vérification d&apos;identité
          </p>
        </div>

        {/* Progress - Mobile optimized */}
        <div className="flex items-center justify-center gap-3 sm:gap-4 mb-5 sm:mb-8 px-2">
          <div className={`flex items-center gap-1.5 sm:gap-2 ${step >= 1 ? 'text-[#C5A052]' : 'text-white/30'}`}>
            <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-sm font-medium ${
              step > 1 || signatureComplete ? 'bg-green-500 text-white' : step === 1 ? 'bg-[#C5A052] text-black' : 'bg-white/10'
            }`}>
              {step > 1 || signatureComplete ? <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5" /> : '1'}
            </div>
            <span className="text-xs sm:text-sm">Signature</span>
          </div>
          <div className="w-8 sm:w-12 h-[2px] bg-white/10" />
          <div className={`flex items-center gap-1.5 sm:gap-2 ${step >= 2 ? 'text-[#C5A052]' : 'text-white/30'}`}>
            <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-sm font-medium ${
              allDocsUploaded ? 'bg-green-500 text-white' : step === 2 ? 'bg-[#C5A052] text-black' : 'bg-white/10'
            }`}>
              {allDocsUploaded ? <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5" /> : '2'}
            </div>
            <span className="text-xs sm:text-sm">Documents</span>
          </div>
        </div>

        {/* Step 1: KYC Signature */}
        {step === 1 && (
          <div className="glass-card rounded-xl sm:rounded-2xl p-4 sm:p-6">
            <div className="flex items-center gap-2.5 sm:gap-3 mb-4 sm:mb-6">
              <FileText className="w-5 h-5 sm:w-6 sm:h-6 text-[#C5A052]" />
              <h2 className="text-lg sm:text-xl font-semibold text-white">Attestation KYC</h2>
            </div>

            {/* KYC Document Content */}
            <div className="bg-white/5 rounded-xl p-4 sm:p-6 mb-4 sm:mb-6 max-h-48 sm:max-h-64 overflow-y-auto text-xs sm:text-sm text-white/70 leading-relaxed">
              <h3 className="text-white font-semibold mb-4">ATTESTATION D&apos;ACTIONNAIRE - HAROL</h3>
              
              <p className="mb-3">
                Je soussigné(e), déclare par la présente vouloir devenir actionnaire de la société HAROL, 
                société de trading pour compte propre.
              </p>
              
              <p className="mb-3">
                Je certifie sur l&apos;honneur :
              </p>
              
              <ul className="list-disc list-inside mb-3 space-y-1">
                <li>Être majeur(e) et capable juridiquement</li>
                <li>Agir en mon nom propre et non pour le compte d&apos;un tiers</li>
                <li>Que les fonds investis sont d&apos;origine licite</li>
                <li>Avoir pris connaissance des risques liés à l&apos;investissement</li>
                <li>Que les informations fournies sont exactes et complètes</li>
              </ul>

              <p className="mb-3">
                Je reconnais avoir été informé(e) que :
              </p>

              <ul className="list-disc list-inside mb-3 space-y-1">
                <li>L&apos;investissement dans une société de trading comporte des risques</li>
                <li>Les performances passées ne préjugent pas des performances futures</li>
                <li>Le capital investi n&apos;est pas garanti</li>
                <li>HAROL ne trade pas les cryptomonnaies</li>
              </ul>

              <p className="mb-3">
                Je m&apos;engage à fournir les documents justificatifs requis (pièce d&apos;identité, 
                justificatif de domicile, RIB) et à informer HAROL de tout changement de situation.
              </p>

              <p className="text-white/50 text-xs mt-4">
                Document KYC HAROL - Version 1.0 - Conformité réglementaire
              </p>
            </div>

            {/* Signature Form */}
            <div className="space-y-4">
              {signatureError && (
                <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
                  <AlertCircle className="w-4 h-4 text-red-400" />
                  <p className="text-red-400 text-sm">{signatureError}</p>
                </div>
              )}

              <div>
                <label className="block text-sm text-white/70 mb-1">Nom complet *</label>
                <input
                  type="text"
                  value={signatureName}
                  onChange={(e) => setSignatureName(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg py-2.5 px-4 text-white focus:outline-none focus:border-[#C5A052]/50"
                  placeholder="Votre nom tel qu'il apparaît sur votre pièce d'identité"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-white/70 mb-1">Date *</label>
                  <input
                    type="text"
                    value={new Date().toLocaleDateString('fr-FR')}
                    disabled
                    className="w-full bg-white/5 border border-white/10 rounded-lg py-2.5 px-4 text-white/50 cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-sm text-white/70 mb-1">Lieu *</label>
                  <input
                    type="text"
                    value={signatureLocation}
                    onChange={(e) => setSignatureLocation(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-lg py-2.5 px-4 text-white focus:outline-none focus:border-[#C5A052]/50"
                    placeholder="Ville de signature"
                  />
                </div>
              </div>

              <button
                onClick={handleSignKyc}
                disabled={signing}
                className="w-full mt-4 px-6 py-3 bg-[#C5A052] text-black font-semibold rounded-lg hover:bg-[#C5A052]/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {signing ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Signature en cours...
                  </>
                ) : (
                  <>
                    <FileCheck className="w-5 h-5" />
                    Je signe et j&apos;accepte
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Documents Upload */}
        {step === 2 && (
          <div className="glass-card rounded-xl sm:rounded-2xl p-4 sm:p-6">
            <div className="flex items-center gap-2.5 sm:gap-3 mb-4 sm:mb-6">
              <Upload className="w-5 h-5 sm:w-6 sm:h-6 text-[#C5A052]" />
              <h2 className="text-lg sm:text-xl font-semibold text-white">Documents</h2>
            </div>

            <p className="text-white/50 text-xs sm:text-sm mb-4 sm:mb-6">
              Formats acceptés : PDF, JPG, PNG (max 10 Mo)
            </p>

            <div className="space-y-3 sm:space-y-4">
              {requiredDocs.map((type) => {
                const doc = documents[type]
                const info = DOCUMENT_LABELS[type]
                
                return (
                  <div 
                    key={type}
                    className={`p-3 sm:p-4 rounded-xl border transition-all ${
                      doc.uploaded 
                        ? 'bg-green-500/10 border-green-500/30' 
                        : doc.error 
                        ? 'bg-red-500/10 border-red-500/30'
                        : 'bg-white/5 border-white/10'
                    }`}
                  >
                    <div className="flex items-start gap-3 sm:gap-4">
                      <div className={`p-2 rounded-lg flex-shrink-0 ${
                        doc.uploaded ? 'bg-green-500/20 text-green-400' : 'bg-white/10 text-white/50'
                      }`}>
                        <div className="w-5 h-5 sm:w-6 sm:h-6">{info.icon}</div>
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5 sm:mb-1">
                          <h3 className="text-white font-medium text-sm sm:text-base">{info.label}</h3>
                          {doc.uploaded && <CheckCircle className="w-4 h-4 text-green-400 flex-shrink-0" />}
                        </div>
                        <p className="text-white/50 text-xs sm:text-sm line-clamp-2">{info.description}</p>
                        
                        {doc.file && !doc.uploaded && (
                          <div className="flex items-center gap-2 mt-2 text-xs sm:text-sm text-[#C5A052]">
                            <FileText className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" />
                            <span className="truncate max-w-[120px] sm:max-w-none">{doc.file.name}</span>
                            <button
                              onClick={() => setDocuments(prev => ({
                                ...prev,
                                [type]: { ...prev[type], file: null }
                              }))}
                              className="p-1 hover:bg-white/10 rounded touch-target"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        )}

                        {doc.error && (
                          <p className="text-red-400 text-xs sm:text-sm mt-2">{doc.error}</p>
                        )}
                      </div>

                      {!doc.uploaded && (
                        <div className="flex-shrink-0">
                          <input
                            ref={el => { fileInputRefs.current[type] = el }}
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png,.webp"
                            className="hidden"
                            onChange={(e) => handleFileSelect(type, e.target.files?.[0] || null)}
                          />
                          <button
                            onClick={() => fileInputRefs.current[type]?.click()}
                            disabled={doc.uploading}
                            className="px-3 sm:px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20 active:scale-95 transition-all text-xs sm:text-sm flex items-center gap-1.5 sm:gap-2 touch-target"
                          >
                            {doc.uploading ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Upload className="w-4 h-4" />
                            )}
                            <span className="hidden xs:inline">{doc.file ? 'Changer' : 'Choisir'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Navigation buttons - Sticky on mobile */}
            <div className="sticky bottom-0 left-0 right-0 bg-[#0a0a0a]/95 backdrop-blur-sm pt-4 -mx-4 px-4 sm:relative sm:bg-transparent sm:backdrop-blur-none sm:pt-0 sm:mx-0 sm:px-0 mt-4 sm:mt-6 border-t border-white/5 sm:border-0 pb-2 sm:pb-0">
              <div className="flex gap-2 sm:gap-3">
                <button
                  onClick={() => setStep(1)}
                  className="flex-1 sm:flex-none px-4 sm:px-6 py-3 bg-white/5 text-white rounded-xl sm:rounded-lg hover:bg-white/10 active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 sm:gap-2 text-sm"
                >
                  <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span className="hidden sm:inline">Retour</span>
                </button>
                <button
                  onClick={handleComplete}
                  disabled={!allDocsReady || anyUploading}
                  className="flex-[2] sm:flex-1 px-4 sm:px-6 py-3 bg-[#C5A052] text-black font-semibold rounded-xl sm:rounded-lg hover:bg-[#C5A052]/90 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-1.5 sm:gap-2 text-sm"
                >
                  {anyUploading ? (
                    <>
                      <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />
                      <span className="hidden sm:inline">Upload...</span>
                    </>
                  ) : (
                    <>
                      Terminer
                      <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

