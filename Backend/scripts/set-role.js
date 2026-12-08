#!/usr/bin/env node
// Attribution du rôle administrateur.
//
//   npm run user:role -- alice@exemple.tn admin
//   npm run user:role -- alice@exemple.tn user
//   npm run user:role -- --list
//
// Le compte doit déjà exister (inscription via /signup ou jeu de données).
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/user');

async function main() {
  const [email, roleDemande = 'admin'] = process.argv.slice(2).filter((a) => !a.startsWith('--'));

  if (process.argv.includes('--list')) {
    await mongoose.connect(process.env.DATABASE_CLOUD || process.env.MONGO_URI, { serverSelectionTimeoutMS: 8000 });
    const admins = await User.find({ role: 'admin' }, 'nom email createdAt').lean();
    if (!admins.length) {
      console.log('Aucun administrateur pour le moment.');
    } else {
      console.log(`${admins.length} administrateur(s) :`);
      for (const a of admins) console.log(`- ${a.nom} <${a.email}>`);
    }
    await mongoose.disconnect();
    return;
  }

  if (!email) {
    console.error('Usage : npm run user:role -- <email> [admin|user]');
    console.error('        npm run user:role -- --list');
    process.exit(1);
  }

  const role = roleDemande === 'admin' ? 'admin' : roleDemande === 'user' ? 'user' : null;
  if (!role) {
    console.error('Rôle invalide : utilisez « admin » ou « user ».');
    process.exit(1);
  }

  if (!(process.env.DATABASE_CLOUD || process.env.MONGO_URI)) {
    console.error('DATABASE_CLOUD (ou MONGO_URI) est absent du fichier .env.');
    process.exit(1);
  }

  await mongoose.connect(process.env.DATABASE_CLOUD || process.env.MONGO_URI, { serverSelectionTimeoutMS: 8000 });

  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (!user) {
    console.error(`Aucun compte avec l'email « ${email} ».`);
    console.error('Créez d’abord le compte via /signup, puis relancez cette commande.');
    await mongoose.disconnect();
    process.exit(1);
  }

  user.role = role;
  await user.save({ validateBeforeSave: true });

  console.log(
    role === 'admin'
      ? `✓ ${user.nom} <${user.email}> est désormais administrateur.`
      : `✓ ${user.nom} <${user.email}> repasse au rôle « user ».`
  );
  console.log('Le rôle est relu en base à chaque écriture : effet immédiat, sans reconnexion.');
  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error('Échec :', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
