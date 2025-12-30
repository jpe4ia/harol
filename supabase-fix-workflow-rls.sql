-- ================================================================
-- FIX: Ajouter la politique RLS manquante pour onboarding_workflow
-- À exécuter dans Supabase SQL Editor
-- ================================================================

-- Permettre aux utilisateurs de mettre à jour leur propre workflow
CREATE POLICY "Users update own workflow"
ON onboarding_workflow FOR UPDATE
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- Vérifier que le trigger de création automatique du workflow existe
-- Si les workflows ne sont pas créés automatiquement, le recréer
DROP TRIGGER IF EXISTS on_profile_created_workflow ON profiles;

CREATE OR REPLACE FUNCTION create_onboarding_workflow()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO onboarding_workflow (
    user_id,
    step_questionnaire,
    step_pacte,
    step_kyc,
    step_final
  )
  VALUES (
    NEW.id,
    'pending',
    'pending',
    'pending',
    'pending'
  )
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_profile_created_workflow
  AFTER INSERT ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION create_onboarding_workflow();

-- ================================================================
-- Créer les workflows manquants pour les utilisateurs existants
-- ================================================================
INSERT INTO onboarding_workflow (user_id, step_questionnaire, step_pacte, step_kyc, step_final)
SELECT p.id, 'pending', 'pending', 'pending', 'pending'
FROM profiles p
LEFT JOIN onboarding_workflow w ON p.id = w.user_id
WHERE w.id IS NULL
  AND p.role = 'actionnaire';

-- Vérification
SELECT 
  p.email,
  p.full_name,
  w.step_questionnaire,
  w.step_pacte,
  w.step_kyc,
  w.step_final
FROM profiles p
LEFT JOIN onboarding_workflow w ON p.id = w.user_id
WHERE p.role = 'actionnaire';






