import { Suspense } from "react";

import Navbar from "./NavBar";
import HeroBanner from "./Banner";
import HeroSlider, { type HeroBannerData } from "./HeroSlider";
import type { Product } from "@/types/product";
import AllProductsSection from "./AllProductsSection";
import BestSellers from "./BestSellers";
// import FeaturedProducts from "./FeaturedProducts"; // Previous homepage hero carousel, retained for reference.
// import HomeHeroCarousel from "./HomeHeroCarousel"; // Previous replacement concept.
// import FeaturedConceptA from "./FeaturedConceptA"; // Card track concept, not used.
// import FeaturedConceptB from "./FeaturedConceptB"; // Spotlight concept, not used.
import FeaturedConceptC from "./FeaturedConceptC";
import BrowseByCategory, { type BrowseCategory } from "./BrowseByCategory";
import ShopCategoryRow, { type CategoryRowItem } from "./ShopCategoryRow";
import ShopCollections from "./ShopCollections";
import ProductPicks from "./ProductPicks";
import LifestyleBanner from "./LifestyleBanner";
import TrustMarquee from "./TrustMarquee";
import FAQ from "../Faqs";
import AskAlpha from "../AskAlpha";
import TrustSection from "./TrustSection";
import ExpertsSection from "./ExpertsSection";
// import FooterPage from "../Footer"; (replaced by FooterV2 in app/layout.tsx)
import HomeComparisons from "./HomeComparisons";
import BrandValues from "./BrandValues";
import DeliveryBanner from "../DeliveryBanner";
import OurStandard from "../OurStandard";
import VideoTestimonials from "../VideoTestimonials";
import SeoIntro from "./SeoIntro";
import { productFetchOptions } from "@/lib/product-cache";
import { fetchFeaturedProducts, fetchProductCards } from "@/lib/product-api";
import { toFeaturedProducts, type FeaturedProduct } from "@/lib/featured-products";

const API_URL =
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001";

// First page of "All products" only: the section pages and filters itself
// in the browser, so loading every product here was wasted work.
// Must match AllProductsSection's PAGE_SIZE.
const ALL_PRODUCTS_PAGE_SIZE = 12;

async function getProducts(): Promise<{ products: Product[]; total: number }> {
    try {
        // Card fields only (~10x smaller; it's embedded in the page HTML).
        // Falls back to the full GET /product on an older backend.
        const response = await fetchProductCards(
            API_URL,
            `page=1&limit=${ALL_PRODUCTS_PAGE_SIZE}`,
            productFetchOptions,
        );

        if (!response.ok) throw new Error("Failed to fetch products");

        const data = await response.json();
        const products: Product[] = data.products || [];
        return { products, total: data.pagination?.total ?? products.length };
    } catch (error) {
        console.error("Product fetching error:", error);
        return { products: [], total: 0 };
    }
}

// Featured slider, fetched here so it renders with the page (null = let the
// slider fetch in the browser as before).
async function getFeaturedProducts(): Promise<FeaturedProduct[] | null> {
    try {
        // Slider fields only; falls back to the full GET /product/hero on an older backend.
        const response = await fetchFeaturedProducts(API_URL, productFetchOptions);
        if (!response.ok) throw new Error(`API Error: ${response.status}`);
        return toFeaturedProducts(await response.json());
    } catch (error) {
        console.error("Featured products error:", error);
        return null;
    }
}

// Best sellers strip; an error just hides the section.
async function getBestSellers(): Promise<Product[]> {
    try {
        const response = await fetch(`${API_URL}/product/best-sellers`, productFetchOptions);
        if (!response.ok) throw new Error("Failed to fetch best sellers");
        const data = await response.json();
        return Array.isArray(data.products) ? data.products : [];
    } catch (error) {
        console.error("Best sellers fetching error:", error);
        return [];
    }
}

type HomeComparisonSide = { productId: string; image: string; label: string; href: string };
type HomeComparison = {
    _id: string;
    title: string;
    description: string;
    left: HomeComparisonSide;
    right: HomeComparisonSide;
};

