import axios from 'axios';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from '../middleware/error.middleware';

const CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

let cachedCerts: Record<string, string> = {};
let certsExpiresAt = 0;

async function getGooglePublicCerts(): Promise<Record<string, string>> {
  if (Object.keys(cachedCerts).length > 0 && certsExpiresAt > Date.now()) {
    return cachedCerts;
  }

  const res = await axios.get<Record<string, string>>(CERTS_URL, { timeout: 6000 });
  const cacheControl = String(res.headers['cache-control'] || '');
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
  const maxAgeSec = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;

  cachedCerts = res.data;
  certsExpiresAt = Date.now() + maxAgeSec * 1000;
  return cachedCerts;
}

export interface FirebasePhonePayload {
  uid: string;
  phoneNumber: string;
}

/** Verifies a Firebase Phone Auth ID token against Google's public x509 certificates. */
export async function verifyFirebasePhoneToken(
  idToken: string
): Promise<FirebasePhonePayload> {
  if (!env.firebaseProjectId) {
    throw new AppError(
      'Firebase Project ID is not configured on the server',
      500,
      'FIREBASE_NOT_CONFIGURED'
    );
  }

  const decoded = jwt.decode(idToken, { complete: true });
  const kid = decoded?.header?.kid;
  if (!kid) {
    throw new AppError('Invalid Firebase token header', 401, 'INVALID_FIREBASE_TOKEN');
  }

  const certs = await getGooglePublicCerts();
  const cert = certs[kid];
  if (!cert) {
    throw new AppError('Unknown Firebase signing key', 401, 'INVALID_FIREBASE_TOKEN');
  }

  let verified: jwt.JwtPayload;
  try {
    verified = jwt.verify(idToken, cert, {
      algorithms: ['RS256'],
      audience: env.firebaseProjectId,
      issuer: `https://securetoken.google.com/${env.firebaseProjectId}`,
    }) as jwt.JwtPayload;
  } catch {
    throw new AppError('Invalid or expired Firebase token', 401, 'INVALID_FIREBASE_TOKEN');
  }

  const phoneNumber = verified['phone_number'] as string | undefined;
  const uid = verified.sub;
  if (!uid || !phoneNumber) {
    throw new AppError(
      'Firebase token does not contain a verified phone number',
      400,
      'MISSING_PHONE_NUMBER'
    );
  }

  return { uid, phoneNumber };
}
