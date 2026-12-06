# `src/lib`

Browser-side client utilities (`analyzeClient.ts` typed fetch wrapper and `preferences.ts` cookie persistence for UI language and Simple Mode).

Dependency rule: runs strictly in client/isomorphic contexts; may import `@/contracts` and `@/content`, never `@/services`, `@/providers`, or server `@/config`.
