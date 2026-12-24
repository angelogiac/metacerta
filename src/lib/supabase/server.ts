import { boundedFetch } from "./session";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseConfig } from "./config";

export async function createClient() {
  const store = await cookies();
  const { url, key } = supabaseConfig();

  return createServerClient(url, key, {
    global: { fetch: boundedFetch },
    cookies: {
      getAll: () => store.getAll(),
      setAll(values) {
        try {
          for (const { name, value, options } of values) {
            store.set(name, value, options);
          }
        } catch (error) {
          // Server Components só leem cookies. O proxy persiste a renovação.
          if (!(error instanceof Error && error.message.includes("Cookies can only be modified"))) {
            throw error;
          }
        }
      },
    },
  });
}
