/** Drawn for this app: 16 by 16, one line weight, in the colour of the text around them. */
function Icon({ path }: { path: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      className="size-4 shrink-0"
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  );
}

export const SearchIcon = () => <Icon path="M10.5 10.5 14 14M12 7A5 5 0 1 1 2 7a5 5 0 0 1 10 0Z" />;
export const RemoveIcon = () => <Icon path="m4 4 8 8M12 4l-8 8" />;
export const AscendingIcon = () => <Icon path="M8 13V3.5M4 7l4-4 4 4" />;
export const DescendingIcon = () => <Icon path="M8 3v9.5M4 9l4 4 4-4" />;

/** The nut from the browser tab, app/icon.svg. */
export function Mark() {
  return (
    <svg
      viewBox="0 0 32 32"
      className="size-6"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
    >
      <path strokeWidth="2.5" d="M9.5 5h13L29 16l-6.5 11h-13L3 16z" />
      <circle cx="16" cy="16" r="5" strokeWidth="2.5" className="text-gold" />
    </svg>
  );
}
