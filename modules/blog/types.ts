export interface BlogCompanyProfile {
  rank: number;
  id: string;
  name: string;
  categoryLabel: string;
  websiteUrl: string;
  paragraphs: string[];
  /** Optional internal link to an existing product listing on NaijaLaunches */
  internalProductPath?: string;
  /** Optional internal link to an existing category page on NaijaLaunches */
  internalCategoryPath?: string;
  internalCategoryLabel?: string;
}

export interface BlogArticleSection {
  id: string;
  heading: string;
  paragraphs?: string[];
  numberedPoints?: Array<{
    title: string;
    body: string;
  }>;
  ctaText?: string;
}

export interface BlogFaqItem {
  question: string;
  answer: string;
}

export interface BlogPost {
  slug: string;
  title: string;
  seoTitle: string;
  metaDescription: string;
  focusKeyword: string;
  keywords: string[];
  category: string;
  publishedAt: string;
  updatedAt?: string;
  author: string;
  readingTimeMinutes: number;
  coverImage: {
    src: string;
    alt: string;
    width: number;
    height: number;
  };
  introParagraphs: string[];
  companies: BlogCompanyProfile[];
  sections: BlogArticleSection[];
  faqs: BlogFaqItem[];
  editorialNote: string;
}
