
"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
    ShoppingCart,
    Menu,
    X,
    LogOut,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import CartDrawer from "../Cart/CartDrawer";
import NavbarSearch from "./NavbarSearch";
import { clearSession, getValidToken, tokenExpiresAt } from "@/lib/auth";

const API_URL =
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001";

const navLinks = [
    { name: "Home", href: "/" },
    { name: "Shop", href: "/shop" },
    // { name: "Combos", href: "/shop" },
    { name: "About", href: "/about" },
    { name: "Contact", href: "/contact" },
    { name: "Help", href: "/help" },
    { name: "Blog", href: "/blog" },
];

function AccountIcon() {
    return (
        <svg width={22} height={22} viewBox="0 0 24 24" aria-hidden="true" className="nav-icon nav-icon-account">
            <path
                d="M13.8 5.7a4.3 4.3 0 1 0-2.4 5.8M2.5 21v-1a5.5 5.5 0 0 1 5.5-5.5h2.5"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                strokeLinecap="round"
            />
            <path d="m20 6.5-7.5 9h4L15 22l8-9.5h-4z" fill="currentColor" />
        </svg>
    );
}

export default function Navbar() {
    const router = useRouter();
    const pathname = usePathname();

    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [isCartOpen, setIsCartOpen] = useState(false);
    const [cartCount, setCartCount] = useState(0);
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [hiddenWhileScrolling, setHiddenWhileScrolling] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const scrollStopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Desktop links: one shared navy pill that sits behind the current page's
    // link and slides under the hovered / focused one. Positions are measured
    // from the links themselves (no fixed widths).
    const activeLink = navLinks.findIndex((link) =>
        link.href === "/" ? pathname === "/" : pathname === link.href || pathname.startsWith(`${link.href}/`),
    );
    const pillRef = useRef<HTMLSpanElement>(null);
    // White copy of the links inside the pill, moved the opposite way so it stays
    // lined up with the real links: the text is white exactly where the pill is,
    // so the colour travels with the pill from one word to the next.
    const pillTextRef = useRef<HTMLSpanElement>(null);
    const linkRefs = useRef<(HTMLAnchorElement | null)[]>([]);
    const pillTarget = useRef(activeLink);

    /** Moves the pill under link `index` (-1 = hide it). Appearing from hidden: no slide. */
    const placePill = useCallback((index: number) => {
        pillTarget.current = index;
        const pill = pillRef.current;
        const text = pillTextRef.current;
        const link = index >= 0 ? linkRefs.current[index] : null;
        if (!pill || !text) return;
        if (!link) {
            pill.style.opacity = "0";
            return;
        }
        const hidden = pill.style.opacity !== "1";
        if (hidden) {
            pill.style.transition = "none";
            text.style.transition = "none";
        }
        pill.style.width = `${link.offsetWidth}px`;
        pill.style.transform = `translateX(${link.offsetLeft}px)`;
        text.style.transform = `translateX(${-link.offsetLeft}px)`;
        pill.style.opacity = "1";
        if (hidden) {
            void pill.offsetWidth; // apply the jump before turning the slide back on
            pill.style.transition = "";
            text.style.transition = "";
        }
    }, []);

    // Rest on the current page's link; re-measure on resize and once fonts load.
    useEffect(() => {
        placePill(activeLink);
        const remeasure = () => placePill(pillTarget.current);
        window.addEventListener("resize", remeasure);
        document.fonts?.ready.then(remeasure).catch(() => undefined);
        return () => window.removeEventListener("resize", remeasure);
    }, [activeLink, placePill]);

    const pillTo = (index: number) => placePill(index);
    const pillHome = () => placePill(activeLink);

    // Hide the navbar while the page is scrolling; bring it back 1s after scrolling stops.
    useEffect(() => {
        const SHOW_AFTER_MS = 1000;
        const TOP_OFFSET = 100; // always visible near the top of the page

        const handleScroll = () => {
            if (window.scrollY <= TOP_OFFSET) {
                if (scrollStopTimer.current) clearTimeout(scrollStopTimer.current);
                setHiddenWhileScrolling(false);
                return;
            }

            setHiddenWhileScrolling(true);

            if (scrollStopTimer.current) clearTimeout(scrollStopTimer.current);
            scrollStopTimer.current = setTimeout(() => {
                setHiddenWhileScrolling(false);
            }, SHOW_AFTER_MS);
        };

        window.addEventListener("scroll", handleScroll, { passive: true });

        return () => {
            window.removeEventListener("scroll", handleScroll);
            if (scrollStopTimer.current) clearTimeout(scrollStopTimer.current);
        };
    }, []);

    // Never hide while the mobile menu, cart drawer or search is open.
    const navbarHidden = hiddenWhileScrolling && !mobileMenuOpen && !isCartOpen && !searchOpen;

    // Check authentication: only a token that hasn't expired counts (an expired
    // one is removed), so "Sign out" / profile never show for a dead session.
    const checkAuth = useCallback(() => {
        setIsLoggedIn(getValidToken() !== null);
    }, []);

    // Tab left open: sign out in the navbar the moment the token expires.
    useEffect(() => {
        if (!isLoggedIn) return;
        const token = localStorage.getItem("token");
        const expiresAt = token ? tokenExpiresAt(token) : null;
        if (expiresAt === null) return;
        // setTimeout can't wait longer than ~24.8 days; logins last 3.
        const wait = Math.min(Math.max(expiresAt - Date.now(), 0), 2_000_000_000);
        const timer = window.setTimeout(() => {
            clearSession();
            setIsLoggedIn(false);
        }, wait);
        return () => window.clearTimeout(timer);
    }, [isLoggedIn]);

    // Logout
    const handleLogout = () => {
        clearSession();

        setIsLoggedIn(false);
        setMobileMenuOpen(false);

        router.replace("/user/login");
        router.refresh();
    };

    const fetchCartCount = useCallback(async () => {
        try {
            let guestId = localStorage.getItem("guestId");

            if (!guestId) {
                guestId = `guest_${crypto.randomUUID()}`;
                localStorage.setItem("guestId", guestId);
            }

            const token = getValidToken();

            let response = await fetch(`${API_URL}/cart`, {
                method: "GET",
                headers: {
                    "x-guest-id": guestId,
                    ...(token
                        ? { Authorization: `Bearer ${token}` }
                        : {}),
                },
                cache: "no-store",
            });

            // Token refused (signed out elsewhere, password changed, ...): sign out
            // here too and show the guest cart.
            if (response.status === 401 && token) {
                clearSession();
                setIsLoggedIn(false);
                response = await fetch(`${API_URL}/cart`, {
                    method: "GET",
                    headers: { "x-guest-id": guestId },
                    cache: "no-store",
                });
            }

            if (!response.ok) {
                throw new Error("Unable to fetch cart");
            }

            const data = await response.json();

            const totalItems = (data?.items || []).reduce(
                (total: number, item: { quantity?: number }) =>
                    total + (item.quantity || 0),
                0
            );

            setCartCount(totalItems);
        } catch (error) {
            console.error("Cart count error:", error);
        }
    }, []);

    // Initial authentication and cart check
    useEffect(() => {
        checkAuth();
        fetchCartCount();
    }, [checkAuth, fetchCartCount]);

    // Refresh authentication when login/logout happens
    useEffect(() => {
        const handleAuthChange = () => checkAuth();

        window.addEventListener("auth-updated", handleAuthChange);
        window.addEventListener("storage", handleAuthChange);

        return () => {
            window.removeEventListener("auth-updated", handleAuthChange);
            window.removeEventListener("storage", handleAuthChange);
        };
    }, [checkAuth]);

    // Refresh cart
    useEffect(() => {
        const handleCartUpdated = () => fetchCartCount();

        window.addEventListener("cart-updated", handleCartUpdated);

        return () => {
            window.removeEventListener("cart-updated", handleCartUpdated);
        };
    }, [fetchCartCount]);

    // Other pages (e.g. campaign pages) can open the cart drawer.
    useEffect(() => {
        const openCart = () => setIsCartOpen(true);

        window.addEventListener("open-cart", openCart);

        return () => {
            window.removeEventListener("open-cart", openCart);
        };
    }, []);

    return (
        // Only apply the translate class while hidden: any transform on the header would
        // become the containing block for the fixed-position CartDrawer inside it.
        <header
            className={`sticky top-0 z-50 w-full border-b border-[#eeeeee] bg-white transition-transform duration-300 ${navbarHidden ? "-translate-y-full" : ""}`}
        >
            {/* Phones: 65px tall (20% taller than tablet).
                Below lg: [menu + search] [logo, exactly centred] [account + cart].
                lg and up: [logo] [links] [search + account + cart].
                Two equal 1fr side columns keep the middle column centred on the page. */}
            <div className="mx-auto grid h-[65px] w-full max-w-[1800px] grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1 px-4 sm:h-[54px] sm:gap-2 sm:px-6 lg:px-10 md:h-[64px]">

                {/* Mobile Menu (far left) */}
                <button
                    type="button"
                    onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                    aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
                    aria-expanded={mobileMenuOpen}
                    aria-controls="mobile-navigation"
                    className="col-start-1 row-start-1 -ml-2 flex h-10 w-10 items-center justify-center justify-self-start text-brand-navy lg:hidden"
                >
                    {mobileMenuOpen ? (
                        <X size={25} />
                    ) : (
                        <Menu size={25} />
                    )}
                </button>

                {/* Logo */}
                <Link href="/" className="nav-logo col-start-2 row-start-1 flex min-w-0 shrink items-center gap-2.5 justify-self-center sm:gap-2 md:shrink-0 md:gap-3 lg:col-start-1 lg:justify-self-start">
                    <Image
                        src="https://alpha-male-mumbai.s3.ap-south-1.amazonaws.com/products/6af5afef82ff2dc6bab65f0b/829e6255-b908-44ea-bf27-f83631bcd332.webp"
                        alt="Alpha Male"
                        width={120}
                        height={120}
                        priority
                        // Larger than the old icon so the lion and its small lettering stay readable;
                        // still fits inside the bar height (65 / 54 / 64 px).
                        className="nav-logo-img h-[60px] w-[60px] shrink-0 object-contain sm:h-[50px] sm:w-[50px] md:h-[60px] md:w-[60px]"
                    />

                    {/* <Image
                        src="https://alpha-male-mumbai.s3.ap-south-1.amazonaws.com/products/6af5afef82ff2dc6bab65f0b/0aad9b66-6be4-424a-a1cc-95bc5f7ed0ed.webp"
                        alt="Alpha Male"
                        width={120}
                        height={120}
                        priority
                        // Larger than the old icon so the lion and its small lettering stay readable;
                        // still fits inside the bar height (65 / 54 / 64 px).
                        className="nav-logo-img h-[60px] w-[60px] shrink-0 object-contain sm:h-[50px] sm:w-[50px] md:h-[60px] md:w-[60px]"
                    /> */}

                    {/* Wordmark + tagline (DRIVE • STAMINA • ENERGY), centred under it like the logo artwork */}
                    {/* The name sets the width; the tagline (w-0 + min-w-full) is
                        stretched to exactly that width and can never be wider. */}
                    <span className="inline-flex min-w-0 flex-col leading-none">
                        <span className="truncate font-heading text-[15px] font-semibold leading-none tracking-[0.05em] text-brand-navy sm:text-base sm:tracking-[0.08em] md:text-[24px]">
                            ALPHA MALE
                        </span>
                        {/* Centred under the name with even gaps around the dots (like the
                            logo artwork); still capped to the name's width.
                            Phones: the words are spread edge to edge across the name's width
                            (justify-between, no fixed gaps), so the tagline is never wider
                            than "ALPHA MALE". */}
                        <span className="mt-1 flex w-0 min-w-full items-center justify-between whitespace-nowrap font-body text-[6.5px] font-semibold uppercase leading-none tracking-[0.08em] text-brand-navy sm:justify-center sm:gap-[0.9em] sm:text-[5.5px] sm:tracking-[0.12em] md:mt-1.5 md:text-[9px]">
                            <span>Drive</span>
                            <span aria-hidden="true">•</span>
                            <span>Stamina</span>
                            <span aria-hidden="true">•</span>
                            <span>Energy</span>
                        </span>
                    </span>
                </Link>

                {/* Desktop Navigation: shared sliding pill behind the links */}
                <nav
                    className="relative isolate hidden items-center gap-0.5 justify-self-center lg:col-start-2 lg:row-start-1 lg:flex xl:gap-1.5"
                    onMouseLeave={pillHome}
                    onBlur={(event) => {
                        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) pillHome();
                    }}
                >
                    <span ref={pillRef} aria-hidden="true" className="nav-pill pointer-events-none absolute left-0 top-0 z-10 h-full overflow-hidden rounded-full bg-[#1f2b4d] opacity-0">
                        {/* On top of the links (clicks go through): navy pill + the same row of words in white, lined up with the real ones */}
                        <span ref={pillTextRef} className="nav-pill-text absolute left-0 top-0 flex h-full items-center gap-0.5 whitespace-nowrap xl:gap-1.5">
                            {navLinks.map((link) => (
                                <span key={link.name} className="rounded-full px-3 py-2 font-body text-[15px] font-medium text-white xl:px-4 xl:text-base">
                                    {link.name}
                                </span>
                            ))}
                        </span>
                    </span>
                    {navLinks.map((link, index) => {
                        const active = index === activeLink;

                        return (
                            <Link
                                key={link.name}
                                ref={(el) => {
                                    linkRefs.current[index] = el;
                                }}
                                href={link.href}
                                aria-current={active ? "page" : undefined}
                                onMouseEnter={() => pillTo(index)}
                                onFocus={() => pillTo(index)}
                                // Grey; where the pill covers it, its white copy shows on top.
                                className="rounded-full px-3 py-2 font-body text-[15px] font-medium text-[#687080] xl:px-4 xl:text-base"
                            >
                                {link.name}
                            </Link>
                        );
                    })}
                </nav>

                {/* Right Actions */}
                {/* Below lg this wrapper is "contents": search goes to the left column
                    (next to the menu), account + cart to the right column. */}
                <div className="contents lg:col-start-3 lg:row-start-1 lg:flex lg:shrink-0 lg:items-center lg:justify-self-end lg:gap-3">

                    {/* Search (panel opens under the navbar) */}
                    <div className="col-start-1 row-start-1 ml-9 flex justify-self-start sm:ml-10 lg:ml-0">
                        <NavbarSearch
                            open={searchOpen}
                            onOpenChange={(open) => {
                                setSearchOpen(open);
                                if (open) setMobileMenuOpen(false);
                            }}
                        />
                    </div>

                    <div className="col-start-3 row-start-1 flex shrink-0 items-center justify-self-end gap-1.5 sm:gap-2 md:gap-3">

                        {/* Account */}
                        {isLoggedIn ? (
                            <div className="hidden items-center gap-2 md:flex">
                                <Link
                                    href="/user/profile"
                                    aria-label="My account"
                                    title="My account"
                                    className="nav-icon-btn flex h-11 w-11 items-center justify-center rounded-full border border-[#e0e5ed] text-brand-navy md:h-[46px] md:w-[46px]"
                                >
                                    <AccountIcon />
                                </Link>

                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="nav-icon-btn nav-signout hidden items-center gap-2 rounded-full border border-[#e0e5ed] px-4 py-2.5 text-sm font-semibold text-brand-navy sm:flex"
                                >
                                    <LogOut size={17} className="nav-icon nav-icon-signout" />
                                    Sign out
                                </button>
                            </div>
                        ) : (
                            <Link
                                href="/user/login"
                                aria-label="Sign in"
                                title="Sign in"
                                className="nav-icon-btn hidden h-11 w-11 items-center justify-center rounded-full border border-[#e0e5ed] text-brand-navy md:flex md:h-[46px] md:w-[46px]"
                            >
                                <AccountIcon />
                            </Link>
                        )}

                        {/* Cart */}
                        <button
                            type="button"
                            onClick={() => {
                                setIsCartOpen(true);
                                fetchCartCount();
                            }}
                            aria-label={`Open cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}`}
                            aria-haspopup="dialog"
                            aria-expanded={isCartOpen}
                            className="nav-cart relative flex h-9 shrink-0 items-center gap-1.5 overflow-hidden rounded-full bg-brand-navy px-2.5 text-white sm:h-11 sm:gap-2 sm:px-3 md:h-[46px] md:gap-3 md:px-6"
                        >
                            <ShoppingCart size={21} strokeWidth={1.8} aria-hidden="true" className="nav-cart-icon size-[18px] sm:size-[21px]" />

                            <span aria-hidden="true" className="hidden font-body text-sm font-semibold md:inline md:text-base">
                                Cart
                            </span>

                            <span aria-hidden="true" className="nav-cart-badge flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-[10px] font-bold text-brand-navy md:h-6 md:min-w-6 md:px-1.5 md:text-xs">
                                {cartCount}
                            </span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Mobile Navigation */}
            {mobileMenuOpen && (
                <nav id="mobile-navigation" aria-label="Main menu" className="border-t border-gray-100 bg-white px-6 py-4 shadow-lg lg:hidden">
                    <div className="flex flex-col">
                        {navLinks.map((link) => {
                            const active =
                                link.href === "/"
                                    ? pathname === "/"
                                    : pathname === link.href ||
                                    pathname.startsWith(`${link.href}/`);

                            return (
                                <Link
                                    key={link.name}
                                    href={link.href}
                                    onClick={() => setMobileMenuOpen(false)}
                                    className={`border-b border-gray-100 py-4 font-body text-sm font-semibold ${active
                                        ? "text-success-green"
                                        : "text-[#273449]"
                                        }`}
                                >
                                    {link.name}
                                </Link>
                            );
                        })}

                        {/* Mobile Account Actions */}
                        {isLoggedIn ? (
                            <>
                                <Link
                                    href="/user/profile"
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="border-b border-gray-100 py-4 text-sm font-semibold text-[#273449]"
                                >
                                    My Account
                                </Link>

                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="flex items-center gap-2 py-4 text-left text-sm font-semibold text-red-600"
                                >
                                    <LogOut size={17} />
                                    Sign out
                                </button>
                            </>
                        ) : (
                            <Link
                                href="/user/login"
                                onClick={() => setMobileMenuOpen(false)}
                                className="border-b border-gray-100 py-4 text-sm font-semibold text-success-green"
                            >
                                Sign in / Register
                            </Link>
                        )}
                    </div>
                </nav>
            )}

            {/* Cart Drawer */}
            <CartDrawer
                isOpen={isCartOpen}
                onClose={() => setIsCartOpen(false)}
                onCheckout={() => {
                    setIsCartOpen(false);
                    router.push("/checkout");
                }}
            />
        </header>
    );
}
