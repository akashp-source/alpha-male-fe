// TEMPORARY check for the "Statement" (spotlight) story banner. Delete after checking.
import ProductStoryBanners from "@/Components/Product/ProductStoryBanners";

export default function SpotlightCheck() {
    return (
        <main className="w-full bg-white">
            <ProductStoryBanners
                banners={[{
                    isVisible: true, layout: "spotlight", theme: "navy", accent: "", number: "",
                    eyebrow: "Take your time",
                    title: "Stay in\ncontrol.",
                    subtitle: "",
                    body: "Finishing too soon is one of the most common concerns men have, and it is nothing to be embarrassed about. Alpha Male Delay Spray is a simple, discreet way to take the edge off sensitivity so you can slow down and enjoy the moment.\n\nA few measured sprays, a short wait, and you are ready. No pills, no fuss.",
                    image: "https://alpha-male-mumbai.s3.ap-south-1.amazonaws.com/products/6af5afef82ff2dc6bab65f0b/59ab595b-1d1b-413a-859c-40a14b98b0b4.webp",
                    imageAlt: "Alpha Male Delay Spray can", imageBadge: "", tiltedTag: "", tiltedTagSide: "right",
                    mobileImage: "", ctaLabel: "", ctaHref: "", slides: [], items: [], tags: [],
                }]}
            />
        </main>
    );
}
