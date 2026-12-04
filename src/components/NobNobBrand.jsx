import Image from "next/image";

export function NobNobMark({ className = "size-8", alt = "" }) {
  return (
    <Image
      src="/nobnob-mark.svg"
      alt={alt}
      width={32}
      height={32}
      unoptimized
      className={`shrink-0 ${className}`}
    />
  );
}

export default function NobNobBrand({ className = "", onDark = false }) {
  return (
    <span className={`inline-flex items-center gap-2 font-primary leading-none font-bold tracking-tight ${className}`}>
      <NobNobMark className={onDark ? "size-8 rounded-md bg-white p-0.5" : "size-8"} />
      <span>Nob<span className={onDark ? "text-[#f4afc8]" : "text-primary"}>Nob</span></span>
    </span>
  );
}
