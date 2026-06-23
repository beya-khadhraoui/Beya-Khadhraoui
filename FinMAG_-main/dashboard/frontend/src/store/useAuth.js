import { create } from "zustand";
import { persist } from "zustand/middleware";

const demoUser = {
  prenom: "Marie",
  nom: "Admin",
  initiales: "MA",
  poste: "Administratrice FinMAG",
};

export const useAuth = create()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,

      enterAsAdmin: () => {
        set({
          user: demoUser,
          isAuthenticated: true,
        });
      },

      logout: () => {
        set({ user: null, isAuthenticated: false });
      },
    }),
    {
      name: "finmag-auth",
      merge: (persistedState, currentState) => {
        const isAuthenticated =
          persistedState?.isAuthenticated ??
          persistedState?.state?.isAuthenticated;
        return {
          ...currentState,
          isAuthenticated: Boolean(isAuthenticated),
          user: isAuthenticated ? demoUser : null,
        };
      },
      partialize: (state) => ({
        isAuthenticated: state.isAuthenticated,
      }),
    },
  ),
);
