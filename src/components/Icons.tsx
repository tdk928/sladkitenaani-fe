import type { ReactNode } from 'react'

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  )
}

export const PhoneIcon = () => (
  <Icon><path d="M5 4h3.5l1.7 4.3-2.2 1.4a11 11 0 0 0 6.3 6.3l1.4-2.2L20 15.5V19a1.5 1.5 0 0 1-1.6 1.5A16.5 16.5 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4Z" /></Icon>
)

export const PinIcon = () => (
  <Icon><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.3" /></Icon>
)

export const TruckIcon = () => (
  <Icon><path d="M3 6.5h10.5v9H3zM13.5 10h4l3 3v2.5h-7" /><circle cx="7" cy="17.5" r="1.8" /><circle cx="17" cy="17.5" r="1.8" /></Icon>
)

export const CalendarIcon = () => (
  <Icon><rect x="4" y="5.5" width="16" height="14.5" rx="2.5" /><path d="M8 3.5v4M16 3.5v4M4 10h16" /></Icon>
)

export const TrashIcon = () => (
  <Icon><path d="M4.5 7h15M10 4h4M6.5 7l.9 12a1.5 1.5 0 0 0 1.5 1.4h6.2a1.5 1.5 0 0 0 1.5-1.4l.9-12M10 11v6M14 11v6" /></Icon>
)

export const PencilIcon = () => (
  <Icon><path d="M15.5 4.5l4 4L8.5 19.5 4 20l.5-4.5 11-11ZM13.5 6.5l4 4" /></Icon>
)

export const PlusIcon = () => (
  <Icon><path d="M12 5v14M5 12h14" /></Icon>
)

export const BagIcon = () => (
  <Icon><path d="M5 8h14l-1 11.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19.5L5 8Z" /><path d="M9 10V7a3 3 0 0 1 6 0v3" /></Icon>
)

export const ImageIcon = () => (
  <Icon><rect x="3.5" y="4.5" width="17" height="15" rx="2.5" /><circle cx="9" cy="10" r="1.8" /><path d="m20.5 16-4.5-4.5L6 19.5" /></Icon>
)

export const TargetIcon = () => (
  <Icon><circle cx="12" cy="12" r="7.5" /><circle cx="12" cy="12" r="2.2" /><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" /></Icon>
)

export const NoteIcon = () => (
  <Icon><path d="M5 4.5h14v11l-4.5 4.5H5z" /><path d="M14.5 20v-4.5H19M8.5 9h7M8.5 12.5h4" /></Icon>
)
