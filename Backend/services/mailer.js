// ============================================================
// Envoi d'emails transactionnels avec Nodemailer (SMTP)
// ------------------------------------------------------------
// Variables .env : EMAIL_USER, EMAIL_PASS, EMAIL_SENDER_NAME
//   EMAIL_HOST / EMAIL_PORT / EMAIL_SECURE : facultatifs.
//   Sans EMAIL_HOST, les domaines connus (Gmail, Outlook...) utilisent
//   leur configuration prête à l'emploi.
// Gmail : mot de passe d'application (pas le mot de passe du compte).
// ============================================================

const nodemailer = require('nodemailer');

let transporteur = null;

// Construit (une seule fois) le transporteur SMTP à partir du .env.
function getTransporteur() {
  if (transporteur) return transporteur;

  const user = (process.env.EMAIL_USER || '').trim();
  // Les mots de passe d'application Gmail sont souvent collés avec des espaces.
  const pass = (process.env.EMAIL_PASS || '').replace(/\s+/g, '');
  if (!user || !pass) {
    throw new Error('EMAIL_USER et EMAIL_PASS sont absents des variables d\'environnement');
  }

  const options = {
    auth: { user, pass },
    connectionTimeout: 15000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  };

  if (process.env.EMAIL_HOST) {
    options.host = process.env.EMAIL_HOST;
    options.port = Number(process.env.EMAIL_PORT || 587);
    options.secure = String(process.env.EMAIL_SECURE || '').toLowerCase() === 'true';
  } else {
    const domaine = user.split('@')[1]?.toLowerCase() || '';
    if (domaine === 'gmail.com' || domaine === 'googlemail.com') {
      options.service = 'gmail';
    } else if (/^(outlook|hotmail|live|msn)\./.test(domaine)) {
      options.service = 'hotmail';
    } else if (domaine === 'yahoo.fr' || domaine === 'yahoo.com') {
      options.service = 'yahoo';
    } else {
      throw new Error(
        `EMAIL_HOST est requis pour le domaine « ${domaine} » (ex. mail.votre-domaine.tn)`
      );
    }
  }

  transporteur = nodemailer.createTransport(options);
  return transporteur;
}

// Expéditeur affiché : « Nom » <adresse>.
function expediteur() {
  const adresse = (process.env.EMAIL_FROM || process.env.EMAIL_USER || '').trim();
  const nom = (process.env.EMAIL_SENDER_NAME || 'KANZ').trim();
  return nom ? { name: nom, address: adresse } : adresse;
}

// Envoie un email. `to` = { email, name } ou une adresse.
async function envoyerEmail({ to, subject, html }) {
  const info = await getTransporteur().sendMail({
    from: expediteur(),
    to,
    subject,
    html,
  });
  return info;
}

// Prépare et envoie l'email d'activation d'un compte.
async function envoyerEmailActivation(user, lien) {
  const nom = String(user.nom || '').replace(/[<>&"]/g, '');
  const url = String(lien).replace(/"/g, '&quot;');

  return envoyerEmail({
    to: { name: user.nom || user.email, address: user.email },
    subject: 'Activez votre compte KANZ',
    html: `
      <div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;padding:32px 24px;color:#1b1b1b">
        <h1 style="font-size:24px;margin:0 0 16px">Bonjour${nom ? ` ${nom}` : ''},</h1>
        <p style="font-size:15px;line-height:1.6;margin:0 0 16px">
          Merci pour votre inscription. Il reste une étape : activez votre compte
          en cliquant sur le bouton ci-dessous.
        </p>
        <p style="margin:28px 0">
          <a href="${url}"
             style="display:inline-block;background:#1b1b1b;color:#ffffff;text-decoration:none;
                    padding:14px 22px;border-radius:8px;font-size:15px">
            Activer mon compte
          </a>
        </p>
        <p style="font-size:13px;line-height:1.6;color:#5b5b5b;margin:0 0 8px">
          Ce lien est valable 24 heures. Passé ce délai, demandez un nouvel email
          depuis la page de connexion.
        </p>
        <p style="font-size:12px;line-height:1.6;color:#8a8a8a;margin:0">
          Si vous n'êtes pas à l'origine de cette inscription, ignorez cet email.
        </p>
      </div>
    `,
  });
}

// Vérifie la configuration SMTP (identifiants + connexion), sans envoyer d'email.
async function verifierConfiguration() {
  await getTransporteur().verify();
  return true;
}

module.exports = { envoyerEmail, envoyerEmailActivation, verifierConfiguration };
