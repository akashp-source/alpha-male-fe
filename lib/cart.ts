import { flyToCart } from "@/lib/fly-to-cart";
import { trackAddToCart } from "@/lib/analytics";

const API_URL =
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001";

function getGuestId() {
    let guestId = localStorage.getItem("guestId");

    if (!guestId) {
        guestId = crypto.randomUUID();
        localStorage.setItem("guestId", guestId);
    }

    return guestId;
}

export async function addToCart(
    productId: string,
    quantity = 1
) {
    if (!productId) {
        throw new Error("Product ID is required");
    }

    const token = localStorage.getItem("token");
    const guestId = getGuestId();

    const response = await fetch(`${API_URL}/cart/items`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "x-guest-id": guestId,
            ...(token
                ? { Authorization: `Bearer ${token}` }
                : {}),
        },
        body: JSON.stringify({
            productId,
            quantity,
        }),
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
        throw new Error(
            data?.message || "Unable to add product to cart"
        );
    }

    // Notify navbar and cart drawer
    window.dispatchEvent(new Event("cart-updated"));
    // Parcel flies from the button to the navbar cart.
    flyToCart();

    // GA4 add_to_cart (via GTM), with the product details from the returned cart.
    const line = (data?.items as { productId?: { _id?: string; name?: string; price?: number; category?: string }; unitPrice?: number }[] | undefined)
        ?.find((item) => item.productId?._id === productId);
    trackAddToCart({
        item_id: productId,
        item_name: line?.productId?.name || productId,
        item_category: line?.productId?.category,
        price: Number(line?.unitPrice ?? line?.productId?.price ?? 0),
        quantity,
    });

    return data;
}

/**
 * After login / sign-up: moves what this browser added to the cart as a
 * guest into the account's cart (backend POST /cart/merge). Never throws
 * and gives up after a few seconds: a failed merge must not block the login.
 */
export async function mergeGuestCart() {
    const token = localStorage.getItem("token");
    const guestId = localStorage.getItem("guestId");
    if (!token || !guestId) return;

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 8000);
    try {
        const response = await fetch(`${API_URL}/cart/merge`, {
            method: "POST",
            headers: {
                "x-guest-id": guestId,
                Authorization: `Bearer ${token}`,
            },
            signal: controller.signal,
        });
        // Navbar badge and cart drawer reload the (now merged) cart.
        if (response.ok) window.dispatchEvent(new Event("cart-updated"));
    } catch {
        // Ignored: the guest items stay in the guest cart.
    } finally {
        window.clearTimeout(timer);
    }
}

export async function getCart() {
    const token = localStorage.getItem("token");
    const guestId = getGuestId();

    const response = await fetch(`${API_URL}/cart`, {
        method: "GET",
        headers: {
            "x-guest-id": guestId,
            ...(token
                ? { Authorization: `Bearer ${token}` }
                : {}),
        },
        cache: "no-store",
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
        throw new Error(data?.message || "Unable to fetch cart");
    }

    return data;
}