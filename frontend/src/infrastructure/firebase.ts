import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type Auth,
} from 'firebase/auth';

function cleanFirebaseEnv(value?: string): string {
  if (!value) return '';
  const trimmed = value.trim().replace(/,+$/, '').trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

const firebaseConfig = {
  apiKey: cleanFirebaseEnv(import.meta.env.VITE_FIREBASE_API_KEY),
  authDomain: cleanFirebaseEnv(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN),
  projectId: cleanFirebaseEnv(import.meta.env.VITE_FIREBASE_PROJECT_ID),
  storageBucket: cleanFirebaseEnv(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET),
  messagingSenderId: cleanFirebaseEnv(
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID
  ),
  appId: cleanFirebaseEnv(import.meta.env.VITE_FIREBASE_APP_ID),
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
    if (import.meta.env.DEV) {
      console.error(
        '[Auth DEV] Credenciais públicas VITE_FIREBASE_* ausentes no frontend/.env.'
      );
    }
    throw new Error(
      'O login com Google está temporariamente indisponível. Utilize e-mail e senha.'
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

function mapGoogleAuthErrorMessage(error: unknown): string {
  const code =
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof (error as { code: unknown }).code === 'string'
      ? (error as { code: string }).code
      : '';

  if (import.meta.env.DEV && code) {
    console.error(`[Auth Google DEV] Código: ${code}`, error);
  }

  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'A janela de login com o Google foi fechada antes de concluir.';
    case 'auth/popup-blocked':
      return 'O navegador bloqueou a janela do Google. Permita pop-ups para este site e tente novamente.';
    case 'auth/network-request-failed':
      return 'Sem conexão no momento. Verifique sua internet e tente novamente.';
    case 'auth/too-many-requests':
      return 'Muitas tentativas em sequência. Aguarde alguns instantes antes de tentar novamente.';
    case 'auth/user-disabled':
      return 'Esta conta não está disponível para acesso no momento.';
    case 'auth/configuration-not-found':
    case 'auth/operation-not-allowed':
    case 'auth/unauthorized-domain':
    case 'auth/invalid-api-key':
    case 'auth/app-not-authorized':
      return 'O login com Google está temporariamente indisponível. Por favor, entre usando e-mail e senha.';
    default:
      return 'Não foi possível concluir o acesso com sua conta Google. Tente novamente ou use e-mail e senha.';
  }
}

export async function signInWithGoogleAndGetIdToken(): Promise<string> {
  const auth = getFirebaseAuth();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  try {
    const result = await signInWithPopup(auth, provider);
    return await result.user.getIdToken(true);
  } catch (error) {
    throw new Error(mapGoogleAuthErrorMessage(error));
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
