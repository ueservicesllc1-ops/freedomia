"use client";

import { getAnalytics, isSupported, type Analytics } from "firebase/analytics";
import { getFirebaseApp } from "@/lib/firebase/client";

let analyticsInstance: Analytics | null = null;
let initialized = false;

export async function initFirebaseAnalytics(): Promise<Analytics | null> {
  if (initialized) {
    return analyticsInstance;
  }

  initialized = true;
  const supported = await isSupported();

  if (!supported) {
    return null;
  }

  analyticsInstance = getAnalytics(getFirebaseApp());
  return analyticsInstance;
}