// "Find Your Alpha" blocks (home_comparisons collection). The backend only
// returns blocks whose two products are active; an error hides the section.
async function getHomeComparisons(): Promise<HomeComparison[]> {
    try {
        // Cached like the product lists (was no-store, which made the whole
        // homepage wait on the backend on every visit). Public, non-personal
        // data; refreshed within PRODUCT_REVALIDATE_SECONDS or when a product changes.
        const response = await fetch(`${API_URL}/home-comparisons`, productFetchOptions);
        if (!response.ok) throw new Error("Failed to fetch comparisons");
        const data = await response.json();
        return Array.isArray(data.comparisons) ? data.comparisons : [];
    } catch (error) {
        console.error("Home comparisons fetching error:", error);
        return [];
    }
}

/** Hero banner changes in admin show on the homepage within this many seconds. */
const HERO_REVALIDATE_SECONDS = 60;

// Live homepage hero banners from admin (Website → Hero banners), in the
// admin's order. [] = none live, or the request failed: the built-in banner
// shows instead. (An older backend sends only `banner`.)
async function getHeroBanners(): Promise<HeroBannerData[]> {
    try {
        const response = await fetch(`${API_URL}/hero-banners/active`, { next: { revalidate: HERO_REVALIDATE_SECONDS } });
        if (!response.ok) throw new Error(`API Error: ${response.status}`);
        const data = await response.json();
        const list: HeroBannerData[] = Array.isArray(data?.banners) ? data.banners : data?.banner ? [data.banner] : [];
        return list.filter((banner) => Array.isArray(banner?.images) && banner.images.some((image) => image?.url));
    } catch (error) {
        console.error("Hero banner error:", error);
        return [];
    }
}

// Active categories and admin artwork shared by the homepage category sections.
async function getHomeCategories(): Promise<{
    categories: (BrowseCategory & CategoryRowItem)[];
    shopIcons: { allProducts?: string; bestSellers?: string };
}> {
    try {
        const response = await fetch(`${API_URL}/categories`, productFetchOptions);
        if (!response.ok) throw new Error(`API Error: ${response.status}`);
        const data = await response.json();
        return {
            categories: Array.isArray(data.categories) ? data.categories : [],
            shopIcons: data.shopIcons && typeof data.shopIcons === "object" ? data.shopIcons : {},
        };
    } catch (error) {
        console.error("Categories error:", error);
        return { categories: [], shopIcons: {} };
    }
}

// -----------------------------------------
// Data sections. Each loads on its own inside <Suspense>, so the navbar,
// hero and the static sections show straight away instead of the whole page
// (all 5 requests) blocking: before, only the layout's footer showed until
// every request finished.
// -----------------------------------------

async function HeroSection() {
    const banners = await getHeroBanners();
    // Exactly one <h1> on the page: the built-in banner and the slider's first
    // slide (when it has a title) render their own; otherwise add a hidden one.
    const firstImage = banners[0]?.images?.find((image) => image?.url?.trim());
    const firstSlideHasTitle = Boolean(firstImage?.title?.trim() || banners[0]?.title?.trim());
    return banners.length ? (
        <>
            {!firstSlideHasTitle && (
                <h1 className="sr-only">Alpha Male: Buy Condoms &amp; Men&apos;s Sexual Wellness Products Online in India</h1>
            )}
            <HeroSlider banners={banners} />
        </>
    ) : (
        <HeroBanner />
    );
}

async function ShopCategoryRowSection() {
    const { categories, shopIcons } = await getHomeCategories();
    return <ShopCategoryRow categories={categories} shopIcons={shopIcons} />;
}

async function BestSellersSection() {
    return <BestSellers products={await getBestSellers()} />;
}

async function BrowseByCategorySection() {
    const { categories } = await getHomeCategories();
    return <BrowseByCategory categories={categories} />;
}

