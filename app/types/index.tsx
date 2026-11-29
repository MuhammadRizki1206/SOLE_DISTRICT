
export type Product = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  image: string;
  images?: string[];
  sizes: number[];
  stock?: number;
  description?: string;
  colorway?: string;
  isNew?: boolean;
  isPopular?: boolean;
};

export type CartItem = {
  product: Product;
  size: number;
  quantity: number;
};
