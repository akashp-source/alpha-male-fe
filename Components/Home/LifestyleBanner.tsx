import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

const bannerImage = "https://alpha-male-mumbai.s3.ap-south-1.amazonaws.com/products/6af5afef82ff2dc6bab65f0b/25b3e9e9-14d2-42b8-bafc-14ef833110ec.webp";

export default function LifestyleBanner() {
    return (
        <section aria-labelledby="lifestyle-banner-title" className="bg-white px-4 py-8 sm:px-8 sm:py-12 lg:px-12">
            <div className="relative isolate mx-auto flex min-h-[23rem] max-w-7xl items-end overflow-hidden rounded-3xl bg-brand-navy sm:min-h-[26rem] lg:min-h-[31rem]">
                <Image
                    src={bannerImage}
                    alt=""
                    fill
                    sizes="(min-width: 1376px) 1280px, (min-width: 1024px) calc(100vw - 96px), (min-width: 640px) calc(100vw - 64px), calc(100vw - 32px)"
                    className="-z-20 object-cover"
                />
                <div className="w-full px-6 pb-7 pt-24 sm:px-10 sm:pb-10 lg:w-1/2 lg:px-12 lg:pb-12">
                    <p className="font-body text-sm font-normal text-black sm:text-base lg:text-lg">
                        The Best Moments Are Never Rushed.
                    </p>
                    <h2 id="lifestyle-banner-title" className="mt-2 text-2xl font-bold leading-tight text-black sm:text-3xl lg:text-4xl">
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
