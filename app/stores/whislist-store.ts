
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { Product } from "@/app/types";

type WishlistStore = {
  items: Product[];
  toggleItem: (product: Product) => void;
  removeItem: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
  clearWishlist: () => void;
};

export const useWishlistStore = create<WishlistStore>()(
  persist(
    (set, get) => ({
      items: [],

      toggleItem: (product) => {
        const exists = get().items.some(
          (item) => item.id === product.id
        );

        if (exists) {
          set((state) => ({
            items: state.items.filter(
              (item) => item.id !== product.id
            ),
          }));
        } else {
          set((state) => ({
            items: [...state.items, product],
          }));
        }
      },

      removeItem: (productId) =>
        set((state) => ({
          items: state.items.filter(
            (item) => item.id !== productId
          ),
        })),

      isWishlisted: (productId) =>
        get().items.some((item) => item.id === productId),

      clearWishlist: () => set({ items: [] }),
    }),
    {
      name: "sole-district-wishlist",
      storage: createJSONStorage(() => localStorage),
    }
  )
);
