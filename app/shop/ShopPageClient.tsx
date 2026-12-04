"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import ShopProducts from "@/Components/Shop/ShopProducts";
import Navbar from "@/Components/Home/NavBar";
import { shopFilters, type ShopListing } from "@/lib/shop-listing";

type CartItem = {
    _id: string;
    name: string;
    price: number;
    quantity: number;
};

/** `initialListing`: first page of products loaded on the server (null = load in the browser). */
export default function ShopPageClient({ initialListing = null }: { initialListing?: ShopListing | null }) {
    const [cart, setCart] = useState<CartItem[]>([]);

    const handleAddToCart = (product: any) => {
        setCart((previousCart) => {
            const existing = previousCart.find(
                (item) => item._id === product._id
            );

            if (existing) {
                return previousCart.map((item) =>
                    item._id === product._id
                        ? { ...item, quantity: item.quantity + 1 }
                        : item
                );
            }

            return [
                ...previousCart,
                {
                    _id: product._id,
                    name: product.name,
                    price: product.price,
                    quantity: 1,
                },
            ];
        });

        alert(`${product.name} added to cart!`);
    };

    return (
        <>
            <Navbar />
            {/* useSearchParams needs a Suspense boundary */}
            <Suspense fallback={null}>
                <ShopWithSearch onAddToCart={handleAddToCart} initialListing={initialListing} />
            </Suspense>
        </>
    );
}

// Reads ?search= (navbar search) and ?category= (homepage "Browse by
// category"). The key remounts the list when either changes, so it starts
// fresh at page 1.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function ShopWithSearch({ onAddToCart, initialListing }: { onAddToCart: (product: any) => void; initialListing: ShopListing | null }) {
    const params = useSearchParams();
    // Same parsing as the server page: ?search=, ?category= (a slug or a
    // comma list such as "condoms,lube") and ?bestSellers=1.
    const { search, category } = shopFilters((name) => params.get(name));
    return (
        <ShopProducts
            key={`${search}|${category}`}
            initialSearch={search}
            initialCategory={category}
            initialListing={initialListing}
            onAddToCart={onAddToCart}
        />
    );
}