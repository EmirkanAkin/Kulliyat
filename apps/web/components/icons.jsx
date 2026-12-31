const Icon = ({ size = 20, width = 1.8, children, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    {children}
  </svg>
);

export const CloseIcon = (props) => <Icon {...props}><path d="M18 6 6 18M6 6l12 12" /></Icon>;
export const SearchIcon = (props) => <Icon {...props}><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></Icon>;
export const ImageIcon = (props) => <Icon {...props}><rect x="3.5" y="5" width="17" height="14" rx="2.5" /><path d="m4 16 5-5 4 4 3-3 4.5 4.5M15.5 9v.01" /></Icon>;
export const DownloadIcon = (props) => <Icon width={2.2} {...props}><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" /></Icon>;
export const CopyIcon = (props) => <Icon {...props}><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15H3V3h12v2" /></Icon>;
export const SoundIcon = ({ off, ...props }) => (
  <Icon {...props}><path d="M4 10v4h4l5 4V6L8 10z" />{off ? <path d="m17 9.5 5 5M22 9.5l-5 5" /> : <path d="M16.5 9a4.5 4.5 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11" />}</Icon>
);
export const ListIcon = (props) => <Icon {...props}><path d="M8 5h13M8 12h13M8 19h13M3 5h.01M3 12h.01M3 19h.01" /></Icon>;
export const StatsIcon = (props) => <Icon width={2.4} {...props}><path d="M5 20v-9M12 20V4M19 20v-6" /></Icon>;
export const UsersIcon = (props) => <Icon {...props}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M16 3.13a4 4 0 0 1 0 7.74M22 21v-2a4 4 0 0 0-3-3.87" /><circle cx="9" cy="7" r="4" /></Icon>;
export const SettingsIcon = (props) => <Icon {...props}><path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915" /><circle cx="12" cy="12" r="3" /></Icon>;
