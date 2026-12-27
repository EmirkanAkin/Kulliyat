import RootDocument, { metadataFor, viewport } from "../../components/RootDocument";

export { viewport };
export const metadata = metadataFor("en");

export default function EnglishLayout({ children }) {
  return <RootDocument language="en">{children}</RootDocument>;
}
