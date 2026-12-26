export function getIpcRenderer() {
  if (typeof window !== "undefined" && (window as any).electron) {
    return (window as any).electron;
  }
  return null;
}
