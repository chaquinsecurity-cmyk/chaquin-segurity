import Image from "next/image";

type LogoProps = {
  className?: string;
  mark?: boolean;
  size?: "sm" | "lg";
};

export function Logo({ className = "", mark = true, size = "sm" }: LogoProps) {
  const large = size === "lg";

  return (
    <span
      className={`inline-flex items-center ${large ? "gap-4" : "gap-2.5"} ${className}`}
    >
      {mark ? (
        <Image
          src="/logo-mark.png"
          alt=""
          width={452}
          height={543}
          priority
          unoptimized
          className={large ? "h-16 w-auto sm:h-[4.75rem]" : "h-8 w-auto sm:h-9"}
        />
      ) : null}
      <span className="flex flex-col leading-none">
        <span
          className={`font-display font-semibold tracking-[-0.03em] ${
            large ? "text-3xl sm:text-4xl" : "text-[1.2rem]"
          }`}
        >
          Chaquín
        </span>
        <span
          className={`font-medium tracking-[0.38em] text-current/65 uppercase ${
            large ? "mt-1.5 text-xs sm:text-sm" : "text-[0.62rem]"
          }`}
        >
          Security
        </span>
      </span>
    </span>
  );
}
