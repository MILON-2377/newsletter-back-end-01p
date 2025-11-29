// src/config/firebase.config.ts

import { config } from "dotenv";
import admin, { ServiceAccount } from "firebase-admin";
import Logger from "../logger/winston.logger";
import { InternalServerError } from "../utils/ApiError"; 

config(); // Load .env

// ────────────────────── Required Environment Variables ──────────────────────
const {
  FIREBASE_PROJECT_ID,
  FIREBASE_PRIVATE_KEY,
  FIREBASE_PRIVATE_KEY_ID,
  FIREBASE_CLIENT_EMAIL,
} = process.env;

if (
  !FIREBASE_PROJECT_ID ||
  !FIREBASE_PRIVATE_KEY ||
  !FIREBASE_PRIVATE_KEY_ID ||
  !FIREBASE_CLIENT_EMAIL
) {
  const missing = [
    !FIREBASE_PROJECT_ID && "FIREBASE_PROJECT_ID",
    !FIREBASE_PRIVATE_KEY && "FIREBASE_PRIVATE_KEY",
    !FIREBASE_PRIVATE_KEY_ID && "FIREBASE_PRIVATE_KEY_ID",
    !FIREBASE_CLIENT_EMAIL && "FIREBASE_CLIENT_EMAIL",
  ].filter(Boolean);

  Logger.error("Missing Firebase credentials", { missing });
  throw new InternalServerError("Firebase configuration is incomplete. Check environment variables.");
}

// ────────────────────── Fix Private Key (CRITICAL!) ──────────────────────
// Firebase private key from env has "\n" as literal string → convert to real newlines
const privateKey = FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n");

// ────────────────────── Service Account Object ──────────────────────
const serviceAccount: ServiceAccount = {
  projectId: FIREBASE_PROJECT_ID,
  privateKey: privateKey as any, 
  clientEmail: FIREBASE_CLIENT_EMAIL,
};

// ────────────────────── Initialize Firebase Admin ──────────────────────
if (!admin.apps.length) {
  try {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      // Optional: only if using Realtime Database
      // databaseURL: `https://${FIREBASE_PROJECT_ID}.firebaseio.com`,
    });

    Logger.info("Firebase Admin SDK initialized successfully", {
      projectId: FIREBASE_PROJECT_ID,
    });
  } catch (error: any) {
    Logger.error("Firebase Admin initialization failed", {
      message: error.message,
      code: error.code,
      stack: error.stack,
    });
    throw new InternalServerError("Failed to initialize Firebase Admin SDK");
  }
}

// ────────────────────── Exports ──────────────────────
export const firestore = admin.firestore();
export const auth = admin.auth();
export const messaging = admin.messaging();
export const storage = admin.storage();

export default admin;