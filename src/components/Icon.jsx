const iconShapes = {
  spark: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" /><path d="m19 15 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z" /></>,
  compass: <><circle cx="12" cy="12" r="9" /><path d="m15.8 8.2-2.2 5.4-5.4 2.2 2.2-5.4 5.4-2.2Z" /></>,
  brain: <><path d="M12 5a3 3 0 0 0-5.8 1.1A3.5 3.5 0 0 0 4 12.5a3.5 3.5 0 0 0 3 5.8A3 3 0 0 0 12 19V5Z" /><path d="M12 5a3 3 0 0 1 5.8 1.1 3.5 3.5 0 0 1 2.2 6.4 3.5 3.5 0 0 1-3 5.8A3 3 0 0 1 12 19V5Z" /><path d="M8 9h4m-5 5h5m4-5h-4m5 5h-5" /></>,
  chart: <><path d="M4 19V5m0 14h16" /><path d="m7 15 3-4 3 2 5-6" /><path d="M18 7h-3m3 0v3" /></>,
  check: <><path d="m5 12 4 4L19 6" /><circle cx="12" cy="12" r="9" /></>,
  flask: <><path d="M9 3h6m-5 0v6l-5.2 8.4A2.4 2.4 0 0 0 6.8 21h10.4a2.4 2.4 0 0 0 2-3.6L14 9V3" /><path d="M8 15h8" /></>,
  users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 1 4 17.5v-12Z" /><path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20M8 7h8m-8 4h6" /></>,
  building: <><rect x="4" y="3" width="16" height="18" rx="1" /><path d="M9 21v-4h6v4M8 7h1m6 0h1m-8 4h1m6 0h1" /></>,
  briefcase: <><rect x="3" y="7" width="18" height="14" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m-13 5h18m-11 0v2h4v-2" /></>,
  graduation: <><path d="m2 10 10-6 10 6-10 6-10-6Z" /><path d="M6 12.5V17c3.5 2.7 8.5 2.7 12 0v-4.5M22 10v6" /></>,
  arrow: <><path d="M5 12h14m-6-6 6 6-6 6" /></>,
  play: <><path d="m9 6 10 6-10 6V6Z" /></>,
  menu: <><path d="M4 7h16M4 12h16M4 17h16" /></>,
  close: <><path d="m6 6 12 12M18 6 6 18" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>,
  'message-circle': <><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 8.7 3.9a8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" /></>,
  pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2" /></>,
  search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></>,
  whatsapp: <><path d="M12 3.5a8.5 8.5 0 0 0-7.4 12.7L3.5 20.5l4.4-1.1A8.5 8.5 0 1 0 12 3.5Z" /><path d="M9.3 8.8c.3-.6.6-.6.9-.6l.5.1c.2.1.4.3.4.6l.6 1.5c.1.3 0 .5-.1.7l-.5.6c-.2.2-.3.4-.1.7.5.9 1.3 1.7 2.2 2.2.3.1.5.1.7-.1l.7-.8c.2-.2.4-.2.6 0l1.4.9c.3.2.4.4.3.7-.2.9-.7 1.5-1.4 1.8-.9.4-1.9.3-2.9-.1-2.4-.9-4.3-2.8-5.1-5.2-.3-.8-.3-1.7.1-2.5.3-.5.8-.8 1.4-.9Z" /></>,
}

function Icon({ name, size = 22, className = '' }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {iconShapes[name]}
    </svg>
  )
}

export default Icon
