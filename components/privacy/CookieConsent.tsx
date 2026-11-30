
"use client";

import { useEffect, useState } from "react";

const GA_ID = "G-NDFLGVYVCM";
const CONSENT_KEY = "jbv-cookie-consent-v1";

type Consent = {
  analytics: boolean;
  updatedAt: string;
};

type View = "consent" | "policy" | "preferences";

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag: (...args: unknown[]) => void;
    __gaLoaded?: boolean;
  }
}

// Google Analytics loader
function loadGoogleAnalytics() {
  if (typeof window === "undefined") return;

  const gaWindow = window as unknown as Record<string, unknown>;
  const gaDisableKey = `ga-disable-${GA_ID}`;

  if (window.__gaLoaded) {
    gaWindow[gaDisableKey] = false;

    window.gtag("consent", "update", {
      analytics_storage: "granted",
    });

    window.gtag("config", GA_ID);
    return;
  }

  gaWindow[gaDisableKey] = false;

  window.dataLayer = window.dataLayer || [];

  window.gtag = (...args: unknown[]) => {
    window.dataLayer.push(args);
  };

  window.gtag("consent", "default", {
    analytics_storage: "denied",
  });

  window.gtag("consent", "update", {
    analytics_storage: "granted",
  });

  window.gtag("js", new Date());
  window.gtag("config", GA_ID);

  const script = document.createElement("script");

  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;

  document.head.appendChild(script);

  window.__gaLoaded = true;
}

