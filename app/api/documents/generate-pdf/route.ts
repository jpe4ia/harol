import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'

// Client admin pour accéder aux données
function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}

// Vérifier l'utilisateur connecté
async function getAuthUser() {
  const cookieStore = await cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { get: (name) => cookieStore.get(name)?.value } }
  )
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

const LOGO_URL = 'https://www.harol.org/logo.png'

// Générer HTML pour le questionnaire
function generateQuestionnaireHTML(profile: any, questionnaire: any) {
  const date = new Date(questionnaire.submitted_at).toLocaleDateString('fr-FR', {
    day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
  })

  return `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <title>Questionnaire Investisseur - HAROL</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 11pt; line-height: 1.5; color: #333; padding: 40px; }
    .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #C5A052; padding-bottom: 20px; }
    .header-logo { max-width: 180px; height: auto; margin-bottom: 10px; }
    .logo { font-size: 28pt; font-weight: bold; color: #C5A052; letter-spacing: 3px; }
    .subtitle { font-size: 10pt; color: #666; margin-top: 5px; }
    .title { font-size: 16pt; font-weight: bold; margin: 20px 0 10px; color: #1a1a1a; }
    .section { margin: 20px 0; padding: 15px; background: #f9f9f9; border-radius: 5px; }
    .section-title { font-size: 12pt; font-weight: bold; color: #C5A052; margin-bottom: 10px; border-bottom: 1px solid #ddd; padding-bottom: 5px; }
    .field { margin: 8px 0; }
    .field-label { font-weight: bold; color: #555; }
    .field-value { color: #333; }
    .check { color: #22c55e; font-weight: bold; }
    .uncheck { color: #ef4444; }
    .signature-box { margin-top: 30px; padding: 20px; border: 2px solid #C5A052; border-radius: 5px; background: #fffbf0; }
    .footer { margin-top: 40px; text-align: center; font-size: 9pt; color: #666; border-top: 1px solid #ddd; padding-top: 20px; }
    .version { position: absolute; top: 20px; right: 40px; font-size: 9pt; color: #999; }
  </style>
</head>
<body>
  <div class="version">Version ${questionnaire.questionnaire_version} - Document généré le ${new Date().toLocaleDateString('fr-FR')}</div>
  
  <div class="header">
    <img src="${LOGO_URL}" alt="HAROL" class="header-logo" onerror="this.style.display='none'">
    <div class="title">QUESTIONNAIRE INVESTISSEUR</div>
    <div style="font-size: 10pt; color: #666;">Trading pour compte propre – Futures US</div>
  </div>

  <div class="section">
    <div class="section-title">SECTION 1 – IDENTIFICATION</div>
    <div class="field"><span class="field-label">Nom complet :</span> <span class="field-value">${profile.full_name || '-'}</span></div>
    <div class="field"><span class="field-label">Email :</span> <span class="field-value">${profile.email}</span></div>
    <div class="field"><span class="field-label">Téléphone :</span> <span class="field-value">${profile.phone || '-'}</span></div>
    <div class="field"><span class="field-label">Identité confirmée :</span> <span class="${questionnaire.identity_confirmed ? 'check' : 'uncheck'}">${questionnaire.identity_confirmed ? '✓ Oui' : '✗ Non'}</span></div>
    <div class="field"><span class="field-label">Risques lus et compris :</span> <span class="${questionnaire.has_read_risks ? 'check' : 'uncheck'}">${questionnaire.has_read_risks ? '✓ Oui' : '✗ Non'}</span></div>
  </div>

  <div class="section">
    <div class="section-title">SECTION 2 – SITUATION FINANCIÈRE</div>
    <div class="field"><span class="field-label">Revenus annuels nets :</span> <span class="field-value">${questionnaire.annual_income || '-'}</span></div>
    <div class="field"><span class="field-label">Patrimoine financier :</span> <span class="field-value">${questionnaire.financial_patrimony || '-'}</span></div>
    <div class="field"><span class="field-label">Part du patrimoine investie :</span> <span class="field-value">${questionnaire.patrimony_share || '-'}</span></div>
    <div class="field"><span class="field-label">Fonds non essentiels :</span> <span class="${questionnaire.funds_not_essential ? 'check' : 'uncheck'}">${questionnaire.funds_not_essential ? '✓ Confirmé' : '✗ Non confirmé'}</span></div>
  </div>

  <div class="section">
    <div class="section-title">SECTION 3 – EXPÉRIENCE DES MARCHÉS</div>
    <div class="field"><span class="field-label">Expérience investissement :</span> <span class="field-value">${Array.isArray(questionnaire.investment_experience) ? questionnaire.investment_experience.join(', ') : '-'}</span></div>
    <div class="field"><span class="field-label">Ancienneté :</span> <span class="field-value">${questionnaire.investment_seniority || '-'}</span></div>
    <div class="field"><span class="field-label">Perte > 30% déjà subie :</span> <span class="field-value">${questionnaire.experienced_30_loss === true ? 'Oui' : questionnaire.experienced_30_loss === false ? 'Non' : '-'}</span></div>
  </div>

  <div class="section">
    <div class="section-title">SECTION 4 – COMPRÉHENSION DES RISQUES</div>
    <div class="field"><span class="field-label">Comprend l'effet de levier :</span> <span class="${questionnaire.understands_leverage ? 'check' : 'uncheck'}">${questionnaire.understands_leverage ? '✓' : '✗'}</span></div>
    <div class="field"><span class="field-label">Comprend les pertes scalping :</span> <span class="${questionnaire.understands_scalping_losses ? 'check' : 'uncheck'}">${questionnaire.understands_scalping_losses ? '✓' : '✗'}</span></div>
    <div class="field"><span class="field-label">Comprend les drawdowns :</span> <span class="${questionnaire.understands_drawdowns ? 'check' : 'uncheck'}">${questionnaire.understands_drawdowns ? '✓' : '✗'}</span></div>
    <div class="field"><span class="field-label">Comprend les pertes rapides :</span> <span class="${questionnaire.understands_rapid_loss ? 'check' : 'uncheck'}">${questionnaire.understands_rapid_loss ? '✓' : '✗'}</span></div>
    <div class="field"><span class="field-label">Performances passées ≠ futures :</span> <span class="${questionnaire.understands_past_performance ? 'check' : 'uncheck'}">${questionnaire.understands_past_performance ? '✓' : '✗'}</span></div>
    <div class="field"><span class="field-label">Réponse risque Futures :</span> <span class="field-value">${questionnaire.futures_risk_answer || '-'}</span></div>
  </div>

  <div class="section">
    <div class="section-title">SECTION 5 – TRADING ALGORITHMIQUE</div>
    <div class="field"><span class="field-label">Accepte trading algo :</span> <span class="${questionnaire.accepts_algo_trading ? 'check' : 'uncheck'}">${questionnaire.accepts_algo_trading ? '✓' : '✗'}</span></div>
    <div class="field"><span class="field-label">Accepte stratégies spread :</span> <span class="${questionnaire.accepts_spread_strategies ? 'check' : 'uncheck'}">${questionnaire.accepts_spread_strategies ? '✓' : '✗'}</span></div>
    <div class="field"><span class="field-label">Comprend risques techniques :</span> <span class="${questionnaire.understands_technical_risks ? 'check' : 'uncheck'}">${questionnaire.understands_technical_risks ? '✓' : '✗'}</span></div>
  </div>

  <div class="section">
    <div class="section-title">SECTION 6 – DÉCHARGES</div>
    <div class="field"><span class="field-label">Pas de garantie capital :</span> <span class="${questionnaire.accepts_no_capital_guarantee ? 'check' : 'uncheck'}">${questionnaire.accepts_no_capital_guarantee ? '✓' : '✗'}</span></div>
    <div class="field"><span class="field-label">Pas de promesse perf :</span> <span class="${questionnaire.accepts_no_performance_promise ? 'check' : 'uncheck'}">${questionnaire.accepts_no_performance_promise ? '✓' : '✗'}</span></div>
    <div class="field"><span class="field-label">Perte totale possible :</span> <span class="${questionnaire.accepts_potential_total_loss ? 'check' : 'uncheck'}">${questionnaire.accepts_potential_total_loss ? '✓' : '✗'}</span></div>
    <div class="field"><span class="field-label">Obligation de moyens :</span> <span class="${questionnaire.accepts_obligation_moyens ? 'check' : 'uncheck'}">${questionnaire.accepts_obligation_moyens ? '✓' : '✗'}</span></div>
    <div class="field"><span class="field-label">Pas de conseil financier :</span> <span class="${questionnaire.accepts_no_financial_advice ? 'check' : 'uncheck'}">${questionnaire.accepts_no_financial_advice ? '✓' : '✗'}</span></div>
    <div class="field"><span class="field-label">Acceptation irrévocable :</span> <span class="${questionnaire.accepts_irrevocably ? 'check' : 'uncheck'}">${questionnaire.accepts_irrevocably ? '✓' : '✗'}</span></div>
  </div>

  <div class="section">
    <div class="section-title">SECTION 7 – STATUT INVESTISSEUR</div>
    <div class="field"><span class="field-label">Statut actionnaire compris :</span> <span class="${questionnaire.understands_shareholder_status ? 'check' : 'uncheck'}">${questionnaire.understands_shareholder_status ? '✓' : '✗'}</span></div>
    <div class="field"><span class="field-label">Prop trading compris :</span> <span class="${questionnaire.understands_prop_trading ? 'check' : 'uncheck'}">${questionnaire.understands_prop_trading ? '✓' : '✗'}</span></div>
    <div class="field"><span class="field-label">Origine licite des fonds :</span> <span class="${questionnaire.funds_lawful_origin ? 'check' : 'uncheck'}">${questionnaire.funds_lawful_origin ? '✓' : '✗'}</span></div>
  </div>

  <div class="signature-box">
    <div class="section-title" style="border: none; margin: 0;">SIGNATURE ÉLECTRONIQUE</div>
    <div class="field"><span class="field-label">Signataire :</span> <span class="field-value">${questionnaire.signature_name}</span></div>
    <div class="field"><span class="field-label">Date de signature :</span> <span class="field-value">${date}</span></div>
    <div class="field"><span class="field-label">Adresse IP :</span> <span class="field-value">${questionnaire.ip_address || 'Non enregistrée'}</span></div>
    <div class="field"><span class="field-label">Éligibilité :</span> <span class="${questionnaire.is_eligible ? 'check' : 'uncheck'}">${questionnaire.is_eligible ? '✓ ÉLIGIBLE' : '✗ NON ÉLIGIBLE'}</span></div>
    <div class="field" style="margin-top: 15px;"><span class="field-label">Confirmation :</span> <span class="${questionnaire.signature_confirmed ? 'check' : 'uncheck'}">${questionnaire.signature_confirmed ? '✓ Le signataire confirme avoir lu, compris et accepté l\'intégralité du présent formulaire.' : '✗ Non confirmé'}</span></div>
  </div>

  <div class="footer">
    <p>HAROL - Trading pour compte propre – Futures US</p>
    <p>Document archivé électroniquement - Valeur probante</p>
    <p>ID: ${questionnaire.id}</p>
  </div>
</body>
</html>
  `
}

