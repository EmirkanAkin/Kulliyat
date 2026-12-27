const Icon = ({ size = 20, width = 1.8, children, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    {children}
  </svg>
);

export const PlusIcon = (props) => <Icon {...props}><path d="M12 5v14M5 12h14" /></Icon>;
export const CloseIcon = (props) => <Icon {...props}><path d="M18 6 6 18M6 6l12 12" /></Icon>;
export const BackIcon = (props) => <Icon {...props}><path d="m15 18-6-6 6-6" /></Icon>;
export const ChevronIcon = (props) => <Icon {...props}><path d="m6 9 6 6 6-6" /></Icon>;
export const SearchIcon = (props) => <Icon {...props}><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></Icon>;
export const ImageIcon = (props) => <Icon {...props}><rect x="3.5" y="5" width="17" height="14" rx="2.5" /><path d="m4 16 5-5 4 4 3-3 4.5 4.5M15.5 9v.01" /></Icon>;
export const DownloadIcon = (props) => <Icon width={2.2} {...props}><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" /></Icon>;
export const NoteIcon = (props) => <Icon {...props}><path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4" /></Icon>;
export const TrashIcon = (props) => <Icon {...props}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></Icon>;
export const UndoIcon = (props) => <Icon {...props}><path d="M9 14 4 9l5-5" /><path d="M4 9h10a5.5 5.5 0 0 1 0 11h-3" /></Icon>;
export const CopyIcon = (props) => <Icon {...props}><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15H3V3h12v2" /></Icon>;
export const SoundIcon = ({ off, ...props }) => (
  <Icon {...props}><path d="M4 10v4h4l5 4V6L8 10z" />{off ? <path d="m17 9.5 5 5M22 9.5l-5 5" /> : <path d="M16.5 9a4.5 4.5 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11" />}</Icon>
);
export const FlameIcon = (props) => <Icon {...props}><path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2.5 1.5-4 2.5-5 .3 1.5 1 2.300 2 2.700C10.5 8.5 10.5 5.5 12 3z" /></Icon>;
