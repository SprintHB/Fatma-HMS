import Image from "next/image";

export default function BrandEmblem() {
  return (
    <Image
      src="/images/fatma_logo.webp"
      sizes="(min-width: 640px) 132px, 119px"
      width={220}
      height={60}
      className="h-9 sm:h-10 w-auto object-contain"
      alt="Fatma Hospital"
    />
  );
}
