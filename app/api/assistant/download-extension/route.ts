import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'

// Vérifier que l'utilisateur est super_admin
async function checkSuperAdmin() {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    return { authorized: false, error: 'Non authentifié' }
  }
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()
  
  if (!profile || profile.role !== 'super_admin') {
    return { authorized: false, error: 'Accès réservé aux super administrateurs' }
  }
  
  return { authorized: true }
}

export async function GET() {
  const auth = await checkSuperAdmin()
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: 401 })
  }

  // Rediriger vers une page d'instructions car le téléchargement direct
  // d'une extension Chrome n'est pas possible via une simple API
  
  const html = `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Télécharger Extension LEOVA Assistant</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { 
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #0a0f1a;
      color: #fff;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .container {
      max-width: 600px;
      background: rgba(255,255,255,0.03);
      border: 1px solid rgba(255,255,255,0.1);
      border-radius: 16px;
      padding: 40px;
    }
    h1 { color: #C5A052; margin-bottom: 20px; font-weight: 300; }
    p { color: rgba(255,255,255,0.6); line-height: 1.6; margin-bottom: 20px; }
    .steps { background: rgba(255,255,255,0.05); border-radius: 8px; padding: 20px; margin: 20px 0; }
    .steps h3 { color: #fff; margin-bottom: 15px; }
    .steps ol { padding-left: 20px; }
    .steps li { color: rgba(255,255,255,0.7); margin-bottom: 10px; }
    .steps code { 
      background: rgba(197,160,82,0.2); 
      color: #C5A052; 
      padding: 2px 6px; 
      border-radius: 4px;
      font-family: monospace;
    }
    .btn {
      display: inline-block;
      background: rgba(197,160,82,0.2);
      color: #C5A052;
      padding: 12px 24px;
      border-radius: 8px;
      text-decoration: none;
      margin-top: 20px;
      transition: background 0.2s;
    }
    .btn:hover { background: rgba(197,160,82,0.3); }
    .note {
      background: rgba(59,130,246,0.1);
      border: 1px solid rgba(59,130,246,0.2);
      border-radius: 8px;
      padding: 15px;
      margin-top: 20px;
    }
    .note p { color: rgba(96,165,250,0.9); margin: 0; font-size: 14px; }
  </style>
</head>
<body>
  <div class="container">
    <h1>📦 Extension LEOVA Assistant</h1>
    <p>L'extension doit être installée manuellement dans Chrome.</p>
    
    <div class="steps">
      <h3>Instructions d'installation</h3>
      <ol>
        <li>L'extension se trouve dans le dossier : <code>projections-revenus/browser-extension</code></li>
        <li>Ouvrez Chrome et allez à <code>chrome://extensions</code></li>
        <li>Activez le <strong>Mode développeur</strong> (en haut à droite)</li>
        <li>Cliquez sur <strong>Charger l'extension non empaquetée</strong></li>
        <li>Sélectionnez le dossier <code>browser-extension</code></li>
        <li>L'extension apparaît dans votre barre d'outils</li>
      </ol>
    </div>

    <div class="note">
      <p><strong>💡 Alternative :</strong> Le scraper VPS Puppeteer peut remplacer l'extension locale. 
      Configurez les credentials Tradovate sur le VPS pour une extraction automatique.</p>
    </div>

    <a href="/admin" class="btn">← Retour à l'admin</a>
  </div>
</body>
</html>
  `

  return new NextResponse(html, {
    headers: { 'Content-Type': 'text/html' }
  })
}

