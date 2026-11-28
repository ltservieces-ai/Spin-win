import brandLogoImg from './images/brand_emblem_logo_1795839405460.jpg';
import heroBannerImg from './images/hero_invest_banner_1795839405374.jpg';
import planDailyImg from './images/plan_daily_card_1795839405147.jpg';
import planOfferImg from './images/plan_offer_vault_1795839405829.jpg';
import planVipImg from './images/plan_vip_chest_1795839405770.jpg';

export const BRAND_ASSETS = {
  brandLogo: brandLogoImg,
  heroBanner: heroBannerImg,
  planDaily: planDailyImg,
  planOffer: planOfferImg,
  planVip: planVipImg,
};

const LEGACY_MAP: Record<string, string> = {
  'brand_emblem_logo_1795839405460.jpg': brandLogoImg,
  'hero_invest_banner_1795839405374.jpg': heroBannerImg,
  'plan_daily_card_1795839405147.jpg': planDailyImg,
  'plan_offer_vault_1795839405829.jpg': planOfferImg,
  'plan_vip_chest_1795839405770.jpg': planVipImg,
};

export function resolveImageUrl(url?: string, fallback: string = planOfferImg): string {
  const clean = (url || '').trim();
  if (!clean) return fallback;
  if (/^https?:\/\//i.test(clean) || clean.startsWith('data:image/')) {
    return clean;
  }
  const fileName = clean.split('/').pop() || '';
  if (LEGACY_MAP[fileName]) {
    return LEGACY_MAP[fileName];
  }
  return clean.startsWith('/') ? clean : fallback;
}
