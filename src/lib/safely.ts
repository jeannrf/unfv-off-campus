import { unstable_rethrow } from "next/navigation";

type State = { ok?: boolean; message?: string };

const LOST = "No pudimos confirmar el cambio. Revisa tu conexión y recarga la página para ver si se guardó antes de repetirlo.";

/**
 * Wraps a server action used with useActionState. Without it, a lost
 * connection replaces the whole page with an error and what was typed is gone.
 */
export const safely = <S extends State>(action: (state: S, form: FormData) => Promise<S>) =>
  async (state: S, form: FormData): Promise<S> => {
    try {
      return await action(state, form);
    } catch (e) {
      unstable_rethrow(e); // redirects are thrown too
      return { ok: false, message: LOST } as S;
    }
  };
