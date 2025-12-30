-- ================================================================
-- HAROL - Mise à jour de la colonne status des profiles
-- ================================================================
-- À exécuter dans Supabase SQL Editor
-- ================================================================

-- Vérifier si la colonne status existe, sinon la créer
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'status'
  ) THEN
    ALTER TABLE profiles ADD COLUMN status TEXT DEFAULT 'active';
  END IF;
END $$;

-- Supprimer l'ancienne contrainte si elle existe
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_status_check;

-- Ajouter la nouvelle contrainte avec les valeurs étendues
ALTER TABLE profiles 
ADD CONSTRAINT profiles_status_check 
CHECK (status IN ('active', 'inactive', 'pending', 'suspended', 'archived'));

-- S'assurer que tous les utilisateurs existants ont un statut
UPDATE profiles SET status = 'active' WHERE status IS NULL;

-- Vérifier le résultat
SELECT id, email, full_name, role, status FROM profiles;






