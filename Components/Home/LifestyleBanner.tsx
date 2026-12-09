import { getImageProps } from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

const bannerImage = "https://alpha-male-mumbai.s3.ap-south-1.amazonaws.com/products/6af5afef82ff2dc6bab65f0b/25b3e9e9-14d2-42b8-bafc-14ef833110ec.webp";
const bannerImageMobile = "https://alpha-male-mumbai.s3.ap-south-1.amazonaws.com/products/6af5afef82ff2dc6bab65f0b/338a8a5e-84df-4c73-ab8c-58c5c426dad4.webp";

export default function LifestyleBanner() {
    const common = { alt: "", fill: true, className: "-z-20 object-cover" };
    const {
        props: { src: desktopSrc, srcSet: desktopSrcSet, sizes: desktopSizes },
    } = getImageProps({
        ...common,
        src: bannerImage,
        sizes: "(min-width: 1376px) 1280px, (min-width: 1024px) calc(100vw - 96px), calc(100vw - 64px)",
    });
    const { props: mobileProps } = getImageProps({ ...common, src: bannerImageMobile, sizes: "calc(100vw - 32px)" });

    return (
        <section aria-labelledby="lifestyle-banner-title" className="bg-white px-4 py-8 sm:px-8 sm:py-12 lg:px-12">
            <div className="relative isolate mx-auto flex min-h-[23rem] max-w-7xl items-end overflow-hidden rounded-3xl bg-brand-navy sm:min-h-[26rem] lg:min-h-[31rem]">
                {/* Art direction: a separate image below the sm breakpoint so the subject isn't cropped out on phones. */}
                <picture>
                    {/* With `images.unoptimized` (next.config) there is no srcSet, so fall back to the plain
                        URL; an empty <source> would make desktop show the mobile image. */}
                    <source media="(min-width: 640px)" srcSet={desktopSrcSet || desktopSrc} sizes={desktopSrcSet ? desktopSizes : undefined} />
                    <img {...mobileProps} alt="" />
                </picture>
                {/* The mobile photo is dark, so phones get light text over a bottom scrim; desktop keeps black text on its light photo. */}
                <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-3/4 bg-gradient-to-t from-black/85 via-black/50 to-transparent sm:hidden" />
                <div className="w-full px-6 pb-7 pt-24 sm:px-10 sm:pb-10 lg:w-1/2 lg:px-12 lg:pb-12">
                    <p className="font-body text-sm font-normal text-white/90 sm:text-base sm:text-black lg:text-lg">
                        The Best Moments Are Never Rushed.
                    </p>
                    <h2 id="lifestyle-banner-title" className="mt-2 text-2xl font-bold leading-tight text-white sm:text-3xl sm:text-black lg:text-4xl">
                        Confidence Before.
                        <br />
                        Comfort During.
                        <br />
                        Connection Always.
                    </h2>
                    <Link href="/shop" className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-brand-navy transition-colors hover:bg-pale-gray focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:mt-6">
                        Shop all products
                        <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                </div>
            </div>
        </section>
    );
}
