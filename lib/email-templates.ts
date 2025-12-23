// Templates email HAROL avec branding

const HAROL_LOGO_URL = 'https://www.harol.org/logo.png'

// Styles communs
const baseStyles = `
  body {
    margin: 0;
    padding: 0;
    font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
    background-color: #0a0a0a;
    color: #ffffff;
  }
  .container {
    max-width: 600px;
    margin: 0 auto;
    background: linear-gradient(180deg, #0a0a0a 0%, #111111 100%);
  }
  .header {
    text-align: center;
    padding: 40px 20px;
    background: linear-gradient(180deg, #1a1a1a 0%, #0a0a0a 100%);
    border-bottom: 1px solid #C5A052;
  }
  .logo {
    max-width: 180px;
    height: auto;
  }
  .content {
    padding: 40px 30px;
  }
  .title {
    font-size: 24px;
    font-weight: 300;
    color: #ffffff;
    margin: 0 0 20px 0;
    text-align: center;
  }
  .gold-text {
    color: #C5A052;
  }
  .text {
    font-size: 16px;
    line-height: 1.6;
    color: #cccccc;
    margin: 0 0 20px 0;
  }
  .button {
    display: inline-block;
    padding: 14px 32px;
    background-color: #C5A052;
    color: #000000 !important;
    text-decoration: none;
    font-weight: 600;
    border-radius: 8px;
    margin: 20px 0;
  }
  .button:hover {
    background-color: #d4b06a;
  }
  .button-container {
    text-align: center;
    margin: 30px 0;
  }
  .info-box {
    background-color: rgba(197, 160, 82, 0.1);
    border: 1px solid rgba(197, 160, 82, 0.3);
    border-radius: 8px;
    padding: 20px;
    margin: 20px 0;
  }
  .footer {
    text-align: center;
    padding: 30px;
    border-top: 1px solid #222222;
    background-color: #0a0a0a;
  }
  .footer-text {
    font-size: 12px;
    color: #666666;
    margin: 0;
  }
  .divider {
    height: 1px;
    background: linear-gradient(90deg, transparent, #C5A052, transparent);
    margin: 30px 0;
  }
`

// Template: Validation KYC (Accès complet accordé)
export function kycApprovedEmail(userName: string): { subject: string; html: string } {
  return {
    subject: '✓ HAROL - Votre accès au Portail Actionnaire est activé',
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>${baseStyles}</style>
</head>
<body>
  <div class="container">
    <div class="header">
      <img src="${HAROL_LOGO_URL}" alt="HAROL" class="logo">
    </div>
    
    <div class="content">
      <h1 class="title">Félicitations, <span class="gold-text">${userName}</span> !</h1>
      
      <p class="text">
        Votre dossier de conformité a été validé avec succès par notre équipe.
      </p>
      
      <p class="text">
        Vous avez désormais <strong>accès complet</strong> à votre Portail Actionnaire HAROL, où vous pourrez :
      </p>
      
      <div class="info-box">
        <p style="margin: 0; color: #C5A052; font-weight: 600; margin-bottom: 12px;">Vos avantages :</p>
        <ul style="margin: 0; padding-left: 20px; color: #cccccc;">
          <li style="margin-bottom: 8px;">Suivre la performance de vos investissements en temps réel</li>
          <li style="margin-bottom: 8px;">Consulter vos relevés et rapports mensuels</li>
          <li style="margin-bottom: 8px;">Accéder à l'historique de vos dividendes</li>
          <li style="margin-bottom: 0;">Communiquer directement avec notre équipe</li>
        </ul>
      </div>
      
      <div class="button-container">
        <a href="https://www.harol.org/client" class="button">Accéder à mon Portail</a>
      </div>
      
      <div class="divider"></div>
      
      <p class="text" style="font-size: 14px;">
        Si vous avez des questions, n'hésitez pas à nous contacter à 
        <a href="mailto:j.petin@harol.org" style="color: #C5A052;">j.petin@harol.org</a>
      </p>
    </div>
    
    <div class="footer">
      <p class="footer-text">
        HAROL - Trading pour Compte Propre<br>
        © ${new Date().getFullYear()} HAROL. Tous droits réservés.
      </p>
    </div>
  </div>
</body>
</html>
    `
  }
}

// Template: Documents KYC reçus (en attente de validation)
export function kycReceivedEmail(userName: string): { subject: string; html: string } {
  return {
    subject: 'HAROL - Nous avons bien reçu vos documents',
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>${baseStyles}</style>
</head>
<body>
  <div class="container">
    <div class="header">
      <img src="${HAROL_LOGO_URL}" alt="HAROL" class="logo">
    </div>
    
    <div class="content">
      <h1 class="title">Merci, <span class="gold-text">${userName}</span></h1>
      
      <p class="text">
        Nous avons bien reçu vos documents de conformité (KYC).
      </p>
      
      <div class="info-box">
        <p style="margin: 0; color: #C5A052; font-weight: 600; margin-bottom: 12px;">Prochaines étapes :</p>
        <ol style="margin: 0; padding-left: 20px; color: #cccccc;">
          <li style="margin-bottom: 8px;">Vérification de vos documents par notre équipe (24-48h)</li>
          <li style="margin-bottom: 8px;">Validation de votre dossier</li>
          <li style="margin-bottom: 0;">Email de confirmation avec accès complet</li>
        </ol>
      </div>
      
      <p class="text">
        Nous vous tiendrons informé dès que votre dossier sera validé.
      </p>
      
      <div class="divider"></div>
      
      <p class="text" style="font-size: 14px;">
        Une question ? Contactez-nous à 
        <a href="mailto:j.petin@harol.org" style="color: #C5A052;">j.petin@harol.org</a>
      </p>
    </div>
    
    <div class="footer">
      <p class="footer-text">
        HAROL - Trading pour Compte Propre<br>
        © ${new Date().getFullYear()} HAROL. Tous droits réservés.
      </p>
    </div>
  </div>
</body>
</html>
    `
  }
}

