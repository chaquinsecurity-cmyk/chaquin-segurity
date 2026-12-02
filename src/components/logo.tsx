import Image from "next/image";

type LogoProps = {
  className?: string;
  mark?: boolean;
};

export function Logo({ className = "", mark = true }: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      {mark ? (
        <Image
          src="/logo-mark.png"
          alt=""
          width={452}
          height={543}
          priority
          unoptimized
          className="h-8 w-auto sm:h-9"
        />
      ) : null}
      <span className="flex flex-col leading-none">
        <span className="font-display text-[1.2rem] font-semibold tracking-[-0.03em]">
          Chaquín
        </span>
        <span className="text-[0.62rem] font-medium tracking-[0.38em] text-muted uppercase">
          Security
        </span>
      </span>
    </span>
  );
}
