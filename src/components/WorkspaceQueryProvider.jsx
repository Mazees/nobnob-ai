"use client";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  QueryCache,
  MutationCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { createClient } from "@/utils/supabase/client";
import { createQueryKeys } from "@/features/posts/queryKeys";
const WorkspaceContext = createContext(null);
export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error("Konteks pengguna tidak tersedia.");
  return context;
}
export function WorkspaceQueryProvider({ user, business, children }) {
  const [valid, setValid] = useState(true);
  const [client] = useState(() => {
    const onError = (error) => {
      if (error.status === 401 || error.code === "ONBOARDING_REQUIRED") {
        setValid(false);
        window.dispatchEvent(new Event("nobnob:logout"));
        window.location.replace(
          error.code === "ONBOARDING_REQUIRED" ? "/onboarding" : "/login",
        );
      }
    };
    return new QueryClient({
      queryCache: new QueryCache({ onError }),
      mutationCache: new MutationCache({ onError }),
      defaultOptions: {
        queries: {
          staleTime: 30000,
          retry: (count, error) =>
            ![401, 403, 404, 409, 422].includes(error.status) && count < 1,
        },
        mutations: { retry: false },
      },
    });
  });
  const queryKeys = useMemo(() => createQueryKeys(user.id), [user.id]);
  useEffect(() => {
    let stopped = false;
    const clear = () => {
      setValid(false);
      void client.cancelQueries();
      client.clear();
    };
    const leave = () => {
      clear();
      window.location.replace("/login");
    };
    const storage = (event) => {
      if (event.key === "nobnob:session-changed") leave();
    };
    const check = async () => {
      try {
        const response = await fetch("/api/me", {
          credentials: "same-origin",
          cache: "no-store",
        });
        const result = await response.json();
        if (stopped) return;
        if (
          response.status === 401 ||
          (response.ok && result.data.user.id !== user.id)
        )
          leave();
        else if (response.ok && !result.data.onboardingCompleted) {
          clear();
          window.location.replace("/onboarding");
        }
      } catch {
        /* a network failure does not prove that the user signed out */
      }
    };
    const {
      data: { subscription },
    } = createClient().auth.onAuthStateChange((event, session) => {
      if (
        event === "SIGNED_OUT" ||
        (session?.user?.id && session.user.id !== user.id)
      )
        leave();
    });
    window.addEventListener("nobnob:logout", clear);
    window.addEventListener("storage", storage);
    window.addEventListener("focus", check);
    return () => {
      stopped = true;
      subscription.unsubscribe();
      window.removeEventListener("nobnob:logout", clear);
      window.removeEventListener("storage", storage);
      window.removeEventListener("focus", check);
      void client.cancelQueries();
      client.clear();
    };
  }, [client, user.id]);
  if (!valid)
    return (
      <p role="status" className="p-6 text-sm text-muted">
        Memperbarui sesi…
      </p>
    );
  return (
    <WorkspaceContext.Provider value={{ user, business, queryKeys }}>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </WorkspaceContext.Provider>
  );
}