// Générer HTML pour le pacte d'actionnaires
function generatePacteHTML(profile: any, pacte: any) {
  const date = new Date(pacte.signed_at).toLocaleDateString('fr-FR', {
    day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
  })

  return `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <title>Pacte d'Actionnaires - HAROL</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Times New Roman', serif; font-size: 11pt; line-height: 1.6; color: #333; padding: 40px; }
    .header { text-align: center; margin-bottom: 30px; }
    .logo { font-size: 28pt; font-weight: bold; color: #C5A052; letter-spacing: 3px; font-family: 'Helvetica Neue', Arial, sans-serif; }
    .subtitle { font-size: 10pt; color: #666; margin-top: 5px; font-family: 'Helvetica Neue', Arial, sans-serif; }
    .title { font-size: 18pt; font-weight: bold; margin: 30px 0; text-align: center; text-transform: uppercase; border-top: 2px solid #C5A052; border-bottom: 2px solid #C5A052; padding: 15px 0; }
    .parties { margin: 20px 0; padding: 15px; background: #f5f5f5; }
    .article { margin: 20px 0; }
    .article-title { font-size: 12pt; font-weight: bold; margin-bottom: 10px; color: #1a1a1a; }
    .article-content { text-align: justify; }
    .confirmations { margin: 30px 0; padding: 20px; background: #f9f9f9; border-radius: 5px; }
    .confirm-item { margin: 10px 0; padding-left: 25px; position: relative; }
    .confirm-item::before { content: "✓"; position: absolute; left: 0; color: #22c55e; font-weight: bold; }
    .signature-box { margin-top: 40px; padding: 25px; border: 2px solid #C5A052; background: #fffbf0; }
    .signature-row { display: flex; justify-content: space-between; margin-top: 20px; }
    .signature-col { width: 45%; }
    .footer { margin-top: 40px; text-align: center; font-size: 9pt; color: #666; }
    .version { position: absolute; top: 20px; right: 40px; font-size: 9pt; color: #999; font-family: 'Helvetica Neue', Arial, sans-serif; }
  </style>
</head>
<body>
  <div class="version">Version ${pacte.pacte_version} - Document signé le ${new Date(pacte.signed_at).toLocaleDateString('fr-FR')}</div>
  
  <div class="header">
    <img src="${LOGO_URL}" alt="HAROL" style="max-width: 180px; height: auto; margin-bottom: 10px;" onerror="this.style.display='none'">
  </div>

  <div class="title">PACTE D'ACTIONNAIRES</div>

  <div class="parties">
    <p><strong>Entre les soussignés :</strong></p>
    <p style="margin-top: 10px;"><strong>La Société</strong> : HAROL, société par actions simplifiée (SAS), représentée par M. Jérémy PETIN, Président.</p>
    <p style="margin-top: 10px;"><strong>L'Actionnaire</strong> : ${profile.full_name || profile.email}</p>
  </div>

  <div class="article">
    <div class="article-title">ARTICLE 1 – OBJET DU PACTE</div>
    <div class="article-content">
      Le présent pacte définit les règles régissant la détention du capital, la gouvernance, la cessibilité des actions et la protection du fondateur dans le cadre de l'activité de trading pour compte propre.
    </div>
  </div>

  <div class="article">
    <div class="article-title">ARTICLE 2 – STATUT DES ACTIONNAIRES</div>
    <div class="article-content">
      L'Actionnaire reconnaît ne pas être client de la Société, ne bénéficier d'aucune garantie en capital ou de performance, et ne pas recevoir de conseil financier personnalisé. L'Actionnaire intervient exclusivement en qualité d'associé.
    </div>
  </div>

  <div class="article">
    <div class="article-title">ARTICLE 3 – GOUVERNANCE</div>
    <div class="article-content">
      Le Président dispose des pleins pouvoirs pour définir et exécuter la stratégie de trading, utiliser des algorithmes, gérer les risques et engager la Société. Les Actionnaires s'interdisent toute intervention dans les décisions de trading.
    </div>
  </div>

  <div class="article">
    <div class="article-title">ARTICLE 5 – RISQUE ET RESPONSABILITÉ</div>
    <div class="article-content">
      L'Actionnaire reconnaît que l'activité comporte un risque élevé de perte en capital. L'Actionnaire renonce irrévocablement à toute action contre la Société ou le Président au titre des pertes subies, sauf faute lourde ou fraude avérée.
    </div>
  </div>

  <div class="article">
    <div class="article-title">ARTICLE 6 – CESSIBILITÉ DES ACTIONS</div>
    <div class="article-content">
      Toute cession d'actions à un tiers est soumise à l'agrément du Président, qui peut refuser sans obligation de motivation.
    </div>
  </div>

  <div class="article">
    <div class="article-title">ARTICLE 7 – SORTIE DES ACTIONNAIRES</div>
    <div class="article-content">
      L'Actionnaire reconnaît l'absence de liquidité garantie et l'absence de droit automatique de sortie. Toute sortie anticipée est soumise à l'accord du Président.
    </div>
  </div>

  <div class="article">
    <div class="article-title">ARTICLE 8 – NON-CONTESTATION</div>
    <div class="article-content">
      L'Actionnaire s'engage à ne pas contester la stratégie de trading, la volatilité des résultats ou les décisions du Président.
    </div>
  </div>

  <div class="article">
    <div class="article-title">ARTICLE 9 – CONFIDENTIALITÉ</div>
    <div class="article-content">
      L'Actionnaire s'engage à une stricte confidentialité concernant les stratégies, algorithmes, performances et informations internes.
    </div>
  </div>

  <div class="confirmations">
    <p style="font-weight: bold; margin-bottom: 15px;">CONFIRMATIONS DE L'ACTIONNAIRE :</p>
    ${pacte.confirms_article_2 ? '<div class="confirm-item">Article 2 – Statut des actionnaires : Confirmé</div>' : ''}
    ${pacte.confirms_article_3 ? '<div class="confirm-item">Article 3 – Gouvernance : Confirmé</div>' : ''}
    ${pacte.confirms_article_5 ? '<div class="confirm-item">Article 5 – Risque et responsabilité : Confirmé</div>' : ''}
    ${pacte.confirms_article_6 ? '<div class="confirm-item">Article 6 – Cessibilité des actions : Confirmé</div>' : ''}
    ${pacte.confirms_article_7 ? '<div class="confirm-item">Article 7 – Sortie des actionnaires : Confirmé</div>' : ''}
    ${pacte.confirms_article_8 ? '<div class="confirm-item">Article 8 – Non-contestation : Confirmé</div>' : ''}
    ${pacte.confirms_article_9 ? '<div class="confirm-item">Article 9 – Confidentialité : Confirmé</div>' : ''}
    ${pacte.accepts_full_agreement ? '<div class="confirm-item"><strong>Acceptation intégrale du pacte : Confirmée</strong></div>' : ''}
  </div>

  <div class="signature-box">
    <p style="font-weight: bold; font-size: 12pt; margin-bottom: 20px;">SIGNATURES</p>
    
    <div class="signature-row">
      <div class="signature-col">
        <p><strong>Le Président</strong></p>
        <p style="margin-top: 10px;">M. Jérémy PETIN</p>
        <p style="margin-top: 30px; border-top: 1px solid #333; padding-top: 5px;">Signature</p>
      </div>
      <div class="signature-col">
        <p><strong>L'Actionnaire</strong></p>
        <p style="margin-top: 10px;">${pacte.signatory_name}</p>
        <p style="font-size: 10pt; color: #666;">Lieu : ${pacte.signature_location}</p>
        <p style="font-size: 10pt; color: #666;">Date : ${date}</p>
        <p style="margin-top: 10px; border-top: 1px solid #333; padding-top: 5px;">Signature électronique</p>
      </div>
    </div>
    
    <p style="margin-top: 20px; font-size: 9pt; color: #666;">
      Adresse IP : ${pacte.ip_address || 'Non enregistrée'}<br>
      ID Document : ${pacte.id}
    </p>
  </div>

  <div class="footer">
    <p>HAROL - Trading pour compte propre – Futures US</p>
    <p>Pacte soumis au droit français - Tribunaux de Paris compétents</p>
    <p>Document archivé électroniquement - Valeur probante</p>
  </div>
</body>
</html>
  `
}

