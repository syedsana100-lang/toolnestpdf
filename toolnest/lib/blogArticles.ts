import { posts, SITE_NAME } from "@/lib/data";

export interface VisualSlot {
  id: string;
  label: string;
  defaultImage: string;
  defaultCaption: string;
  defaultAlt: string;
}

export interface ArticleSection {
  h2: string;
  h3?: string;
  h4?: string;
  h5?: string;
  h6?: string;
  paragraphs: string[];
  bullets?: string[];
  visualSlot?: VisualSlot;
}

export interface BlogArticleData {
  slug: string;
  title: string;
  cat: string;
  date: string;
  updatedDate: string;
  readTime: string;
  author: string;
  role: string;
  excerpt: string;
  coverImage: string;
  coverAlt: string;
  coverCaption: string;
  ctaToolHref: string;
  ctaToolLabel: string;
  keywords: string[];
  sections: ArticleSection[];
}

const ARTICLES: Record<string, BlogArticleData> = {
  "emi-guide": {
    slug: "emi-guide",
    title: "How EMI is calculated: a simple guide",
    cat: "Finance",
    date: "Dec 1, 2026",
    updatedDate: "Dec 17, 2026",
    readTime: "4 min read",
    author: "ToolNest Editorial",
    role: "Personal Finance & Utility Guides",
    excerpt: "A plain-English look at what goes into your monthly loan payment, reducing-balance amortization, and tenure trade-offs.",
    coverImage: "/blog/emi-guide.svg",
    coverAlt: "Calculator showing a monthly loan payment",
    coverCaption: "Reducing-balance EMI balances principal repayment and interest over your loan tenure.",
    ctaToolHref: "/tools/emi",
    ctaToolLabel: "Open EMI Calculator",
    keywords: ["EMI calculator", "loan EMI formula", "reducing balance EMI", "home loan tenure", "interest vs principal"],
    sections: [
      {
        h2: "What Determines Your Monthly EMI?",
        h3: "Principal, Annual Interest Rate, and Tenure",
        paragraphs: [
          "Equated Monthly Installment (EMI) combines principal repayment and loan interest into a fixed monthly payment across your loan tenure.",
          "The standard reducing-balance formula is EMI = P × r × (1 + r)ⁿ ÷ ((1 + r)ⁿ − 1), where P is the loan principal, r is the monthly interest rate (annual rate ÷ 1200), and n is the total number of months.",
        ],
        bullets: [
          "Higher principal increases your monthly EMI proportionally.",
          "Higher interest rates raise total borrowing cost over the full term.",
          "Longer tenures reduce monthly EMI but increase total interest paid.",
        ],
        visualSlot: {
          id: "emi-breakdown-slot",
          label: "EMI Principal vs. Interest Visual",
          defaultImage: "/blog/emi-guide.svg",
          defaultCaption: "Testing shorter vs. longer tenures helps balance monthly cash flow and total interest.",
          defaultAlt: "EMI calculator visual illustration",
        },
      },
      {
        h2: "Why Early EMIs Have More Interest",
        h4: "How Reducing-Balance Amortization Works",
        paragraphs: [
          "In early months, the outstanding loan balance is at its peak, so monthly interest charged on the remaining principal makes up a larger share of the EMI.",
          "As principal reduces month after month, the interest portion shrinks and principal repayment accelerates.",
        ],
        bullets: [
          "Compare 10-year, 15-year, and 20-year tenures before finalizing a loan.",
          "Check whether part-prepayments or tenure reductions fit your monthly budget.",
        ],
      },
    ],
  },
  "sip-vs-lumpsum": {
    slug: "sip-vs-lumpsum",
    title: "SIP vs lump sum: what to know",
    cat: "Investing",
    date: "Nov 24, 2026",
    updatedDate: "Dec 17, 2026",
    readTime: "4 min read",
    author: "ToolNest Editorial",
    role: "Personal Finance & Utility Guides",
    excerpt: "Two ways to invest, and the trade-offs around cash flow, volatility, and time horizon.",
    coverImage: "/blog/sip-vs-lumpsum.svg",
    coverAlt: "Bar chart showing investment growth over time",
    coverCaption: "Consistent monthly investing or lump-sum allocation works best when matched to your goal timeline.",
    ctaToolHref: "/tools/sip",
    ctaToolLabel: "Open SIP Calculator",
    keywords: ["SIP calculator", "SIP vs lump sum", "mutual fund SIP", "compounding returns", "monthly investing"],
    sections: [
      {
        h2: "How SIP Differs From Lump Sum Investing",
        h3: "Monthly Discipline vs. Upfront Capital",
        paragraphs: [
          "A Systematic Investment Plan (SIP) invests a fixed amount every month, aligning naturally with regular salary or business cash flow.",
          "A lump sum invests a single larger amount upfront, which can benefit when deployed over a long horizon without near-term liquidity needs.",
        ],
        bullets: [
          "SIP builds steady investing habits with smaller monthly commitments.",
          "Both approaches rely on time in the market and realistic return assumptions.",
        ],
        visualSlot: {
          id: "sip-growth-slot",
          label: "Long-Term Wealth Compounding Visual",
          defaultImage: "/blog/sip-vs-lumpsum.svg",
          defaultCaption: "Adjusting monthly amount, expected annual return, and years shows compounding impact.",
          defaultAlt: "Investment growth bar chart illustration",
        },
      },
      {
        h2: "Planning Your Goal Horizon",
        h4: "Using Estimates Responsibly",
        paragraphs: [
          "Calculator projections use steady rate assumptions for illustration; actual market returns fluctuate and are not guaranteed.",
          "Always match your investment horizon and risk tolerance to your financial goals.",
        ],
      },
    ],
  },
  "reduce-file-size": {
    slug: "reduce-file-size",
    title: "5 ways to reduce PDF and image size",
    cat: "Productivity",
    date: "Nov 18, 2026",
    updatedDate: "Dec 17, 2026",
    readTime: "4 min read",
    author: "ToolNest Editorial",
    role: "Document & Image Workflow Guides",
    excerpt: "Practical ways to shrink PDFs and images for email attachments, portals, and faster sharing.",
    coverImage: "/blog/reduce-file-size.svg",
    coverAlt: "Documents being compressed into a smaller file",
    coverCaption: "Optimizing resolution and compression keeps documents readable while cutting file weight.",
    ctaToolHref: "/tools/compress-pdf",
    ctaToolLabel: "Open Compress PDF",
    keywords: ["compress PDF", "reduce PDF size", "compress image", "PDF optimization", "browser PDF tools"],
    sections: [
      {
        h2: "Practical Ways to Shrink Large Files",
        h3: "Resolution, Compression Presets, and Clean Exports",
        paragraphs: [
          "Oversized PDFs and images often happen when scanned pages are saved at excessive resolution or exported without compression.",
          "Choose Recommended compression when balancing text/visual clarity and smaller size, or Extreme when strict upload limits apply.",
        ],
        bullets: [
          "Compress high-resolution photos before embedding them into documents.",
          "Remove unnecessary pages or split large PDFs into smaller sections.",
          "Use browser-based tools so files stay on your device during processing.",
        ],
        visualSlot: {
          id: "compress-workflow-slot",
          label: "File Compression Workflow Visual",
          defaultImage: "/blog/reduce-file-size.svg",
          defaultCaption: "Test different compression levels and inspect output quality before sharing.",
          defaultAlt: "Document compression illustration",
        },
      },
      {
        h2: "Choosing the Right Format",
        h4: "PDF, JPG, PNG, and WebP",
        paragraphs: [
          "Use JPG or WebP for photographs and web sharing, and keep crisp settings when legibility of fine print matters.",
        ],
      },
    ],
  },
};

export function getRichArticle(slug: string): BlogArticleData {
  if (ARTICLES[slug]) return ARTICLES[slug];
  const basePost = posts.find((p) => p.slug === slug) ?? posts[0];
  return {
    slug: basePost.slug,
    title: basePost.title,
    cat: basePost.cat,
    date: basePost.date,
    updatedDate: basePost.date,
    readTime: "3 min read",
    author: SITE_NAME,
    role: "Editorial Guide",
    excerpt: basePost.excerpt,
    coverImage: basePost.image || "/blog/reduce-file-size.svg",
    coverAlt: basePost.alt || basePost.title,
    coverCaption: basePost.excerpt,
    ctaToolHref: "/tools",
    ctaToolLabel: "Browse All Tools",
    keywords: [basePost.cat, SITE_NAME, "online tools"],
    sections: [
      {
        h2: "Overview",
        paragraphs: basePost.body,
      },
    ],
  };
}
