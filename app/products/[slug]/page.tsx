import { notFound } from "next/navigation";

import { products } from "@/app/data/product";
import ProductDetail from "./product-detail";

export const instant = false;

export function generateStaticParams() {
  return products.map((item) => ({ slug: item.slug }));
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = products.find((item) => item.slug === slug);

  if (!product) notFound();

  return <ProductDetail product={product} />;
}