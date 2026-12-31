import RootDocument, { metadataFor, viewport } from "@/components/root-document";

export { viewport };
export const metadata = metadataFor("tr");

export default function TurkishLayout({ children }) {
  return <RootDocument language="tr">{children}</RootDocument>;
}
