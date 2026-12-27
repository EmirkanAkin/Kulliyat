import StreamView from "../../../components/StreamView";

export const metadata = { title: "Külliyat yayın ekranı", robots: { index: false } };

/** OBS'in açtığı sayfa: zemini saydamdır, yalnız sayaç görünür. */
export default function StreamPage() {
  return (
    <>
      <style>{"html, body { background: transparent !important; overflow: hidden }"}</style>
      <StreamView />
    </>
  );
}
