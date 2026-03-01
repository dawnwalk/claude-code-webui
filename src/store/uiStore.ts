import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface UIStore {
  // Theme
  darkMode: boolean;
  toggleDarkMode: () => void;

  // Sidebar
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;

  // Current session
  currentSessionId: string | null;
  setCurrentSessionId: (id: string | null) => void;
}

export const useUIStore = create<UIStore>()(
  persist(
    (set) => ({
      // Theme
      darkMode: false,
      toggleDarkMode: () =>
        set((state) => ({ darkMode: !state.darkMode })),

      // Sidebar
      sidebarOpen: true,
      setSidebarOpen: (open) => set({ sidebarOpen: open }),
      toggleSidebar: () =>
        set((state) => ({ sidebarOpen: !state.sidebarOpen })),

      // Current session
      currentSessionId: null,
      setCurrentSessionId: (id) => set({ currentSessionId: id }),
    }),
    {
      name: 'claude-code-ui-storage',
    }
  )
);
