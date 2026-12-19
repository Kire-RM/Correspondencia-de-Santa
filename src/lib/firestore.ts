import { Firestore } from "@google-cloud/firestore";

/**
 * Cliente de Firestore solo para servidor usando Application Default Credentials (ADC).
 */
export const firestore = new Firestore({
  projectId: process.env.GOOGLE_CLOUD_PROJECT ?? "gdp-event-bkc6y3",
  databaseId: "default",
});
