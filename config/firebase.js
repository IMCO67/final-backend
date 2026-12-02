import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { readFileSync, existsSync } from 'fs';

let serviceAccount;

if (process.env.FIREBASE_SERVICE_ACCOUNT) {
  // Opción A: Producción (variable de entorno con el JSON en una línea)
  serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
} else {
  // Opción B: Local (archivo físico en la raíz del backend)
  const filePath = new URL('../firebaseServiceAccount.json', import.meta.url);
  if (!existsSync(filePath)) {
    throw new Error(
      'Faltan las credenciales de Firebase: define FIREBASE_SERVICE_ACCOUNT en .env o coloca firebaseServiceAccount.json en la raíz del backend.'
    );
  }
  serviceAccount = JSON.parse(readFileSync(filePath, 'utf8'));
}

if (!getApps().length) {
  initializeApp({
    credential: cert(serviceAccount)
  });
  console.log('Firebase Admin SDK inicializado');
}

export const auth = getAuth();