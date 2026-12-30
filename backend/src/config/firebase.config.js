import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";


initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID });

export const firebaseAuth = getAuth();