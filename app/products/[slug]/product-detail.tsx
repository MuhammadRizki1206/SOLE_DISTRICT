"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import SizeGuideModal from "./size-guide-modal";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  ShieldCheck,
  Truck,
  RotateCcw,
  Check,
  Zap,
} from "lucide-react";
import { useUI } from "@/app/components/ui-provider";

import { products } from "@/app/data/product";
import { Product } from "@/app/types";
import { useCartStore } from "@/app/stores/cart.store";
import { useWishlistStore } from "@/app/stores/whislist-store";

const formatPrice = (price: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(price);

export default function ProductDetail({ product }: { product: Product }) {
  const router = useRouter();

  const [selectedSize, setSelectedSize] = useState<number | null>(null);
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [showSizeGuide, setShowSizeGuide] = useState(false);

  const addItem = useCartStore((state) => state.addItem);
  const toggleWishlist = useWishlistStore((state) => state.toggleItem);
  const wishlistItems = useWishlistStore((state) => state.items);

  const images = product.images?.length ? product.images : [product.image];

  const stock = product.stock ?? 8;
  const isWishlisted = wishlistItems.some((item) => item.id === product.id);

  const relatedProducts = products
    .filter((item) => item.id !== product.id && item.brand === product.brand)
    .slice(0, 4);
    const { toast, dialog } = useUI();

  // Shared validation for Add to Bag and Buy Now.
  // Returns the selected size if valid, otherwise shows an alert and returns null.
  const validateSelection = (): number | null => {
  if (!selectedSize) {
    toast({
      tone: "warning",
      title: "Select your size",
      message: "Please choose your sneaker size first.",
    });
    return null;
  }

  if (quantity > stock) {
    toast({
      tone: "error",
      title: "Insufficient stock",
      message: `Only ${stock} pairs are available.`,
    });
    return null;
  }

  return selectedSize;
};

  const addToCartItems = (size: number) => {
    // Add one at a time so quantity and stock can be validated.
    for (let i = 0; i < quantity; i++) {
      addItem(product, size);
    }
  };

 const handleAddToCart = async () => {
  const size = validateSelection();
  if (!size) return;

  addToCartItems(size);

  const viewBag = await dialog({
    tone: "success",
    title: "Added to bag",
    message: `${quantity} pair(s) of ${product.name} added successfully.`,
    confirmText: "View bag",
    cancelText: "Continue shopping",
  });

  if (viewBag) router.push("/cart");
};

  const handleBuyNow = () => {
    const size = validateSelection();
    if (!size) return;

    addToCartItems(size);
    router.push("/cart");
  };

  const handleWishlist = () => {
  toggleWishlist(product);

  toast({
    tone: isWishlisted ? "info" : "success",
    title: isWishlisted ? "Removed from wishlist" : "Added to wishlist",
    duration: 1800,
  });
};

  return (
    <main className="min-h-screen bg-[#f5f5f2] text-[#171717]">
      {/* Breadcrumb */}
      <div className="mx-auto max-w-360 px-5 pt-7 md:px-10">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-black/50 transition hover:text-black"
        >
          <ArrowLeft size={15} />
          Back to shop
        </Link>
      </div>

      {/* Product Section */}
      <section className="mx-auto grid max-w-360 grid-cols-1 gap-9 px-5 py-8 md:grid-cols-2 md:gap-14 md:px-10 md:py-12">
        {/* Gallery */}
        <div>
          <div className="relative aspect-4/4.5 overflow-hidden bg-[#e9e9e5]">
            <Image
              src={images[activeImage]}
              alt={product.name}
              fill
              priority
              unoptimized
              className="object-cover transition duration-500"
              sizes="(max-width: 768px) 100vw, 50vw"
            />

            {product.isNew && (
              <span className="absolute left-5 top-5 bg-[#c7f36b] px-4 py-2 text-[10px] font-black uppercase tracking-widest">
                New Drop
              </span>
            )}

            <button
              onClick={handleWishlist}
              aria-label="Toggle wishlist"
              className="absolute right-5 top-5 flex h-11 w-11 items-center justify-center rounded-full bg-white transition hover:bg-[#c7f36b]"
            >
              <Heart size={19} fill={isWishlisted ? "#171717" : "none"} />
            </button>
          </div>

          {images.length > 1 && (
            <div className="mt-4 grid grid-cols-4 gap-3">
              {images.map((image, index) => (
                <button
                  key={image + index}
                  onClick={() => setActiveImage(index)}
                  className={`relative aspect-square overflow-hidden bg-[#e9e9e5] ${
                    activeImage === index
                      ? "border-2 border-black"
                      : "border border-transparent"
                  }`}
                >
                  <Image
                    src={image}
                    alt={`${product.name} view ${index + 1}`}
                    fill
                    unoptimized
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          <div className="mt-6 grid grid-cols-3 gap-3 border-y border-black/10 py-5">
            <div className="text-center">
              <ShieldCheck className="mx-auto mb-2" size={20} />
              <p className="text-[9px] font-bold uppercase tracking-wider">
                Quality Checked
              </p>
            </div>
            <div className="text-center">
              <Truck className="mx-auto mb-2" size={20} />
              <p className="text-[9px] font-bold uppercase tracking-wider">
                Fast Delivery
              </p>
            </div>
            <div className="text-center">
              <RotateCcw className="mx-auto mb-2" size={20} />
              <p className="text-[9px] font-bold uppercase tracking-wider">
                Easy Returns
              </p>
            </div>
          </div>
        </div>

        {/* Product Information */}
        <div className="flex flex-col pt-2 md:pt-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-[3px] text-[#8cae38]">
              {product.brand}
            </span>

            <span className="text-[10px] font-bold uppercase tracking-wider text-black/40">
              SKU: SD-{product.id.padStart(4, "0")}
            </span>
          </div>

          <h1 className="mt-5 text-4xl font-black uppercase leading-[1.05] tracking-[-2px] md:text-6xl">
            {product.name}
          </h1>

          <p className="mt-4 text-xs font-bold uppercase tracking-widest text-black/40">
            {product.category} / Unisex
          </p>

          <div className="mt-7 border-y border-black/10 py-6">
            <p className="text-xs font-bold uppercase tracking-widest text-black/40">
              Retail Price
            </p>
            <p className="mt-2 text-3xl font-black tracking-tight">
              {formatPrice(product.price)}
            </p>
          </div>

          <div className="mt-7">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-widest">
                Select Size (EU)
              </h3>
              <button
  type="button"
  onClick={() => setShowSizeGuide(true)}
  className="text-[10px] font-bold uppercase underline"
>
  Size Guide
</button>
            </div>

            <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-6">
              {product.sizes.map((size) => (
                <button
                  key={size}
                  onClick={() => setSelectedSize(size)}
                  className={`h-12 border text-xs font-black transition ${
                    selectedSize === size
                      ? "border-black bg-black text-white"
                      : "border-black/15 bg-transparent hover:border-black"
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>

            {selectedSize && (
              <p className="mt-3 flex items-center gap-2 text-xs font-bold text-[#71952a]">
                <Check size={14} />
                EU {selectedSize} selected
              </p>
            )}
          </div>

          {/* Stock */}
          <div className="mt-7 flex items-center justify-between border-t border-black/10 pt-5">
            <span className="text-xs font-bold uppercase tracking-widest">
              Availability
            </span>
            <span
              className={`text-xs font-black uppercase ${
                stock > 0 ? "text-[#71952a]" : "text-red-600"
              }`}
            >
              {stock > 0 ? `${stock} pairs available` : "Sold out"}
            </span>
          </div>

          {/* Quantity */}
          <div className="mt-6 flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-widest">
              Quantity
            </span>

            <div className="flex items-center border border-black/20">
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                className="flex h-11 w-11 items-center justify-center disabled:opacity-30"
                aria-label="Decrease quantity"
              >
                <Minus size={15} />
              </button>

              <span className="w-9 text-center text-sm font-black">
                {quantity}
              </span>

              <button
                onClick={() => setQuantity((q) => Math.min(stock, q + 1))}
                disabled={quantity >= stock}
                className="flex h-11 w-11 items-center justify-center disabled:opacity-30"
                aria-label="Increase quantity"
              >
                <Plus size={15} />
              </button>
            </div>
          </div>

          {/* Actions */}
          <div className="mt-7 flex flex-col gap-3">
            <button
              onClick={handleBuyNow}
              disabled={stock <= 0}
              className="flex h-14 items-center justify-center gap-3 bg-[#c7f36b] text-xs font-black uppercase tracking-widest text-black transition hover:bg-[#b5e556] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Zap size={18} />
              Buy now — {formatPrice(product.price * quantity)}
            </button>

            <button
              onClick={handleAddToCart}
              disabled={stock <= 0}
              className="flex h-14 items-center justify-center gap-3 bg-[#171717] text-xs font-black uppercase tracking-widest text-white transition hover:bg-black/80 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ShoppingBag size={18} />
              Add to bag
            </button>

            <button
              onClick={handleWishlist}
              className="flex h-14 items-center justify-center gap-3 border border-black/20 text-xs font-black uppercase tracking-widest transition hover:border-black"
            >
              <Heart size={18} fill={isWishlisted ? "#171717" : "none"} />
              {isWishlisted ? "Remove Wishlist" : "Add to Wishlist"}
            </button>
          </div>

          {/* Description */}
          <div className="mt-10 border-t border-black/10 pt-7">
            <h3 className="text-xs font-black uppercase tracking-widest">
              Product Description
            </h3>
            <p className="mt-4 text-sm leading-7 text-black/60">
              {product.description ||
                `${product.name} by ${product.brand}. Designed for everyday wear, combining iconic sneaker aesthetics with versatile streetwear styling.`}
            </p>

            <div className="mt-6 grid grid-cols-2 gap-4 text-xs">
              <div>
                <p className="text-black/40">Brand</p>
                <p className="mt-1 font-black">{product.brand}</p>
              </div>
              <div>
                <p className="text-black/40">Colorway</p>
                <p className="mt-1 font-black">
                  {product.colorway || "Classic Edition"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mx-auto max-w-360 px-5 pb-24 md:px-10">
          <div className="mb-8 flex items-end justify-between">
            <div>
              <p className="mb-2 text-[10px] font-black uppercase tracking-[3px] text-[#8cae38]">
                Keep exploring
              </p>
              <h2 className="text-3xl font-black uppercase tracking-[-1px]">
                More from {product.brand}
              </h2>
            </div>

            <Link
              href="/"
              className="hidden items-center gap-2 text-[10px] font-black uppercase tracking-widest md:flex"
            >
              View all <ArrowUpRight size={15} />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {relatedProducts.map((item) => (
              <Link
                href={`/products/${item.slug}`}
                key={item.id}
                className="group"
              >
                <div className="relative aspect-4/5 overflow-hidden bg-[#e9e9e5]">
                  <Image
                    src={item.image}
                    alt={item.name}
                    fill
                    unoptimized
                    className="object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>

                <p className="mt-3 text-[10px] font-bold uppercase tracking-widest text-black/40">
                  {item.brand}
                </p>
                <h3 className="mt-1 text-xs font-black uppercase">
                  {item.name}
                </h3>
                <p className="mt-2 text-sm font-bold">
                  {formatPrice(item.price)}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
      {showSizeGuide && (
  <SizeGuideModal
    availableSizes={product.sizes}
    selectedSize={selectedSize}
    onSelect={setSelectedSize}
    onClose={() => setShowSizeGuide(false)}
  />
)}
    </main>
  );
}