// Générer HTML pour la signature KYC
function generateKycSignatureHTML(profile: any, signature: any, documents: any[]) {
  const date = new Date(signature.signed_at).toLocaleDateString('fr-FR', {
    day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
  })

  const docStatus = (type: string) => {
    const doc = documents.find(d => d.document_type === type)
    if (!doc) return '<span style="color: #999;">Non fourni</span>'
    if (doc.status === 'approved') return '<span style="color: #22c55e;">✓ Validé</span>'
    if (doc.status === 'rejected') return '<span style="color: #ef4444;">✗ Rejeté</span>'
    return '<span style="color: #f59e0b;">○ En attente</span>'
  }

  return `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <title>Attestation KYC - HAROL</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 11pt; line-height: 1.6; color: #333; padding: 40px; }
    .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #C5A052; padding-bottom: 20px; }
    .header-logo { max-width: 180px; height: auto; margin-bottom: 10px; }
    .logo { font-size: 28pt; font-weight: bold; color: #C5A052; letter-spacing: 3px; }
    .subtitle { font-size: 10pt; color: #666; margin-top: 5px; }
    .title { font-size: 18pt; font-weight: bold; margin: 20px 0; text-align: center; }
    .section { margin: 25px 0; padding: 20px; background: #f9f9f9; border-radius: 8px; }
    .section-title { font-size: 13pt; font-weight: bold; color: #C5A052; margin-bottom: 15px; border-bottom: 1px solid #ddd; padding-bottom: 8px; }
    .field { margin: 12px 0; display: flex; }
    .field-label { font-weight: bold; color: #555; width: 200px; flex-shrink: 0; }
    .field-value { color: #333; flex: 1; }
    .documents-table { width: 100%; border-collapse: collapse; margin-top: 10px; }
    .documents-table th, .documents-table td { padding: 12px; text-align: left; border-bottom: 1px solid #ddd; }
    .documents-table th { background: #f0f0f0; font-weight: bold; color: #555; }
    .signature-box { margin-top: 30px; padding: 25px; border: 2px solid #C5A052; border-radius: 8px; background: #fffbf0; }
    .attestation { margin: 20px 0; padding: 20px; background: #e8f5e9; border-left: 4px solid #22c55e; border-radius: 4px; }
    .footer { margin-top: 40px; text-align: center; font-size: 9pt; color: #666; border-top: 1px solid #ddd; padding-top: 20px; }
    .version { position: absolute; top: 20px; right: 40px; font-size: 9pt; color: #999; }
  </style>
</head>
<body>
  <div class="version">Version ${signature.document_version} - Document généré le ${new Date().toLocaleDateString('fr-FR')}</div>
  
  <div class="header">
    <img src="${LOGO_URL}" alt="HAROL" class="header-logo" onerror="this.style.display='none'">
  </div>

  <div class="title">ATTESTATION DE CONFORMITÉ KYC</div>
  <p style="text-align: center; color: #666; margin-bottom: 30px;">Know Your Customer - Connaissance Client</p>

  <div class="section">
    <div class="section-title">IDENTIFICATION DU SIGNATAIRE</div>
    <div class="field">
      <span class="field-label">Nom complet déclaré :</span>
      <span class="field-value"><strong>${signature.full_name}</strong></span>
    </div>
    <div class="field">
      <span class="field-label">Email :</span>
      <span class="field-value">${profile.email}</span>
    </div>
    <div class="field">
      <span class="field-label">Téléphone :</span>
      <span class="field-value">${profile.phone || 'Non renseigné'}</span>
    </div>
  </div>

  <div class="section">
    <div class="section-title">DOCUMENTS JUSTIFICATIFS FOURNIS</div>
    <table class="documents-table">
      <thead>
        <tr>
          <th>Type de document</th>
          <th>Statut</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Pièce d'identité (CNI ou Passeport)</td>
          <td>${docStatus('identity_card')}</td>
        </tr>
        <tr>
          <td>Justificatif de domicile (&lt; 3 mois)</td>
          <td>${docStatus('proof_of_address')}</td>
        </tr>
        <tr>
          <td>RIB bancaire</td>
          <td>${docStatus('rib')}</td>
        </tr>
      </tbody>
    </table>
  </div>

  <div class="attestation">
    <p><strong>ATTESTATION SUR L'HONNEUR</strong></p>
    <p style="margin-top: 10px;">
      Je soussigné(e), <strong>${signature.full_name}</strong>, certifie sur l'honneur que les informations 
      fournies sont exactes et complètes. Je reconnais que toute fausse déclaration pourra entraîner 
      l'exclusion sans recours de la société HAROL.
    </p>
  </div>

  <div class="signature-box">
    <div class="section-title" style="border: none; margin: 0 0 20px 0;">SIGNATURE ÉLECTRONIQUE</div>
    <div class="field">
      <span class="field-label">Signataire :</span>
      <span class="field-value"><strong>${signature.full_name}</strong></span>
    </div>
    <div class="field">
      <span class="field-label">Date de signature :</span>
      <span class="field-value">${date}</span>
    </div>
    <div class="field">
      <span class="field-label">Lieu :</span>
      <span class="field-value">${signature.signature_location}</span>
    </div>
    <div class="field">
      <span class="field-label">Adresse IP :</span>
      <span class="field-value">${signature.ip_address || 'Non enregistrée'}</span>
    </div>
    <div class="field">
      <span class="field-label">ID Document :</span>
      <span class="field-value" style="font-family: monospace; font-size: 10pt;">${signature.id}</span>
    </div>
  </div>

  <div class="footer">
    <p>HAROL - Trading pour compte propre – Futures US</p>
    <p>Document archivé électroniquement - Valeur probante</p>
    <p style="margin-top: 10px; font-size: 8pt;">
      Ce document atteste de la réception et de la signature des éléments de conformité KYC.
      Les documents originaux sont conservés de manière sécurisée conformément à la réglementation en vigueur.
    </p>
  </div>
</body>
</html>
  `
}

