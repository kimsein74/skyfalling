interface KoalaLogoProps {
  className?: string;
}

export function KoalaLogo({ className = 'h-12 w-12' }: KoalaLogoProps) {
  return (
    <img
      src="./koala-logo.svg"
      alt="SKY FALLING 코알라 로고"
      className={className}
      draggable={false}
    />
  );
}
