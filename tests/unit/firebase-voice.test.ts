import { describe, expect, it } from "vitest";
import { SUPPORTED_LOCALES } from "@/domain/types";
import { parseFarmerVoiceCommand } from "@/components/voice/VoiceSupport";
import { normalizeRtdbRootUrl } from "@/lib/firebase/config";
import { getTranslations, LANGUAGES } from "@/lib/i18n/translations";

describe("Firebase RTDB URL normalization", () => {
  it("accepts root firebaseio.com and firebasedatabase.app URLs and trims quotes/slashes", () => {
    expect(
      normalizeRtdbRootUrl(
        '"https://mandisetu-prod-default-rtdb.asia-southeast1.firebasedatabase.app/"'
      )
    ).toBe("https://mandisetu-prod-default-rtdb.asia-southeast1.firebasedatabase.app");
    expect(
      normalizeRtdbRootUrl("https://mandisetu-prod-default-rtdb.firebaseio.com")
    ).toBe("https://mandisetu-prod-default-rtdb.firebaseio.com");
  });

  it("rejects Firebase Console path URLs and non-https URLs", () => {
    expect(
      normalizeRtdbRootUrl(
        "https://console.firebase.google.com/u/2/project/mandisetu-prod/database/mandisetu-prod-default-rtdb/data/~2F"
      )
    ).toBe("");
    expect(
      normalizeRtdbRootUrl("http://mandisetu-prod-default-rtdb.firebaseio.com")
    ).toBe("");
    expect(normalizeRtdbRootUrl("https://evil.example.com/db")).toBe("");
  });
});

describe("11-language support & multilingual voice parser", () => {
  it("provides complete translations for all 11 supported locales", () => {
    expect(SUPPORTED_LOCALES).toHaveLength(11);
    expect(LANGUAGES).toHaveLength(11);
    for (const code of SUPPORTED_LOCALES) {
      const strings = getTranslations(code);
      expect(strings.brandName).toBe("MandiSetu");
      expect(strings.nav.dashboard.length).toBeGreaterThan(1);
      expect(strings.hero.headlinePrefix.length).toBeGreaterThan(10);
      expect(strings.forms.tapToSpeak.length).toBeGreaterThan(1);
    }
  });

  it("parses Marathi, Hindi, and English voice commands", () => {
    expect(parseFarmerVoiceCommand("कांदा 12 क्विंटल पुणे")).toEqual({
      commodityId: "onion",
      quantity: 12,
      route: "/netback",
    });
    expect(parseFarmerVoiceCommand("सोयाबीन 25 क्विंटल FPO lot")).toEqual({
      commodityId: "soybean",
      quantity: 25,
      route: "/fpo",
    });
    expect(parseFarmerVoiceCommand("open buyer offers")).toEqual({
      commodityId: undefined,
      quantity: undefined,
      route: "/buyers",
    });
  });
});
