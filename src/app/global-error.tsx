"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

interface Props {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: Props) {
  useEffect(() => {
    // Error an Sentry senden
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="de">
      <body className="bg-neutral-950">
        <div className="flex items-center justify-center h-screen">
          <div className="bg-neutral-900 border border-red-800 rounded-2xl p-8 max-w-md w-full mx-4 text-center">
            <div className="w-14 h-14 rounded-full bg-red-950 flex items-center justify-center mx-auto mb-4">
              <svg className="w-7 h-7 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
              </svg>
            </div>
            <h2 className="text-white font-semibold text-lg mb-2">Etwas ist schiefgelaufen</h2>
            <p className="text-neutral-400 text-sm mb-1">
              {error.message || "Ein unerwarteter Fehler ist aufgetreten."}
            </p>
            {error.digest && (
              <p className="text-neutral-600 text-xs mb-4">Fehler-Code: {error.digest}</p>
            )}
            <div className="flex gap-3 justify-center mt-5">
              <button
                onClick={reset}
                className="bg-blue-600 hover:bg-blue-500 text-white font-medium px-5 py-2 rounded-lg text-sm transition"
              >
                Nochmal versuchen
              </button>
              <button
                onClick={() => (window.location.href = "/")}
                className="bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-medium px-5 py-2 rounded-lg text-sm transition"
              >
                Zur Startseite
              </button>
            </div>
          </div>
        </div>
      </body>
    </html>
  );
}
