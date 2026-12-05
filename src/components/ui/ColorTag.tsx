/** "Colour: Black" with a swatch when the hex is known. Renders nothing without a name. */
export default function ColorTag({
  name,
  hex,
  className = "",
}: {
  name?: string | null;
  hex?: string | null;
  className?: string;
}) {
  if (!name) return null;
  return (
    <p className={`flex items-center gap-1.5 font-inter text-[11px] lg:text-[13px] leading-none text-ink-3 ${className}`}>
      {hex && (
        <span
          aria-hidden
          className="inline-block w-3 h-3 shrink-0 rounded-full border border-line-2"
          style={{ backgroundColor: hex }}
        />
      )}
      <span>
        Colour: <span className="text-ink-2">{name}</span>
      </span>
    </p>
  );
}
