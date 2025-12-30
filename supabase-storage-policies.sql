-- ================================================================
-- HAROL - Configuration Storage Bucket KYC Documents
-- ================================================================
-- À exécuter dans Supabase SQL Editor
-- ================================================================

-- 1. Créer le bucket (si pas déjà fait via l'interface)
-- Note: Si le bucket existe déjà, cette commande sera ignorée
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'kyc-documents',
  'kyc-documents',
  false,
  10485760, -- 10MB max
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO NOTHING;

-- 2. Supprimer les anciennes policies si elles existent
DROP POLICY IF EXISTS "Users upload own docs" ON storage.objects;
DROP POLICY IF EXISTS "Read own docs or admin" ON storage.objects;
DROP POLICY IF EXISTS "Admin upload docs for users" ON storage.objects;
DROP POLICY IF EXISTS "Admin delete docs" ON storage.objects;

-- 3. Policy pour permettre aux utilisateurs d'uploader leurs propres documents
CREATE POLICY "Users upload own docs"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'kyc-documents' 
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- 4. Policy pour permettre la lecture (propriétaire ou admin)
CREATE POLICY "Read own docs or admin"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'kyc-documents' 
  AND (
    (storage.foldername(name))[1] = auth.uid()::text 
    OR public.get_user_role() IN ('super_admin', 'admin')
  )
);

-- 5. Policy pour permettre aux admins d'uploader des documents pour les utilisateurs
CREATE POLICY "Admin upload docs for users"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'kyc-documents' 
  AND public.get_user_role() IN ('super_admin', 'admin')
);

-- 6. Policy pour permettre aux admins de supprimer des documents
CREATE POLICY "Admin delete docs"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'kyc-documents' 
  AND public.get_user_role() IN ('super_admin', 'admin')
);

-- ================================================================
-- Vérification que la fonction get_user_role existe
-- ================================================================
-- Si cette fonction n'existe pas, créez-la :

CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS TEXT AS $$
DECLARE
  user_role TEXT;
BEGIN
  SELECT role INTO user_role
  FROM public.profiles
  WHERE id = auth.uid();
  
  RETURN COALESCE(user_role, 'actionnaire');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- ================================================================
-- FIN - Exécuter ce script dans Supabase SQL Editor
-- ================================================================






