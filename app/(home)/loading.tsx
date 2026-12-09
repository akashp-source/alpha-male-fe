import Navbar from "@/Components/Home/NavBar";

/**
 * Shown instantly while the homepage ("/") is rendering (mainly in dev, or right after its
 * cache was cleared). Same navbar and hero colours as the homepage, with soft
 * placeholders, and tall enough that the footer never shows on its own.
 * The real page streams in section by section (see Homepage.tsx).
 */
export default function HomeLoading() {
    return (
        <>
            <Navbar />
            <div aria-busy="true" aria-label="Loading the store" className="min-h-screen w-full bg-white">
                {/* Hero: same navy gradient as the homepage banner */}
                <section className="w-full bg-[linear-gradient(180deg,#111e2e_0%,#1c2e42_55%,#212E49_100%)]">
                    <div className="pdp-container grid min-h-[420px] items-center gap-8 py-10 lg:min-h-[520px] lg:grid-cols-[0.8fr_1.2fr]">
                        <div className="space-y-4">
                            <div className="h-12 w-12 animate-pulse rounded-lg bg-white/15" />
                            <div className="h-9 w-4/5 animate-pulse rounded-md bg-white/15" />
                            <div className="h-9 w-3/5 animate-pulse rounded-md bg-white/15" />
                            <div className="h-11 w-40 animate-pulse rounded-md bg-white/10" />
                        </div>
                        <div className="hidden aspect-[16/9] w-full animate-pulse rounded-2xl bg-white/10 lg:block" />
                    </div>
                </section>

                {/* Product cards */}
                <section className="pdp-container py-12">
                    <div className="mx-auto h-3 w-28 animate-pulse rounded bg-pale-gray" />
                    <div className="mx-auto mt-4 h-8 w-56 animate-pulse rounded-md bg-pale-gray" />
                    <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
                        {Array.from({ length: 4 }, (_, index) => (
                            <div key={index} className="rounded-2xl p-3 ring-1 ring-olympus/60">
                                <div className="aspect-square w-full animate-pulse rounded-xl bg-pale-gray" />
                                <div className="mt-3 h-4 w-4/5 animate-pulse rounded bg-pale-gray" />
                                <div className="mt-2 h-4 w-1/3 animate-pulse rounded bg-pale-gray" />
                            </div>
                        ))}
                    </div>
                </section>
            </div>
        </>
    );
}
