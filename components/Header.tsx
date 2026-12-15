/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
type Props = { ctaHref?: string };

export function Header({ ctaHref = "#diagnostico" }: Props) {
  return (
    <header className="header" data-header>
      <div className="container header__inner">
        <Link href="/" className="header__logo" aria-label="Ventaly, inicio">
          <img
            src="/assets/logo/ventaly-logo-black.svg"
            alt="ventaly"
            width={112}
            height={27}
          />
        </Link>
        <a href={ctaHref} className="btn btn--dark">
          Agendar diagnóstico
        </a>
      </div>
    </header>
  );
}
