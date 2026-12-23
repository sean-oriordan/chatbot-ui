const PATHS = {
  alert: <><path d="M10 3.2 17.4 16H2.6L10 3.2Z" /><path d="M10 8.2v3.4M10 13.8v.1" /></>,
  arrowRight: <path d="M4 10h12M11 5l5 5-5 5" />,
  arrowUp: <path d="M10 16V4M5 9l5-5 5 5" />,
  arrowDown: <path d="M10 4v12M5 11l5 5 5-5" />,
  check: <path d="m4.5 10.5 3.7 3.7 7.3-8" />,
  chevronDown: <path d="m5.5 8 4.5 4.5L14.5 8" />,
  close: <path d="m5 5 10 10M15 5 5 15" />,
  copy: <><rect x="7" y="7" width="9.5" height="9.5" rx="2" /><path d="M13 7V5.5a2 2 0 0 0-2-2H5.5a2 2 0 0 0-2 2V11a2 2 0 0 0 2 2H7" /></>,
  document: <><path d="M5 3h6.5L15 6.5V17H5V3Z" /><path d="M11.5 3v3.5H15M7.5 10.5h5M7.5 13.5h5" /></>,
  menu: <path d="M3.5 6h13M3.5 10h13M3.5 14h13" />,
  moon: <path d="M16.5 11.8A7 7 0 0 1 8.2 3.5a7 7 0 1 0 8.3 8.3Z" />,
  plus: <path d="M10 4v12M4 10h12" />,
  retry: <><path d="M16 10a6 6 0 1 1-1.8-4.3L16 7.4" /><path d="M16 3.5v4h-4" /></>,
  search: <><circle cx="9" cy="9" r="5.2" /><path d="m13 13 3.8 3.8" /></>,
  stop: <rect x="5.5" y="5.5" width="9" height="9" rx="1.5" fill="currentColor" />,
  sun: <><circle cx="10" cy="10" r="3.2" /><path d="M10 2.5v1.8M10 15.7v1.8M2.5 10h1.8M15.7 10h1.8M4.7 4.7 6 6M14 14l1.3 1.3M4.7 15.3 6 14M14 6l1.3-1.3" /></>,
  thumbDown: <path d="M6.5 4v7.5M6.5 11.5 9.6 17c1.200 0 1.900-.9 1.900-2v-2.700h3.600a1.600 1.600 0 0 0 1.600-1.900l-.9-5A1.600 1.600 0 0 0 14.200 4H3.700v7.500h2.800Z" />,
  thumbUp: <path d="M6.500 16V8.500M6.500 8.500 9.600 3c1.200 0 1.900.9 1.900 2v2.700h3.600a1.600 1.600 0 0 1 1.600 1.900l-.9 5a1.600 1.600 0 0 1-1.600 1.400H3.700V8.500h2.800Z" />,
};

/** Decorative by default. Pass `title` when the icon is the only label. */
export function Icon({ name, size = 18, title, ...rest }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      style={{ flex: 'none' }}
      {...rest}
    >
      {PATHS[name] ?? null}
    </svg>
  );
}

export const iconNames = Object.keys(PATHS);
