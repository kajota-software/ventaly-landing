import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

export default function NotFound() {
  return (
    <>
      <Header ctaHref="/#diagnostico" />
      <main className="page">
        <div className="container">
          <h1 className="h2">Esta página no existe.</h1>
          <p className="page__lead body-lg">
            <Link className="link" href="/">Volver al inicio</Link>
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
