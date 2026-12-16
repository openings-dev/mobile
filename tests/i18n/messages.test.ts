import { SUPPORTED_LOCALES } from "@openingshq/core";

import * as messagesModule from "@/i18n/messages";

const moduleContract = messagesModule as Record<string, unknown>;

describe("localized messages", () => {
  it("provides a catalog for every supported locale", () => {
    const messages = moduleContract.messages as Record<string, unknown>;

    expect(Object.keys(messages)).toEqual(SUPPORTED_LOCALES);
  });

  it("keeps every catalog in key parity with English", () => {
    const messages = moduleContract.messages as Record<
      string,
      Record<string, string>
    >;
    const englishKeys = Object.keys(messages.en ?? {});

    expect(englishKeys.length).toBeGreaterThan(0);

    for (const locale of SUPPORTED_LOCALES) {
      expect(Object.keys(messages[locale] ?? {})).toEqual(englishKeys);
    }
  });

  it("translates the web-native navigation and job trust surfaces", () => {
    const messages = moduleContract.messages as Record<
      string,
      {
        header?: {
          menu?: string;
          support?: { action?: string; description?: string; title?: string };
        };
        jobs?: {
          dataConfidence?: {
            fields?: { location?: string };
            title?: string;
          };
          actions?: string;
          closeActions?: string;
          newMatches?: { action?: string; title?: string };
          reportProblem?: string;
        };
      }
    >;

    for (const locale of SUPPORTED_LOCALES) {
      const copy = messages[locale];

      expect(copy?.header?.menu).toBeTruthy();
      expect(copy?.header?.support?.title).toBeTruthy();
      expect(copy?.header?.support?.description).toBeTruthy();
      expect(copy?.header?.support?.action).toBeTruthy();
      expect(copy?.jobs?.newMatches?.title).toBeTruthy();
      expect(copy?.jobs?.newMatches?.action).toBeTruthy();
      expect(copy?.jobs?.dataConfidence?.title).toBeTruthy();
      expect(copy?.jobs?.dataConfidence?.fields?.location).toBeTruthy();
      expect(copy?.jobs?.actions).toBeTruthy();
      expect(copy?.jobs?.closeActions).toBeTruthy();
      expect(copy?.jobs?.reportProblem).toBeTruthy();
    }
  });

  it.each(SUPPORTED_LOCALES)("offers a removal request using only the listing ID in %s", (locale) => {
    const copy = messagesModule.messages[locale];
    expect(copy.safety.reportTitle).toBeTruthy();
    expect(copy.safety.emailSubject).toContain("{id}");
    expect(copy.safety.emailSubject).not.toContain("{title}");
    expect(JSON.stringify(copy.jobs)).not.toMatch(/salary|sal[áa]rio|gehalt|salaire|stipendio/i);
  });

  it("provides complete Android update copy", () => {
    const messages = moduleContract.messages as Record<
      string,
      { versioning?: Record<string, string> }
    >;

    for (const locale of SUPPORTED_LOCALES) {
      expect(messages[locale]?.versioning).toEqual({
        description: expect.any(String),
        dismiss: expect.any(String),
        optionalDescription: expect.any(String),
        optionalTitle: expect.any(String),
        storeAction: expect.any(String),
        title: expect.any(String),
        updateAction: expect.any(String),
      });
    }
  });

  it("provides complete legal content copy", () => {
    const messages = moduleContract.messages as Record<
      string,
      { legal?: Record<string, string> }
    >;

    for (const locale of SUPPORTED_LOCALES) {
      expect(messages[locale]?.legal).toEqual({
        errorDescription: expect.any(String),
        errorTitle: expect.any(String),
        loading: expect.any(String),
        openBrowser: expect.any(String),
        privacy: expect.any(String),
        retry: expect.any(String),
        terms: expect.any(String),
      });
    }
  });
});
