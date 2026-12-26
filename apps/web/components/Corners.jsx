const CORNERS = {
  tl: "top-0 left-0 border-t border-l",
  tr: "top-0 right-0 border-t border-r",
  bl: "bottom-0 left-0 border-b border-l",
  br: "bottom-0 right-0 border-b border-r",
};

/** Panellerin köşe süsleri. */
export default function Corners({ at = ["tl", "tr", "bl", "br"], className = "border-[#b8a665]" }) {
  return at.map((corner) => <span key={corner} aria-hidden="true" className={`absolute size-2 ${CORNERS[corner]} ${className}`} />);
}
