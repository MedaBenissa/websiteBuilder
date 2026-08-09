import {
    useEffect,
    useState,
} from "react";

import {
    ImageOff,
} from "lucide-react";

interface ProductImageGalleryProps {
    images: readonly string[];
    productName: string;
}

export default function ProductImageGallery({
    images,
    productName,
}: ProductImageGalleryProps) {
    const gallery =
        images.slice(0, 10);

    const [selectedIndex, setSelectedIndex] =
        useState(0);

    useEffect(() => {
        setSelectedIndex(0);
    }, [productName, images]);

    if (gallery.length === 0) {
        return (
            <div className="flex aspect-square w-full flex-col items-center justify-center rounded-3xl border border-slate-800 bg-slate-900 text-slate-500">
                <ImageOff size={32} />

                <span className="mt-3 text-sm">
                    No product image
                </span>
            </div>
        );
    }

    const selectedImage =
        gallery[
            Math.min(
                selectedIndex,
                gallery.length - 1,
            )
        ];

    return (
        <div className="min-w-0">
            <div className="aspect-square overflow-hidden rounded-3xl border border-slate-800 bg-slate-900">
                <img
                    src={selectedImage}
                    alt={`${productName} image ${selectedIndex + 1}`}
                    loading="eager"
                    decoding="async"
                    className="h-full w-full object-cover"
                />
            </div>

            {gallery.length > 1 && (
                <div className="mt-3 grid grid-cols-5 gap-2 sm:grid-cols-6">
                    {gallery.map(
                        (
                            image,
                            index,
                        ) => (
                            <button
                                key={image}
                                type="button"
                                onClick={() =>
                                    setSelectedIndex(
                                        index,
                                    )
                                }
                                aria-label={`View ${productName} image ${index + 1}`}
                                className={[
                                    "aspect-square overflow-hidden rounded-xl border transition",
                                    index ===
                                    selectedIndex
                                        ? "border-violet-400 ring-2 ring-violet-500/20"
                                        : "border-slate-800 hover:border-slate-600",
                                ].join(" ")}
                            >
                                <img
                                    src={image}
                                    alt=""
                                    loading="lazy"
                                    decoding="async"
                                    className="h-full w-full object-cover"
                                />
                            </button>
                        ),
                    )}
                </div>
            )}
        </div>
    );
}