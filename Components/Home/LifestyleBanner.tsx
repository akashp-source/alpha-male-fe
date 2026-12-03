import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

const bannerImage = "https://alpha-male-mumbai.s3.ap-south-1.amazonaws.com/products/6af5afef82ff2dc6bab65f0b/600745aa-6afe-4ee1-ad1a-6d56d828354e.webp";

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
                    <h2 id="lifestyle-banner-title" className="max-w-sm text-3xl leading-tight text-white text-shadow-[0_1px_3px_var(--color-brand-navy),0_2px_8px_var(--color-brand-navy)] sm:text-4xl lg:text-5xl">
                        Make Time for Connection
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
