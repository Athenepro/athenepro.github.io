import type { ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { createQueryClient } from "@/lib/query/client";

export function queryScope() {
  const client = createQueryClient();
  client.setDefaultOptions({
    queries: {
      ...client.getDefaultOptions().queries,
      retry: false,
      gcTime: Infinity,
    },
  });
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
  }
  return { client, wrapper: Wrapper };
}
export function staffSession(uid = "staff-1") {
  return {
    status: "authenticated",
    user: { uid },
    client: {
      app: { options: { projectId: "demo" } },
      firestore: {},
      storage: {},
    },
  };
}
