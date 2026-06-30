import type { NavigationItem } from '../types'

export function getNavigationItems(guidelinesCount: number): NavigationItem[] {
  return [
    { label: 'About ISFMPh', href: '/', visible: true },
    { label: 'Board', href: '/board', visible: true },
    { label: 'Science', href: '/science', visible: true },
    { label: 'Medicine', href: '/medicine', visible: true },
    { label: 'Guidelines', href: '/guidelines', visible: guidelinesCount > 0 },
    { label: 'Membership', href: '/membership', visible: true },
  ]
}
