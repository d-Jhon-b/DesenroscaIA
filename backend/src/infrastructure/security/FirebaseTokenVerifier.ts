import jwt from 'jsonwebtoken';
import type {
  IFirebaseTokenVerifier,
  VerifiedFirebaseUser,
} from '../../application/ports/IFirebaseTokenVerifier';
import {
  DomainError,
  UnauthorizedDomainError,
} from '../../domain/errors/DomainError';
import { env } from '../config/env';

const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

interface CertCache {
  certs: Record<string, string>;
  expiresAt: number;
}

let certCache: CertCache | null = null;

function parseMaxAgeSeconds(cacheControl: string | null): number {
  if (!cacheControl) return 3600;
  const match = cacheControl.match(/max-age=(\d+)/i);
  if (!match) return 3600;
  const parsed = Number.parseInt(match[1], 10);
  return Number.isFinite(parsed) && parsed > 60 ? parsed : 3600;
}

async function getGooglePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (certCache && now < certCache.expiresAt) {
    return certCache.certs;
  }

  const response = await fetch(GOOGLE_CERTS_URL);
  if (!response.ok) {
    throw new DomainError(
      'Não foi possível obter as chaves públicas de autenticação do Google.',
      'FIREBASE_CERTS_UNAVAILABLE'
    );
  }

  const certs = (await response.json()) as Record<string, string>;
  const maxAgeSeconds = parseMaxAgeSeconds(response.headers.get('cache-control'));
  certCache = {
    certs,
    expiresAt: now + maxAgeSeconds * 1000,
  };

  return certs;
}

export class FirebaseTokenVerifier implements IFirebaseTokenVerifier {
  constructor(
    private readonly projectId: string = env.FIREBASE_PROJECT_ID
  ) {}

  public async verifyIdToken(idToken: string): Promise<VerifiedFirebaseUser> {
    if (!this.projectId) {
      console.error(
        '[Auth Config Error] FIREBASE_PROJECT_ID ausente nas variáveis de ambiente do backend.'
      );
      throw new DomainError(
        'O login com Google está temporariamente indisponível. Utilize e-mail e senha.',
        'GOOGLE_AUTH_UNAVAILABLE'
      );
    }

    const decodedComplete = jwt.decode(idToken, { complete: true });
    if (
      !decodedComplete ||
      typeof decodedComplete !== 'object' ||
      !decodedComplete.header ||
      decodedComplete.header.alg !== 'RS256' ||
      typeof decodedComplete.header.kid !== 'string'
    ) {
      throw new UnauthorizedDomainError('Token de autenticação Google inválido.');
    }

    const certs = await getGooglePublicCerts();
    const publicCert = certs[decodedComplete.header.kid];
    if (!publicCert) {
      throw new UnauthorizedDomainError(
        'Assinatura do token Google não reconhecida ou expirada.'
      );
    }

    let payload: jwt.JwtPayload;
    try {
      const verified = jwt.verify(idToken, publicCert, {
        algorithms: ['RS256'],
        audience: this.projectId,
        issuer: `https://securetoken.google.com/${this.projectId}`,
        clockTolerance: 30,
      });
      if (typeof verified !== 'object' || verified === null) {
        throw new Error('Invalid payload');
      }
      payload = verified as jwt.JwtPayload;
    } catch (verifyError) {
      console.error(
        '[FirebaseTokenVerifier] Falha na validação RS256 do ID Token:',
        verifyError instanceof Error ? verifyError.message : verifyError
      );
      throw new UnauthorizedDomainError(
        'Token de autenticação Google inválido ou expirado.'
      );
    }

    const uid = typeof payload.sub === 'string' ? payload.sub.trim() : '';
    const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
    const emailVerified = payload.email_verified === true;
    const name = typeof payload.name === 'string' ? payload.name.trim() : null;
    const avatarUrl =
      typeof payload.picture === 'string' ? payload.picture.trim() : null;

    if (!uid || !email) {
      throw new UnauthorizedDomainError(
        'A conta Google não forneceu identificador e e-mail válidos.'
      );
    }

    return {
      uid,
      email,
      emailVerified,
      name,
      avatarUrl,
    };
  }
}
