-- Ajouter le champ has_read_risks dans la table questionnaire_responses
-- À exécuter dans Supabase SQL Editor

ALTER TABLE questionnaire_responses 
ADD COLUMN IF NOT EXISTS has_read_risks BOOLEAN DEFAULT FALSE;

-- Mettre à jour les réponses existantes (si besoin)
UPDATE questionnaire_responses 
SET has_read_risks = TRUE 
WHERE has_read_risks IS NULL;

