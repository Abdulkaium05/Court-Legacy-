export type AppTheme = 'dark' | 'sky' | 'emerald' | 'sunset' | 'crimson' | 'ocean' | 'admin';

export interface ThemeMeta {
  id: AppTheme;
  label: string;
  labelEn: string;
  subtitle: string;
  subtitleEn: string;
  mode: 'dark' | 'light';
  swatches: [string, string, string]; // [bg, card, accent]
  accentHex: string;
}

export const THEME_OPTIONS: ThemeMeta[] = [
  {
    id: 'dark',
    label: 'রয়েল বেগুনি',
    labelEn: 'Royal Purple',
    subtitle: 'রাতের কোর্ট · অবসিডিয়ান ও বেগুনি',
    subtitleEn: 'Night court · Obsidian & violet',
    mode: 'dark',
    swatches: ['#07050D', '#171026', '#9333EA'],
    accentHex: '#9333EA',
  },
  {
    id: 'sky',
    label: 'সাদা ও আকাশি',
    labelEn: 'Daylight Sky',
    subtitle: 'উজ্জ্বল ফ্রেশ লুক · সাদা ও স্কাই ব্লু',
    subtitleEn: 'Crisp light mode · White & sky blue',
    mode: 'light',
    swatches: ['#F4FAFF', '#FFFFFF', '#0284C7'],
    accentHex: '#0284C7',
  },
  {
    id: 'emerald',
    label: 'ডার্ক এমারেল্ড',
    labelEn: 'Dark Emerald',
    subtitle: 'ইনডোর কোর্ট ম্যাট · গাঢ় সবুজ ও মিন্ট',
    subtitleEn: 'Indoor court mat · Deep green & mint',
    mode: 'dark',
    swatches: ['#040C0A', '#0D1F1B', '#10B981'],
    accentHex: '#10B981',
  },
  {
    id: 'sunset',
    label: 'সানসেট অ্যাম্বার',
    labelEn: 'Sunset Amber',
    subtitle: 'চ্যাম্পিয়ন ট্রফি · চারকোল ও গোল্ড',
    subtitleEn: 'Champion trophy · Charcoal & gold',
    mode: 'dark',
    swatches: ['#0E0805', '#1F130C', '#F59E0B'],
    accentHex: '#F59E0B',
  },
  {
    id: 'crimson',
    label: 'ক্রিমসন নাইট',
    labelEn: 'Crimson Night',
    subtitle: 'তীব্র ম্যাচ এনার্জি · ডিপ ওয়াইন ও রোজ',
    subtitleEn: 'Match intensity · Deep wine & rose',
    mode: 'dark',
    swatches: ['#0D0508', '#1F0C13', '#E11D48'],
    accentHex: '#E11D48',
  },
  {
    id: 'ocean',
    label: 'মিডনাইট ওশান',
    labelEn: 'Midnight Ocean',
    subtitle: 'কুল সাইবার কোর্ট · নেভি ও সায়ান',
    subtitleEn: 'Cool cyber court · Navy & cyan',
    mode: 'dark',
    swatches: ['#040B16', '#0B182B', '#06B6D4'],
    accentHex: '#06B6D4',
  },
  {
    id: 'admin',
    label: 'কমান্ড কনসোল (Admin)',
    labelEn: 'Command Console (Admin)',
    subtitle: 'ইঞ্জিনিয়ার ও ক্রিয়েটার · অবসিডিয়ান ও এমারেল্ড সায়ান',
    subtitleEn: 'Engineer console · Obsidian & emerald cyan',
    mode: 'dark',
    swatches: ['#040907', '#0A1612', '#10B981'],
    accentHex: '#10B981',
  },
];
