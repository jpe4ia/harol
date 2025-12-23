-- ========================================
-- HAROL - Ajout du rôle Trader
-- ========================================
-- Ce script ajoute le rôle 'trader' à la contrainte de la table profiles

-- 1. Supprimer l'ancienne contrainte
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_role_check;

-- 2. Recréer la contrainte avec le rôle trader
ALTER TABLE profiles ADD CONSTRAINT profiles_role_check 
  CHECK (role IN ('super_admin', 'admin', 'actionnaire', 'trader'));

-- Vérification
SELECT constraint_name, check_clause 
FROM information_schema.check_constraints 
WHERE constraint_name = 'profiles_role_check';

-- ========================================
-- FIN DU SCRIPT
-- ========================================

