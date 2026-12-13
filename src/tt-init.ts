interface TrustedTypePolicyFactory {
  defaultPolicy?: { name: string } | null;
  createPolicy: (
    name: string,
    rules: {
      createHTML?: (input: string) => string;
      createScriptURL?: (input: string) => string;
      createScript?: (input: string) => string;
    },
  ) => unknown;
}

declare global {
  interface Window {
    trustedTypes?: TrustedTypePolicyFactory;
  }
}

if (typeof window !== "undefined" && window.trustedTypes && !window.trustedTypes.defaultPolicy) {
  try {
    window.trustedTypes.createPolicy("default", {
      createHTML: (input: string) =>
        input
          .replace(/<(script|iframe|object|embed)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
          .replace(/<(script|iframe|object|embed)\b[^>]*\/?>/gi, "")
          .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, ""),
      createScriptURL: (input: string) => {
        const parsed = new URL(input, window.location.origin);
        if (parsed.origin === window.location.origin) {
          return parsed.href;
        }
        throw new TypeError(`Blocked untrusted script URL: ${input}`);
      },
    });
  } catch {
    // Policy already exists or Trusted Types creation restricted by host environment
  }
}

export {};
