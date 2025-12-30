-- =====================================================
-- HAROL - KYC (Know Your Customer) Schema
-- À exécuter dans Supabase SQL Editor
-- =====================================================

-- Table pour les signatures KYC
CREATE TABLE IF NOT EXISTS kyc_signatures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL, -- Nom saisi par l'utilisateur
  signature_date DATE NOT NULL, -- Doit être la date du jour
  signature_location TEXT NOT NULL, -- Lieu de signature
  ip_address TEXT, -- IP pour traçabilité
  user_agent TEXT, -- Navigateur pour traçabilité
  signed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  document_version TEXT DEFAULT '1.0', -- Version du KYC signé
  UNIQUE(user_id) -- Un seul KYC par utilisateur
);

-- Types de documents KYC
CREATE TYPE kyc_document_type AS ENUM (
  'identity_card', -- Pièce d'identité
  'proof_of_address', -- Justificatif de domicile
  'rib', -- RIB bancaire
  'other' -- Autre document
);

-- Statuts de validation des documents
CREATE TYPE kyc_document_status AS ENUM (
  'pending', -- En attente de validation
  'approved', -- Validé
  'rejected', -- Rejeté
  'expired' -- Expiré
);

-- Table pour les documents KYC uploadés
CREATE TABLE IF NOT EXISTS kyc_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  document_type kyc_document_type NOT NULL,
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL, -- Chemin dans Supabase Storage
  file_size INTEGER, -- Taille en bytes
  mime_type TEXT,
  status kyc_document_status DEFAULT 'pending',
  uploaded_by UUID REFERENCES profiles(id), -- Qui a uploadé (user ou admin)
  reviewed_by UUID REFERENCES profiles(id), -- Admin qui a validé/rejeté
  reviewed_at TIMESTAMP WITH TIME ZONE,
  rejection_reason TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Ajouter le statut KYC au profil
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS kyc_status TEXT DEFAULT 'pending' 
CHECK (kyc_status IN ('pending', 'documents_uploaded', 'under_review', 'approved', 'rejected'));

ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS kyc_completed_at TIMESTAMP WITH TIME ZONE;

ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS kyc_approved_by UUID REFERENCES profiles(id);

-- Index
CREATE INDEX IF NOT EXISTS idx_kyc_signatures_user_id ON kyc_signatures(user_id);
CREATE INDEX IF NOT EXISTS idx_kyc_documents_user_id ON kyc_documents(user_id);
CREATE INDEX IF NOT EXISTS idx_kyc_documents_status ON kyc_documents(status);
CREATE INDEX IF NOT EXISTS idx_profiles_kyc_status ON profiles(kyc_status);

-- RLS pour kyc_signatures
ALTER TABLE kyc_signatures ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own signature" ON kyc_signatures
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can insert own signature" ON kyc_signatures
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Admins can view all signatures" ON kyc_signatures
  FOR SELECT USING (public.get_user_role() IN ('super_admin', 'admin'));

-- RLS pour kyc_documents
ALTER TABLE kyc_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own documents" ON kyc_documents
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can upload own documents" ON kyc_documents
  FOR INSERT WITH CHECK (user_id = auth.uid() AND uploaded_by = auth.uid());

CREATE POLICY "Admins can view all documents" ON kyc_documents
  FOR SELECT USING (public.get_user_role() IN ('super_admin', 'admin'));

CREATE POLICY "Admins can manage documents" ON kyc_documents
  FOR ALL USING (public.get_user_role() IN ('super_admin', 'admin'));

-- Trigger pour updated_at
CREATE TRIGGER update_kyc_documents_updated_at 
  BEFORE UPDATE ON kyc_documents
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =====================================================
-- STORAGE BUCKET (à créer manuellement dans Supabase)
-- =====================================================
-- 1. Allez dans Storage
-- 2. Créez un bucket "kyc-documents"
-- 3. Réglez-le en PRIVATE (pas public)
-- 4. Ajoutez ces policies :

-- Policy pour upload (users peuvent uploader dans leur dossier)
-- CREATE POLICY "Users can upload own documents"
-- ON storage.objects FOR INSERT
-- WITH CHECK (
--   bucket_id = 'kyc-documents' AND
--   (storage.foldername(name))[1] = auth.uid()::text
-- );

-- Policy pour lecture (users peuvent lire leurs docs, admins tous)
-- CREATE POLICY "Users can read own documents"
-- ON storage.objects FOR SELECT
-- USING (
--   bucket_id = 'kyc-documents' AND
--   (
--     (storage.foldername(name))[1] = auth.uid()::text OR
--     public.get_user_role() IN ('super_admin', 'admin')
--   )
-- );