export default function CookieConsent() {
  const [hasChoice, setHasChoice] = useState<boolean | null>(null);
  const [view, setView] = useState<View>("consent");
  const [analyticsEnabled, setAnalyticsEnabled] = useState(false);
  const [forceOpen, setForceOpen] = useState(false);

  // Restore consent and register preference listeners
  useEffect(() => {
    try {
      const saved = localStorage.getItem(CONSENT_KEY);

      if (saved) {
        const consent: Consent = JSON.parse(saved);

        if (typeof consent.analytics === "boolean") {
          setAnalyticsEnabled(consent.analytics);
          setHasChoice(true);

          if (consent.analytics) {
            loadGoogleAnalytics();
          } else {
            const gaWindow = window as unknown as Record<string, unknown>;
            gaWindow[`ga-disable-${GA_ID}`] = true;
          }
        } else {
          setHasChoice(false);
        }
      } else {
        setHasChoice(false);
      }
    } catch {
      setHasChoice(false);
    }

    // Footer preference event
    const openPreferences = () => {
      setView("preferences");
      setForceOpen(true);
    };

    // Footer hash navigation
    const handleHashChange = () => {
      if (window.location.hash === "#cookie-preferences") {
        setView("preferences");
        setForceOpen(true);
      }
    };

    window.addEventListener(
      "open-cookie-preferences",
      openPreferences
    );

    window.addEventListener(
      "hashchange",
      handleHashChange
    );

    if (window.location.hash === "#cookie-preferences") {
      handleHashChange();
    }

    return () => {
      window.removeEventListener(
        "open-cookie-preferences",
        openPreferences
      );

      window.removeEventListener(
        "hashchange",
        handleHashChange
      );
    };
  }, []);

  // Save visitor preferences
  const saveConsent = (analytics: boolean) => {
    const consent: Consent = {
      analytics,
      updatedAt: new Date().toISOString(),
    };

    try {
      localStorage.setItem(
        CONSENT_KEY,
        JSON.stringify(consent)
      );
    } catch {
      if (analytics) {
        setAnalyticsEnabled(false);
        return;
      }
    }

    setAnalyticsEnabled(analytics);
    setHasChoice(true);
    setForceOpen(false);

    // Clean up the preferences URL
    if (window.location.hash === "#cookie-preferences") {
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search
      );
    }

    setView("consent");

    const gaWindow = window as unknown as Record<string, unknown>;

    if (analytics) {
      loadGoogleAnalytics();
    } else {
      gaWindow[`ga-disable-${GA_ID}`] = true;

      if (window.gtag) {
        window.gtag("consent", "update", {
          analytics_storage: "denied",
        });
      }
    }
  };

  const isOpen = hasChoice === false || forceOpen;

  if (!isOpen) return null;

  return (
    <div
      className="
        fixed inset-0 z-[9999]
        flex items-center justify-center
        overflow-y-auto overscroll-contain
        bg-black/60
        px-4 py-5
        sm:px-6 sm:py-8
        backdrop-blur-sm
      "
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cookie-title"
        className="
          mx-auto flex w-full max-w-xl
          max-h-[calc(100dvh-2.5rem)]
          flex-col overflow-hidden
          rounded-2xl
          border border-[var(--border)]
          bg-[var(--background)]
          text-[var(--foreground)]
          shadow-2xl
          sm:max-h-[calc(100dvh-4rem)]
        "
      >
        {/* SCROLLABLE CONTENT */}
        <div
          className="
            min-h-0 flex-1
            overflow-y-auto overscroll-contain
            p-5 sm:p-8
          "
        >
          {/* HEADER */}
          <div className="mb-8 flex items-center justify-between">
            <span className="text-xs uppercase tracking-[0.25em] opacity-50">
              JBV — Personal Portfolio
            </span>

            <span className="text-xl" aria-hidden="true">
              {view === "policy" ? "📝" : "🗃️"}
            </span>
          </div>

          {/* CONSENT VIEW */}
          {view === "consent" && (
            <>
              <p className="mb-3 text-xs uppercase tracking-[0.2em] opacity-40">
                Your privacy
              </p>

              <h2
                id="cookie-title"
                className="mb-5 text-3xl font-medium tracking-tight sm:text-4xl"
              >
                A little transparency goes a long way.
              </h2>

              <p className="mb-6 text-sm leading-relaxed opacity-65">
                This portfolio uses essential browser storage
                to remember your preferences and Google Analytics
                to understand how visitors interact with the website.
              </p>

              <p className="mb-8 text-sm leading-relaxed opacity-65">
                You can choose whether to allow analytics.
                Your decision will be saved and can be changed
                anytime.
              </p>

              <div className="grid gap-3">
                <button
                  onClick={() => saveConsent(true)}
                  className="
                    w-full rounded-full
                    bg-[var(--foreground)]
                    px-6 py-3.5
                    text-sm font-medium
                    text-[var(--background)]
                    transition-opacity hover:opacity-80
                  "
                >
                  Accept
                </button>

                <button
                  onClick={() => saveConsent(false)}
                  className="
                    w-full rounded-full
                    border border-[var(--border)]
                    px-6 py-3.5
                    text-sm transition-colors
                    hover:bg-[var(--foreground)]/5
                  "
                >
                  No thanks
                </button>

                <button
                  onClick={() => setView("policy")}
                  className="
                    w-full py-3
                    text-xs uppercase
                    tracking-[0.18em] opacity-50
                    transition-opacity hover:opacity-100
                  "
                >
                  Review policy →
                </button>
              </div>
            </>
          )}

          {/* POLICY VIEW */}
          {view === "policy" && (
            <>
              <p className="mb-3 text-xs uppercase tracking-[0.2em] opacity-40">
                Legal & transparency
              </p>

              <h2
                id="cookie-title"
                className="mb-6 text-3xl font-medium tracking-tight"
              >
                Privacy & Cookie Policy
              </h2>

              <div className="space-y-7 pr-1 text-sm leading-relaxed">
                <section>
                  <h3 className="mb-2 font-medium">
                    01. Information we collect
                  </h3>

                  <p className="opacity-65">
                    This portfolio may collect basic technical
                    and usage information, including browser type,
                    device information, pages visited, approximate
                    location, and interactions with website content
                    through Google Analytics when you consent.
                  </p>
                </section>

                <section>
                  <h3 className="mb-2 font-medium">
                    02. How information is used
                  </h3>

                  <p className="opacity-65">
                    Information helps understand website traffic,
                    identify popular content, evaluate performance,
                    and improve the overall browsing experience.
                  </p>
                </section>

                <section>
                  <h3 className="mb-2 font-medium">
                    03. Google Analytics
                  </h3>

                  <p className="opacity-65">
                    This website uses Google Analytics 4,
                    a service provided by Google, to analyze
                    website usage. Google Analytics may use
                    cookies and similar technologies to collect
                    usage information.
                  </p>

                  <a
                    href="https://policies.google.com/privacy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="
                      mt-2 inline-block
                      underline underline-offset-4
                      opacity-70 hover:opacity-100
                    "
                  >
                    Google's Privacy Policy ↗
                  </a>
                </section>

                <section>
                  <h3 className="mb-3 font-medium">
                    04. Cookies and browser storage
                  </h3>

                  <p className="mb-4 opacity-65">
                    This website uses browser storage to remember
                    certain preferences and improve your browsing
                    experience.
                  </p>

                  <ul className="list-disc space-y-3 pl-5 opacity-65">
                    <li>
                      <strong className="font-medium text-[var(--foreground)]">
                        Theme preference:
                      </strong>{" "}
                      Your selected appearance (Original, Dark, or
                      Artistic) may be stored locally in your browser
                      so it remains consistent between visits.
                    </li>

                    <li>
                      <strong className="font-medium text-[var(--foreground)]">
                        Consent preference:
                      </strong>{" "}
                      Your cookie and analytics choices may be stored
                      locally to remember your decision.
                    </li>

                    <li>
                      <strong className="font-medium text-[var(--foreground)]">
                        Analytics:
                      </strong>{" "}
                      Google Analytics may use cookies and similar
                      technologies only after you grant analytics
                      consent.
                    </li>
                  </ul>

                  <p className="mt-4 opacity-65">
                    These preferences are stored in your browser
                    and are not used to identify you personally.
                    You can clear locally stored data through
                    your browser settings at any time.
                  </p>
                </section>

                <section>
                  <h3 className="mb-2 font-medium">
                    05. Third-party services
                  </h3>

                  <p className="opacity-65">
                    Google may process analytics information
                    according to its own privacy practices.
                    Please review Google's privacy policy for
                    additional information about its data practices.
                  </p>
                </section>

                <section>
                  <h3 className="mb-2 font-medium">
                    06. Your choices
                  </h3>

                  <p className="opacity-65">
                    You may reject optional analytics, withdraw
                    consent, or change your preferences at any
                    time through the Cookie Preferences control.
                  </p>
                </section>

                <section>
                  <h3 className="mb-2 font-medium">
                    07. Contact
                  </h3>

                  <p className="opacity-65">
                    For privacy-related questions or requests,
                    contact:
                  </p>

                  <a
                    href="mailto:vergarajohnbryan.dev@gmail.com"
                    className="
                      mt-2 inline-block
                      underline underline-offset-4
                    "
                  >
                    vergarajohnbryan.dev@gmail.com
                  </a>
                </section>
              </div>

              <p className="mt-6 text-[10px] uppercase tracking-widest opacity-35">
                Last updated: November 30, 2026
              </p>

              <button
                onClick={() => setView("consent")}
                className="
                  mt-6 w-full rounded-full
                  border border-[var(--border)]
                  px-6 py-3
                  text-sm transition-colors
                  hover:bg-[var(--foreground)]/5
                "
              >
                ← Back to choices
              </button>
            </>
          )}

          {/* PREFERENCES VIEW */}
          {view === "preferences" && (
            <>
              <p className="mb-3 text-xs uppercase tracking-[0.2em] opacity-40">
                Customize
              </p>

              <h2
                id="cookie-title"
                className="mb-5 text-3xl font-medium tracking-tight"
              >
                Your preferences.
              </h2>

              <div className="space-y-5">
                {/* ESSENTIAL STORAGE */}
                <div className="
                  flex items-start justify-between gap-4
                  border-b border-[var(--border)] pb-5
                ">
                  <div>
                    <h3 className="text-sm font-medium">
                      Essential storage
                    </h3>

                    <p className="mt-1 text-xs leading-relaxed opacity-50">
                      Remembers your cookie preference.
                      Always active.
                    </p>
                  </div>

                  <span className="text-xs opacity-50">
                    Required
                  </span>
                </div>

                {/* ANALYTICS */}
                <label className="
                  flex cursor-pointer items-start
                  justify-between gap-4
                ">
                  <div>
                    <h3 className="text-sm font-medium">
                      Analytics cookies
                    </h3>

                    <p className="mt-1 text-xs leading-relaxed opacity-50">
                      Helps understand website visits and
                      visitor interactions through Google Analytics.
                    </p>
                  </div>

                  <input
                    type="checkbox"
                    checked={analyticsEnabled}
                    onChange={(e) =>
                      setAnalyticsEnabled(e.target.checked)
                    }
                    className="mt-1 h-5 w-5 accent-current"
                  />
                </label>
              </div>

              <button
                onClick={() => saveConsent(analyticsEnabled)}
                className="
                  mt-8 w-full rounded-full
                  bg-[var(--foreground)] px-6 py-3.5
                  text-sm font-medium
                  text-[var(--background)]
                  transition-opacity hover:opacity-80
                "
              >
                Save preferences
              </button>

              <button
                onClick={() => setView("policy")}
                className="
                  mt-3 w-full py-3
                  text-xs uppercase
                  tracking-[0.18em] opacity-50
                  hover:opacity-100
                "
              >
                Review policy →
              </button>
            </>
          )}
        </div>

        {/* FIXED FOOTER */}
        <div className="
          shrink-0 border-t border-[var(--border)]
          px-5 py-4 sm:px-8
        ">
          <p className="
            text-center
  text-[10px] uppercase
  tracking-[0.15em] opacity-35
          ">
            Good design knows where to draw the line.
          </p>
        </div>
      </div>
    </div>
  );
}
