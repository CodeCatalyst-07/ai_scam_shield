import { z } from "zod";

// Configure Zod v4 `jitless` before any schema construction runs in a browser context
// so strict CSP without `'unsafe-eval'` never logs a `securitypolicyviolation` during `new Function("")` probing.
if (typeof window !== "undefined") {
  z.config({ jitless: true });
}
