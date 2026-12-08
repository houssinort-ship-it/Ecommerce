#!/usr/bin/env node
// Active en masse les comptes créés avant la mise en place de l'email
// d'activation : sans cela, le contrôle isActive du login les bloquerait.
//
//   npm run user:activate-all          (active tous les comptes inactifs)
//   npm run user:activate-all -- --dry (affiche seulement la liste)
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/user');

async function main() {
  const dry = process.argv.includes('--dry');

  const uri = process.env.DATABASE_CLOUD || process.env.MONGO_URI;
  if (!uri) {
    console.error('DATABASE_CLOUD (ou MONGO_URI) est absent du fichier .env.');
    process.exit(1);
  }

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });

  const inactifs = await User.find({ isActive: { $ne: true } }, 'nom email createdAt').lean();
  if (!inactifs.length) {
    console.log('Tous les comptes sont déjà actifs.');
    await mongoose.disconnect();
    return;
  }

  console.log(`${inactifs.length} compte(s) inactif(s) :`);
  for (const u of inactifs) console.log(`- ${u.nom} <${u.email}>`);

  if (dry) {
    console.log('\nMode --dry : aucune modification.');
    await mongoose.disconnect();
    return;
  }

  const resultat = await User.updateMany(
    { isActive: { $ne: true } },
    { $set: { isActive: true } }
  );
  console.log(`\n✓ ${resultat.modifiedCount} compte(s) activé(s).`);
  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error('Échec :', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
