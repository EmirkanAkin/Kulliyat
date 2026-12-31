import RootDocument, { metadataFor, viewport } from "@/components/root-document";

export { viewport };
export const metadata = metadataFor("en");

export default function EnglishLayout({ children }) {
  return <RootDocument language="en">{children}</RootDocument>;
}
