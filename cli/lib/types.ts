export interface CategoryConfig {
  id: string;
  label: string;
  description: string;
}

export interface SiteConfig {
  siteTitle: string;
  siteDescription: string;
  siteUrl: string;
  base: string;
  author: string;
  locale: string;
  disclosureTexts: {
    general: string;
    referral: string;
    coupang: string;
  };
  forbiddenPhrases: string[];
  categories: CategoryConfig[];
}

export type TopicCategory = "start-guide" | "game-reviews" | "platforms" | "troubleshooting";

export interface SourceItem {
  id: string;
  name: string;
  url: string;
  category: TopicCategory;
  enabled: boolean;
}

export interface SourcesFile {
  sources: SourceItem[];
}

export type LinkCategory = "reward-platform" | "survey" | "saas" | "hardware" | "other";
export type LinkProvider = "manual" | "coupang" | "partnerstack" | "impact" | "freecash";
export type LinkStatus = "active" | "paused" | "pending_affiliate";
export type DisclosureType = "none" | "saas" | "coupang" | "referral" | "general";

export interface LinkItem {
  id: string;
  name: string;
  category: LinkCategory;
  provider: LinkProvider;
  status: LinkStatus;
  affiliate_url: string;
  official_url: string;
  disclosure_type: DisclosureType;
  price_note: string;
  commission_note: string;
  last_checked_at: string;
}

export interface LinksFile {
  links: LinkItem[];
}

export type TopicStatus = "queued" | "drafted" | "approved" | "published" | "skipped";

export interface TopicItem {
  id: string;
  status: TopicStatus;
  title: string;
  category: TopicCategory;
  keywords: string[];
  summary: string;
  source_urls: string[];
  link_ids: string[];
  priority: number;
  slug: string;
  created_at: string;
}

export interface TopicsFile {
  topics: TopicItem[];
}

export interface DisclosureSummary {
  showBanner: boolean;
  hasActiveAffiliate: boolean;
  hasReferral: boolean;
  hasCoupang: boolean;
  activeLinkIds: string[];
}

export interface SocialPostedEntry {
  slug: string;
  posted_at: string;
  message_id?: number;
}

export interface SocialPostedFile {
  telegram: SocialPostedEntry[];
}
