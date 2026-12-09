import { NextResponse } from "next/server";
import {
  getFirebaseAdminDiagnostics,
  isFirebaseAdminConfigured,
} from "@/lib/firebase/admin";
import { isFirebaseClientConfigured } from "@/lib/firebase/config";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    app: "MandiSetu",
    integrations: {
      firebaseAuthAndRtdb:
        isFirebaseAdminConfigured() && isFirebaseClientConfigured(),
      firebaseDiagnostics: getFirebaseAdminDiagnostics(),
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      liveMarketDataConfigured: Boolean(
        process.env.MARKET_DATA_API_KEY &&
          process.env.MARKET_DATA_PROVIDER === "data.gov.in"
      ),
      demoModeActive: !isFirebaseAdminConfigured(),
    },
    timestamp: new Date().toISOString(),
  });
}
