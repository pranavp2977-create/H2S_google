import type { PIICategory } from '../types/privacy';

export interface CategoryTheme {
  label: string;
  shortBadge: string;
  highlightClass: string;
  badgeClass: string;
  cardAccentClass: string;
  dotClass: string;
}

export const CATEGORY_THEMES: Record<PIICategory, CategoryTheme> = {
  EMAIL: {
    label: 'Emails',
    shortBadge: 'EMAIL',
    highlightClass: 'bg-[#131A14] text-[#E9EFEA] border border-[#35B420]/50',
    badgeClass: 'bg-[#35B420]/14 text-[#7AE068] border border-[#35B420]/35',
    cardAccentClass: 'border-[#232B24] hover:border-[#35B420]/60',
    dotClass: 'bg-[#35B420]',
  },
  PHONE: {
    label: 'Phone numbers',
    shortBadge: 'PHONE',
    highlightClass: 'bg-[#151816] text-[#E9EFEA] border border-[#98A69B]/45',
    badgeClass: 'bg-[#141915] text-[#CBD5CD] border border-[#98A69B]/35',
    cardAccentClass: 'border-[#232B24] hover:border-[#98A69B]/60',
    dotClass: 'bg-[#98A69B]',
  },
  IPV4: {
    label: 'IP addresses',
    shortBadge: 'IPV4',
    highlightClass: 'bg-[#141715] text-[#E9EFEA] border border-[#6B786D]/60',
    badgeClass: 'bg-[#141915] text-[#E9EFEA] border border-[#6B786D]/50',
    cardAccentClass: 'border-[#232B24] hover:border-[#6B786D]',
    dotClass: 'bg-[#E9EFEA]',
  },
  PAN: {
    label: 'PAN',
    shortBadge: 'PAN',
    highlightClass: 'bg-[#1C1213] text-[#FECACA] border border-[#F87171]/55',
    badgeClass: 'bg-[#EF4444]/14 text-[#F87171] border border-[#EF4444]/35',
    cardAccentClass: 'border-[#232B24] hover:border-[#F87171]/60',
    dotClass: 'bg-[#F87171]',
  },
  AADHAAR: {
    label: 'Aadhaar',
    shortBadge: 'AADHAAR',
    highlightClass: 'bg-[#171B18] text-[#D4E2D7] border border-[#2F3A31]',
    badgeClass: 'bg-[#141915] text-[#98A69B] border border-[#2F3A31]',
    cardAccentClass: 'border-[#232B24] hover:border-[#98A69B]/50',
    dotClass: 'bg-[#6B786D]',
  },
  CREDIT_CARD: {
    label: 'Credit Cards',
    shortBadge: 'CARD',
    highlightClass: 'bg-[#211112] text-[#FECACA] border border-[#EF4444]/65',
    badgeClass: 'bg-[#EF4444]/16 text-[#F87171] border border-[#EF4444]/45',
    cardAccentClass: 'border-[#232B24] hover:border-[#EF4444]/70',
    dotClass: 'bg-[#EF4444]',
  },
};
