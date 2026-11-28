export type Language = 'en' | 'hi';
export type ThemeMode = 'light' | 'dark';
export type UserRole = 'user' | 'admin';
export type AppTab = 'home' | 'income' | 'wheel' | 'team' | 'profile';

export interface UserProfile {
  name: string;
  email?: string;
  phone: string;
  inviteCode: string;
  balance: number;
  rechargeBalance: number;
  totalIncome: number;
  freeSpinsLeft: number;
  blocked: boolean;
  createdAt: string;
}

export interface ProductPlan {
  id: string;
  name: string;
  category: 'normal' | 'vip';
  price: number;
  dailyIncome: number;
  days: number;
  priceIncreaseAmount: number;
  priceIncreaseDays: number;
  limit: number;
  image: string;
  images?: string[];
  description?: string;
  views: number;
  purchases: number;
}

export interface UserPlanItem {
  id: string;
  userPhone: string;
  productId: string;
  productName: string;
  purchasePrice: number;
  currentValue: number;
  dailyIncome: number;
  days: number;
  daysClaimed: number;
  priceIncreaseAmount: number;
  priceIncreaseDays: number;
  priceHikeCredited: number;
  lastClaimAt: string | null;
  status: 'Active' | 'Completed';
  createdAt: string;
}

export interface OrderItem {
  orderId: string;
  userPhone: string;
  productId: string;
  productName: string;
  amount: number;
  dailyIncome: number;
  days: number;
  payMode: 'upi' | 'ton' | 'wallet';
  utr: string;
  status: 'Pending Verification' | 'Approved' | 'Rejected';
  createdAt: string;
}

export interface WithdrawalItem {
  id: string;
  userPhone: string;
  amount: number;
  destination: string;
  status: 'Pending' | 'Paid' | 'Rejected';
  createdAt: string;
}

export interface AppSettings {
  maintenance: boolean;
  maintenanceMsg: string;
  supportLink: string;
  channelLink: string;
  upiEnabled: boolean;
  upiId: string;
  merchantName: string;
  tonEnabled: boolean;
  tonAddress: string;
  tonRateInr: number;
  imgbbApiKey?: string;
  popup: {
    enabled: boolean;
    title: string;
    minDeposit: number;
    minWithdraw: number;
    level1: number;
    level2: number;
    level3: number;
  };
}

export interface TeamStats {
  level1: number;
  level2: number;
  level3: number;
  total: number;
}

export interface CheckoutTarget {
  productId: string;
  productName: string;
  amount: number;
  dailyIncome: number;
  days: number;
}
