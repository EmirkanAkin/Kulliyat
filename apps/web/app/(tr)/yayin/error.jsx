"use client";

import { useEffect } from "react";

const RETRY_MS = 10_000;

/** Yayında hata yazısı görünmez: ekran boş ve saydam kalır, sayfa biraz sonra kendini yeniler. */
export default function StreamError({ error }) {
  useEffect(() => {
    console.error(error);
    const timer = setTimeout(() => location.reload(), RETRY_MS);
    return () => clearTimeout(timer);
  }, [error]);
  return <style>{"html, body { background: transparent !important; overflow: hidden }"}</style>;
}