// Template: KYC rejeté
export function kycRejectedEmail(userName: string, reason?: string): { subject: string; html: string } {
  return {
    subject: 'HAROL - Information concernant votre dossier',
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>${baseStyles}</style>
</head>
<body>
  <div class="container">
    <div class="header">
      <img src="${HAROL_LOGO_URL}" alt="HAROL" class="logo">
    </div>
    
    <div class="content">
      <h1 class="title">Bonjour, <span class="gold-text">${userName}</span></h1>
      
      <p class="text">
        Après examen de votre dossier de conformité, nous ne sommes malheureusement pas en mesure de valider votre inscription.
      </p>
      
      ${reason ? `
      <div class="info-box" style="border-color: rgba(239, 68, 68, 0.3); background-color: rgba(239, 68, 68, 0.1);">
        <p style="margin: 0; color: #ef4444; font-weight: 600; margin-bottom: 8px;">Motif :</p>
        <p style="margin: 0; color: #cccccc;">${reason}</p>
      </div>
      ` : ''}
      
      <p class="text">
        Si vous pensez qu'il s'agit d'une erreur ou si vous souhaitez obtenir plus d'informations, 
        n'hésitez pas à nous contacter.
      </p>
      
      <div class="button-container">
        <a href="mailto:j.petin@harol.org" class="button">Nous contacter</a>
      </div>
    </div>
    
    <div class="footer">
      <p class="footer-text">
        HAROL - Trading pour Compte Propre<br>
        © ${new Date().getFullYear()} HAROL. Tous droits réservés.
      </p>
    </div>
  </div>
</body>
</html>
    `
  }
}

// Template: Pacte signé (confirmation de signature)
export function pacteSignedEmail(userName: string, signatureType: string): { subject: string; html: string } {
  const isYousign = signatureType.toLowerCase().includes('yousign')
  
  return {
    subject: '✓ HAROL - Pacte d\'Actionnaires signé avec succès',
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>${baseStyles}</style>
</head>
<body>
  <div class="container">
    <div class="header">
      <img src="${HAROL_LOGO_URL}" alt="HAROL" class="logo">
    </div>
    
    <div class="content">
      <h1 class="title">Pacte d'Actionnaires <span class="gold-text">Signé</span></h1>
      
      <p class="text">
        Bonjour ${userName},
      </p>
      
      <p class="text">
        Nous vous confirmons que votre Pacte d'Actionnaires HAROL a été signé avec succès.
      </p>
      
      <div class="info-box">
        <p style="margin: 0; color: #C5A052; font-weight: 600; margin-bottom: 8px;">Type de signature</p>
        <p style="margin: 0; color: #cccccc;">${signatureType}</p>
        ${isYousign ? '<p style="margin: 10px 0 0 0; color: #22c55e; font-size: 14px;">✓ Signature électronique avancée conforme eIDAS</p>' : '<p style="margin: 10px 0 0 0; color: #cccccc; font-size: 14px;">Signature électronique avec horodatage</p>'}
      </div>
      
      <p class="text">
        ${isYousign 
          ? 'Une copie du document signé vous sera envoyée par Yousign. Ce document a une valeur juridique renforcée.' 
          : 'Une copie de ce document est disponible dans votre espace "Mes Documents" du Portail Actionnaire.'}
      </p>
      
      <div class="button-container">
        <a href="https://www.harol.org/portail" class="button">Accéder au Portail</a>
      </div>
      
      <div class="divider"></div>
      
      <p class="text" style="font-size: 14px;">
        Prochaine étape : Finaliser votre dossier de conformité KYC.
      </p>
    </div>
    
    <div class="footer">
      <p class="footer-text">
        HAROL - Trading pour Compte Propre<br>
        Document archivé électroniquement<br>
        © ${new Date().getFullYear()} HAROL. Tous droits réservés.
      </p>
    </div>
  </div>
</body>
</html>
    `
  }
}

// Template: Bienvenue (création de compte)
export function welcomeEmail(userName: string): { subject: string; html: string } {
  return {
    subject: 'Bienvenue chez HAROL',
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>${baseStyles}</style>
</head>
<body>
  <div class="container">
    <div class="header">
      <img src="${HAROL_LOGO_URL}" alt="HAROL" class="logo">
    </div>
    
    <div class="content">
      <h1 class="title">Bienvenue chez <span class="gold-text">HAROL</span></h1>
      
      <p class="text">
        Bonjour ${userName},
      </p>
      
      <p class="text">
        Nous sommes ravis de vous accueillir parmi nos actionnaires.
      </p>
      
      <p class="text">
        Pour finaliser votre inscription et accéder à votre Portail Actionnaire, 
        veuillez compléter votre dossier de conformité (KYC).
      </p>
      
      <div class="button-container">
        <a href="https://www.harol.org/client" class="button">Compléter mon dossier</a>
      </div>
      
      <div class="divider"></div>
      
      <p class="text" style="font-size: 14px;">
        L'équipe HAROL reste à votre disposition pour toute question.
      </p>
    </div>
    
    <div class="footer">
      <p class="footer-text">
        HAROL - Trading pour Compte Propre<br>
        © ${new Date().getFullYear()} HAROL. Tous droits réservés.
      </p>
    </div>
  </div>
</body>
</html>
    `
  }
}


