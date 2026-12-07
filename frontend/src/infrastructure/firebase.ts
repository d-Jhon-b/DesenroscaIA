import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type Auth,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim() || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim() || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || '',
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim() || '',
};

export const isFirebaseGoogleAuthConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId
);

let cachedAuth: Auth | null = null;

function getFirebaseAuth(): Auth {
  if (!isFirebaseGoogleAuthConfigured) {
    throw new Error(
      'Login com Google ainda não configurado neste ambiente (variáveis VITE_FIREBASE_* ausentes).'
    );
  }

  if (cachedAuth) {
    return cachedAuth;
  }

  const app: FirebaseApp =
    getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  cachedAuth = getAuth(app);
  return cachedAuth;
}

function mapFirebaseErrorMessage(error: unknown): string {
  const code =
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof (error as { code: unknown }).code === 'string'
      ? (error as { code: string }).code
      : '';

  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'A janela de login do Google foi fechada antes de concluir.';
  }
  if (code === 'auth/popup-blocked') {
    return 'O navegador bloqueou a janela pop-up do Google. Permita pop-ups e tente novamente.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'Este domínio ainda não está autorizado no Firebase Console (Authentication → Settings → Authorized domains).';
  }
  if (code === 'auth/network-request-failed') {
    return 'Falha de conexão com o Google. Verifique sua internet e tente novamente.';
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return 'Não foi possível concluir a autenticação com o Google.';
}

export async function signInWithGoogleAndGetIdToken(): Promise<string> {
  const auth = getFirebaseAuth();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  try {
    const result = await signInWithPopup(auth, provider);
    return await result.user.getIdToken(true);
  } catch (error) {
    throw new Error(mapFirebaseErrorMessage(error));
  }
}

export async function signOutFirebaseIfActive(): Promise<void> {
  if (!cachedAuth) return;
  try {
    await signOut(cachedAuth);
  } catch {
    return;
  }
}
