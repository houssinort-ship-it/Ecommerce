#!/usr/bin/env node
// Réinitialise le mot de passe d'un compte (le mot de passe est haché en
// bcrypt : il n'est jamais lisible, seul un remplacement est possible).
//
//   npm run user:password -- alice@exemple.tn "NouveauMotDePasse123"
//
// Le compte est aussi activé au passage (utile juste après un import Atlas).
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/user');

async function main() {
  const [email, motDePasse] = process.argv.slice(2).filter((a) => !a.startsWith('--'));

  if (!email || !motDePasse) {
    console.error('Usage : npm run user:password -- <email> "<mot de passe>"');
    process.exit(1);
  }
  if (motDePasse.length < 8) {
    console.error('Le mot de passe doit contenir au moins 8 caractères.');
    process.exit(1);
  }

  const uri = process.env.DATABASE_CLOUD || process.env.MONGO_URI;
  if (!uri) {
    console.error('DATABASE_CLOUD (ou MONGO_URI) est absent du fichier .env.');
    process.exit(1);
  }

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  if (!user) {
    console.error(`Aucun compte avec l'email « ${email} ».`);
    await mongoose.disconnect();
    process.exit(1);
  }

  user.password = await bcrypt.hash(motDePasse, 10);
  user.isActive = true;
  await user.save();

  console.log(`✓ Mot de passe mis à jour pour ${user.nom} <${user.email}> (rôle ${user.role}).`);
  console.log('Le compte est actif : connectez-vous puis changez ce mot de passe depuis Mon compte.');
  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error('Échec :', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
