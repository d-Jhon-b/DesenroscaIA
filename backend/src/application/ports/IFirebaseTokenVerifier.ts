export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  name: string | null;
  avatarUrl: string | null;
}

export interface IFirebaseTokenVerifier {
  verifyIdToken(idToken: string): Promise<VerifiedFirebaseUser>;
}
