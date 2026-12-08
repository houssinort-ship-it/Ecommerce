#!/usr/bin/env node
// Vérifie la configuration SMTP puis envoie un email de test à EMAIL_USER.
//
//   npm run mail:test
require('dotenv').config();
const { envoyerEmail, verifierConfiguration } = require('../services/mailer');

async function main() {
  console.log(`SMTP : ${process.env.EMAIL_HOST || '(auto : ' + process.env.EMAIL_USER?.split('@')[1] + ')'}`);
  await verifierConfiguration();
  console.log('✓ Connexion et identifiants SMTP valides.');

  const info = await envoyerEmail({
    to: process.env.EMAIL_USER,
    subject: 'Test KANZ — configuration email',
    html: '<p>Si vous lisez ceci, l\'envoi via Nodemailer fonctionne.</p>',
  });
  console.log(`✓ Email de test envoyé à ${info.envelope.to.join(', ')}`);
  console.log(`  Message-ID : ${info.messageId}`);
}

main().catch((error) => {
  console.error('✗ Échec :', error.message);
  process.exit(1);
});
