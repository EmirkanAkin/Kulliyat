import Tracker from "@/components/tracker";
import { listMetadata } from "@/components/root-document";

export const metadata = listMetadata;

export default function ListPage() {
  return <Tracker />;
}