export async function GET(request: Request) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type') // 'questionnaire' ou 'pacte'
    const userId = searchParams.get('userId') || user.id

    // Vérifier les droits (utilisateur peut voir ses propres docs, admin peut voir tous)
    const adminClient = createAdminClient()
    const { data: profile } = await adminClient
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()

    if (!profile) {
      return NextResponse.json({ error: 'Profil non trouvé' }, { status: 404 })
    }

    // Si l'utilisateur demande les docs d'un autre, vérifier qu'il est admin
    if (userId !== user.id && !['super_admin', 'admin'].includes(profile.role)) {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 })
    }

    // Récupérer le profil cible
    const { data: targetProfile } = await adminClient
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()

    if (!targetProfile) {
      return NextResponse.json({ error: 'Utilisateur non trouvé' }, { status: 404 })
    }

    let html = ''
    let filename = ''

    if (type === 'questionnaire') {
      const { data: questionnaire } = await adminClient
        .from('questionnaire_responses')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single()

      if (!questionnaire) {
        return NextResponse.json({ error: 'Questionnaire non trouvé' }, { status: 404 })
      }

      html = generateQuestionnaireHTML(targetProfile, questionnaire)
      filename = `HAROL_Questionnaire_${targetProfile.full_name?.replace(/\s/g, '_') || 'Investisseur'}_${new Date().toISOString().split('T')[0]}.html`
    } else if (type === 'pacte') {
      const { data: pacte } = await adminClient
        .from('pacte_signatures')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single()

      if (!pacte) {
        return NextResponse.json({ error: 'Pacte non trouvé' }, { status: 404 })
      }

      html = generatePacteHTML(targetProfile, pacte)
      filename = `HAROL_Pacte_Actionnaires_${targetProfile.full_name?.replace(/\s/g, '_') || 'Actionnaire'}_${new Date().toISOString().split('T')[0]}.html`
    } else if (type === 'kyc') {
      // Récupérer la signature KYC
      const { data: signature } = await adminClient
        .from('kyc_signatures')
        .select('*')
        .eq('user_id', userId)
        .single()

      if (!signature) {
        return NextResponse.json({ error: 'Signature KYC non trouvée' }, { status: 404 })
      }

      // Récupérer les documents KYC
      const { data: documents } = await adminClient
        .from('kyc_documents')
        .select('*')
        .eq('user_id', userId)

      html = generateKycSignatureHTML(targetProfile, signature, documents || [])
      filename = `HAROL_Attestation_KYC_${targetProfile.full_name?.replace(/\s/g, '_') || 'Actionnaire'}_${new Date().toISOString().split('T')[0]}.html`
    } else {
      return NextResponse.json({ error: 'Type de document invalide' }, { status: 400 })
    }

    // Retourner le HTML pour impression/PDF
    return new NextResponse(html, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Disposition': `inline; filename="${filename}"`,
      },
    })
  } catch (error) {
    console.error('Error generating document:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}

