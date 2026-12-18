import { META_PIXEL_ID } from "@/lib/meta-pixel";

// Meta's base code. It also sends PageView on client-side route changes; a manual one is dropped after the first.
const BASE_CODE = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${META_PIXEL_ID}');fbq('track','PageView');`;

/** Only the production site reports to Meta: local and preview visits would pollute the campaign data. */
const enabled = process.env.VERCEL_ENV === "production";

export function MetaPixelScript() {
  if (!enabled) return null;
  return <script id="meta-pixel" dangerouslySetInnerHTML={{ __html: BASE_CODE }} />;
}

export function MetaPixelNoScript() {
  if (!enabled) return null;
  const noscript = `<img height="1" width="1" style="display:none" alt="" src="https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1"/>`;
  return <noscript dangerouslySetInnerHTML={{ __html: noscript }} />;
}
