import RootDocument, { metadataFor, viewport } from "../../components/RootDocument";

export { viewport };
export const metadata = metadataFor("tr");

export default function TurkishLayout({ children }) {
  return <RootDocument language="tr">{children}</RootDocument>;
}
