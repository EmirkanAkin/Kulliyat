const Icon = ({ size = 18, width = 1.5, children, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    {children}
  </svg>
);

export const RuneIcon = (props) => (
  <Icon size={28} width={0.8} {...props}><circle cx="12" cy="12" r="9" /><path d="M12 3v18M3 12h18" /><circle cx="12" cy="12" r="2.5" /></Icon>
);
export const LinkIcon = (props) => (
  <Icon size={14} {...props}><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></Icon>
);
export const CloseIcon = (props) => <Icon {...props}><path d="M18 6 6 18M6 6l12 12" /></Icon>;
export const ChevronIcon = (props) => <Icon size={12} width={2} {...props}><path d="m6 9 6 6 6-6" /></Icon>;
export const BackIcon = (props) => <Icon size={12} width={2} {...props}><path d="m15 18-6-6 6-6" /></Icon>;
export const TrashIcon = (props) => (
  <Icon size={14} {...props}><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></Icon>
);
export const UndoIcon = (props) => <Icon size={14} {...props}><path d="M9 14 4 9l5-5" /><path d="M4 9h10a6 6 0 0 1 0 12h-3" /></Icon>;
export const CopyIcon = (props) => <Icon size={16} {...props}><rect x="9" y="9" width="12" height="12" rx="1" /><path d="M5 15H3V3h12v2" /></Icon>;
export const CheckIcon = (props) => <Icon {...props}><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><path d="M22 4 12 14.01l-3-3" /></Icon>;
export const WarningIcon = (props) => (
  <Icon {...props}><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><path d="M12 9v4M12 17h.01" /></Icon>
);
export const SoundIcon = ({ off, ...props }) => (
  <Icon {...props}><path d="M11 5 6 9H2v6h4l5 4z" />{off ? <path d="m22 9-6 6M16 9l6 6" /> : <path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" />}</Icon>
);
export const FlameIcon = (props) => (
  <Icon {...props}><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" /></Icon>
);
