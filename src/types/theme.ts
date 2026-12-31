export type AppTheme = 'dark' | 'sky' | 'emerald' | 'sunset' | 'crimson' | 'ocean' | 'admin';

export interface ThemeMeta {
  id: AppTheme;
  label: string;
  subtitle: string;
  mode: 'dark' | 'light';
  swatches: [string, string, string]; // [bg, card, accent]
  accentHex: string;
}

export const THEME_OPTIONS: ThemeMeta[] = [
  {
    id: 'dark',
    label: 'রয়েল বেগুনি',
    subtitle: 'রাতের কোর্ট · অবসিডিয়ান ও বেগুনি',
    mode: 'dark',
    swatches: ['#07050D', '#171026', '#9333EA'],
    accentHex: '#9333EA',
  },
  {
    id: 'sky',
    label: 'সাদা ও আকাশি',
    subtitle: 'উজ্জ্বল ফ্রেশ লুক · সাদা ও স্কাই ব্লু',
    mode: 'light',
    swatches: ['#F4FAFF', '#FFFFFF', '#0284C7'],
    accentHex: '#0284C7',
  },
  {
    id: 'emerald',
    label: 'ডার্ক এমারেল্ড',
    subtitle: 'ইনডোর কোর্ট ম্যাট · গাঢ় সবুজ ও মিন্ট',
    mode: 'dark',
    swatches: ['#040C0A', '#0D1F1B', '#10B981'],
    accentHex: '#10B981',
  },
  {
    id: 'sunset',
    label: 'সানসেট অ্যাম্বার',
    subtitle: 'চ্যাম্পিয়ন ট্রফি · চারকোল ও গোল্ড',
    mode: 'dark',
    swatches: ['#0E0805', '#1F130C', '#F59E0B'],
    accentHex: '#F59E0B',
  },
  {
    id: 'crimson',
    label: 'ক্রিমসন নাইট',
    subtitle: 'তীব্র ম্যাচ এনার্জি · ডিপ ওয়াইন ও রোজ',
    mode: 'dark',
    swatches: ['#0D0508', '#1F0C13', '#E11D48'],
    accentHex: '#E11D48',
  },
  {
    id: 'ocean',
    label: 'মিডনাইট ওশান',
    subtitle: 'কুল সাইবার কোর্ট · নেভি ও সায়ান',
    mode: 'dark',
    swatches: ['#040B16', '#0B182B', '#06B6D4'],
    accentHex: '#06B6D4',
  },
  {
    id: 'admin',
    label: 'কমান্ড কনসোল (Admin)',
    subtitle: 'ইঞ্জিনিয়ার ও ক্রিয়েটার · অবসিডিয়ান ও এমারেল্ড সায়ান',
    mode: 'dark',
    swatches: ['#040907', '#0A1612', '#10B981'],
    accentHex: '#10B981',
  },
];
