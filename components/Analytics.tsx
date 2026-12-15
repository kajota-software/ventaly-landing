import Script from "next/script";
import { config } from "@/site.config";

/**
 * Meta Pixel + GA4.
 * Las colas (fbq/gtag) se definen en línea para que ningún evento se pierda;
 * las librerías externas se cargan cuando la página ya terminó de cargar,
 * para no frenar el primer render en el celular.
 */
export function Analytics() {
  const { PIXEL_ID, GA4_ID } = config;

  const pixelStub = PIXEL_ID
    ? `!function(f){if(f.fbq)return;var n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[]}(window);
fbq('init',${JSON.stringify(PIXEL_ID)});
fbq('track','PageView',{},{eventID:(self.crypto&&crypto.randomUUID)?crypto.randomUUID():String(Date.now())});`
    : "";

  const gaStub = GA4_ID
    ? `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config',${JSON.stringify(GA4_ID)});`
    : "";

  return (
    <>
      {PIXEL_ID && (
        <>
          <script dangerouslySetInnerHTML={{ __html: pixelStub }} />
          <Script
            src="https://connect.facebook.net/en_US/fbevents.js"
            strategy="lazyOnload"
          />
          <noscript>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              height="1"
              width="1"
              style={{ display: "none" }}
              alt=""
              src={`https://www.facebook.com/tr?id=${PIXEL_ID}&ev=PageView&noscript=1`}
            />
          </noscript>
        </>
      )}
      {GA4_ID && (
        <>
          <script dangerouslySetInnerHTML={{ __html: gaStub }} />
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`}
            strategy="lazyOnload"
          />
        </>
      )}
    </>
  );
}