async function ShopCollectionsSection() {
    const { categories, shopIcons } = await getHomeCategories();
    let bestSellerImage = typeof shopIcons.bestSellers === "string" ? shopIcons.bestSellers.trim() : "";

    if (!bestSellerImage) {
        const bestSellers = await getBestSellers();
        bestSellerImage = bestSellers.find((product) => product.images?.[0]?.trim())?.images[0]?.trim() ?? "";
    }

    return <ShopCollections categories={categories} bestSellerImage={bestSellerImage} />;
}

async function AllProductsBlock() {
    const { products, total } = await getProducts();
    return <AllProductsSection products={products} total={total} />;
}

async function FeaturedSection() {
    // New carousel concepts. Comment out the versions you don't want to use.
    // <FeaturedProducts initialProducts={featured} /> Previous hero design.
    // <HomeHeroCarousel products={featured} /> Previous replacement concept.
    // <FeaturedConceptA products={featured} /> Card track concept, not used.
    // <FeaturedConceptB products={featured} /> Spotlight concept, not used.
    return <FeaturedConceptC products={await getFeaturedProducts()} />;
}

async function ComparisonsSection() {
    // One at a time, with a button to the next one (no longer stacked).
    return <HomeComparisons comparisons={await getHomeComparisons()} />;
}

/** Space a section takes while it loads, so the page doesn't jump when it arrives. */
function SectionPlaceholder({ className }: { className: string }) {
    return <div aria-hidden="true" className={`w-full animate-pulse bg-pale-gray/60 ${className}`} />;
}

export default function HomePage() {
    return (
        <>
            <Navbar />
            {/* Shop by category shortcuts above the hero */}
            <Suspense fallback={<div aria-hidden="true" className="h-30 w-full bg-white sm:h-40" />}>
                <ShopCategoryRowSection />
            </Suspense>
            {/* Thin sliding strip of store promises, above the hero */}
            <TrustMarquee />
            {/* Hero from admin (falls back to the built-in banner); navy space while it loads */}
            <Suspense fallback={<div aria-hidden="true" className="h-[480px] w-full bg-brand-navy sm:h-[560px]" />}>
                <HeroSection />
            </Suspense>
            <Suspense fallback={<SectionPlaceholder className="h-[360px]" />}>
                <BrowseByCategorySection />
            </Suspense>
            <Suspense fallback={<SectionPlaceholder className="h-[900px]" />}>
                <AllProductsBlock />
            </Suspense>
            <Suspense fallback={null}>
                <ShopCollectionsSection />
            </Suspense>
            <Suspense fallback={null}>
                <ProductPicks />
            </Suspense>
            <LifestyleBanner />
            <Suspense fallback={<SectionPlaceholder className="h-[560px]" />}>
                <FeaturedSection />
            </Suspense>
            <TrustSection />
            {/* Medical experts (edit Components/Home/ExpertsSection.tsx; hidden until filled in) */}
            <ExpertsSection />
            {/* Customer video testimonials, all products (hidden when there are none) */}
            <VideoTestimonials showProduct />

            {/* Optional blocks: no placeholder (often there are none) */}
            <Suspense fallback={null}>
                <ComparisonsSection />
            </Suspense>
            <BrandValues />
            {/* Discreet delivery banner (sliding packaging photos) */}
            <DeliveryBanner showShopButton />
            {/* White gap after the delivery banner */}
            <div aria-hidden="true" className="h-12 w-full bg-white sm:h-16" />
            {/* Short intro about the range (keyword copy + links to category pages) */}
            <SeoIntro />
            <Suspense fallback={<SectionPlaceholder className="h-[520px] sm:h-[600px]" />}>
                <BestSellersSection />
            </Suspense>
            {/* "Ask Alpha": product questions in the customer's own words */}
            {/* <AskAlpha /> */}
            <FAQ />
            <OurStandard marquee />
            {/* <FooterPage /> replaced by FooterV2 in app/layout.tsx */}
        </>
    );
}
