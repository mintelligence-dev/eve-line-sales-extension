/**
 * M Intelligence's settings for the line-sales extension: the company, the
 * demo form, and the ready-made LINE cards for the welcome card's buttons and
 * the quick-reply chips under every answer, in Thai and in English. A customer
 * who writes in English gets the English ones. agent/extensions/sales.ts
 * mounts the extension with it. Secrets and IDs come from environment
 * variables; see .env.example.
 *
 * The card content mirrors agent/instructions/10-company.md, 20-services.md
 * and 30-use-cases.md. Change both together, in both languages: these cards
 * answer instantly without the model, so they never see the instructions.
 */

import {
  type LineFlexBubble,
  type LineFlexComponent,
  type LineFlexMessage,
  type LineQuickReplyItem,
  lineFlex,
  lineLocation,
  quickReplyItem,
} from "@mintelligence/chat-adapter-line";
import type { CardElement } from "chat";

const BRAND = "#1E40AF";
const ON_BRAND_MUTED = "#FFFFFFB3";
const BODY = "#1F2937";
const WEBSITE = "https://m-intelligence.tech";
const EMAIL = "contact@m-intelligence.tech";
const ADDRESS =
  "เลขที่ 75/42 ชั้น 14 อาคารริชมอนด์ ซอยสุขุมวิท 26 แขวงคลองตัน เขตคลองเตย กรุงเทพฯ 10110";
const ADDRESS_EN =
  "75/42 Richmond Building, 14th Floor, Soi Sukhumvit 26, Khlong Tan, Khlong Toei, Bangkok 10110";
const MAP_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  "อาคารริชมอนด์ ซอยสุขุมวิท 26 กรุงเทพฯ"
)}`;

/**
 * Action ID of every "ขอนัดเดโม" / "Book a demo" button and chip. The LINE
 * channel answers it with the demo form itself rather than asking the model.
 */
const DEMO_ACTION_ID = "ask:demo";

/** One card in a carousel: a coloured header, a short summary, and points. */
interface InfoCard {
  /** Postback data of the "Ask more" button; the bot maps it to a question. */
  ask: string;
  /** Small caption above the title. */
  label: string;
  /** Opens the website when set. */
  link?: string;
  points: string[];
  summary?: string;
  title: string;
}

/** The words on an info card's buttons, in one language. */
interface InfoButtons {
  askMore: string;
  /** What the "Ask more" button says in the chat. */
  askMoreSaid: (title: string) => string;
  website: string;
}

const TH_BUTTONS: InfoButtons = {
  askMore: "ถามเพิ่ม",
  askMoreSaid: (title) => `อยากรู้เพิ่มเรื่อง ${title}`,
  website: "ดูบนเว็บไซต์",
};

const EN_BUTTONS: InfoButtons = {
  askMore: "Ask more",
  askMoreSaid: (title) => `Tell me more about ${title}`,
  website: "View on website",
};

const bullet = (value: string): LineFlexComponent => ({
  contents: [
    { color: BRAND, flex: 0, size: "sm", text: "•", type: "text" },
    { color: BODY, flex: 1, size: "sm", text: value, type: "text", wrap: true },
  ],
  layout: "baseline",
  spacing: "sm",
  type: "box",
});

function infoBubble(card: InfoCard, buttons: InfoButtons): LineFlexBubble {
  const body: LineFlexComponent[] = card.summary
    ? [
        { color: BODY, size: "sm", text: card.summary, type: "text", wrap: true },
        { margin: "md", type: "separator" },
        ...card.points.map(bullet),
      ]
    : card.points.map(bullet);
  const footer: LineFlexComponent[] = [
    {
      action: {
        data: card.ask,
        displayText: buttons.askMoreSaid(card.title),
        label: buttons.askMore,
        type: "postback",
      },
      color: BRAND,
      height: "sm",
      style: "primary",
      type: "button",
    },
  ];
  if (card.link) {
    footer.push({
      action: { label: buttons.website, type: "uri", uri: card.link },
      height: "sm",
      style: "link",
      type: "button",
    });
  }
  return {
    body: { contents: body, layout: "vertical", spacing: "sm", type: "box" },
    footer: { contents: footer, layout: "vertical", spacing: "sm", type: "box" },
    header: {
      backgroundColor: BRAND,
      contents: [
        { color: ON_BRAND_MUTED, size: "xxs", text: card.label, type: "text", wrap: true },
        { color: "#FFFFFF", size: "lg", text: card.title, type: "text", weight: "bold", wrap: true },
      ],
      layout: "vertical",
      paddingAll: "16px",
      type: "box",
    },
    size: "kilo",
    type: "bubble",
  };
}

const carousel = (altText: string, cards: InfoCard[], buttons: InfoButtons): LineFlexMessage =>
  lineFlex(altText, { contents: cards.map((card) => infoBubble(card, buttons)), type: "carousel" });

const SERVICES = carousel(
  "บริการของ M Intelligence: Sales, Service, Marketing และ NetSuite ERP",
  [
    {
      ask: "ask:sales",
      label: "บริการหลัก",
      link: WEBSITE,
      points: ["จัดการ pipeline ได้จริง", "เห็นข้อมูลลูกค้าแบบ real-time"],
      summary: "วาง CRM ให้ทีมขายปิดดีลเร็วขึ้น",
      title: "Sales solution",
    },
    {
      ask: "ask:service",
      label: "บริการหลัก",
      link: WEBSITE,
      points: ["จัดการ case", "ทำ automation ของกระบวนการซัพพอร์ต"],
      summary: "งานบริการลูกค้าครบทุก touchpoint",
      title: "Service solution",
    },
    {
      ask: "ask:marketing",
      label: "บริการหลัก",
      link: WEBSITE,
      points: [
        "อีเมล มือถือ โซเชียล โฆษณา และเว็บ",
        "Email marketing และ SMS/MMS/push",
        "Social publishing และ social listening",
      ],
      summary: "Personalised customer journey ข้ามช่องทาง ด้วย Marketing Cloud",
      title: "Marketing solution",
    },
    {
      ask: "ask:erp",
      label: "บริการหลัก",
      link: WEBSITE,
      points: ["การเงิน", "สินค้าคงคลังและจัดซื้อ", "Operation"],
      summary: "รวมงานไว้ในระบบ ERP บนคลาวด์ตัวเดียว",
      title: "NetSuite ERP",
    },
    {
      ask: "ask:platforms",
      label: "แพลตฟอร์มที่เรา implement",
      points: [
        "DocuSign: e-signature และ contract management",
        "Genesys: contact center บนคลาวด์",
        "Connector: LINE, Facebook, Instagram, TikTok, X, Pantip",
      ],
      summary:
        "Salesforce: Sales, Service, Marketing, Experience Cloud, Field Sales, Tableau Next, MuleSoft, Slack, AgentForce, CRM Analytics, Data Cloud",
      title: "Salesforce และอื่น ๆ",
    },
    {
      ask: "ask:engagement",
      label: "รูปแบบการทำงาน",
      points: [
        "Strategic consulting: วางแผน Digital Transformation",
        "Implementation: ติดตั้งและปรับแต่งแพลตฟอร์ม",
        "Managed services: ดูแลระบบต่อเนื่องหลังส่งมอบ",
      ],
      title: "ทำงานกับเรา 3 แบบ",
    },
  ],
  TH_BUTTONS
);

const SERVICES_EN = carousel(
  "M Intelligence services: Sales, Service, Marketing and NetSuite ERP",
  [
    {
      ask: "ask:sales",
      label: "Core service",
      link: WEBSITE,
      points: ["A pipeline you can actually manage", "Real-time customer data"],
      summary: "CRM that helps sales teams close deals faster",
      title: "Sales solution",
    },
    {
      ask: "ask:service",
      label: "Core service",
      link: WEBSITE,
      points: ["Case management", "Automation of the support process"],
      summary: "Customer service across every touchpoint",
      title: "Service solution",
    },
    {
      ask: "ask:marketing",
      label: "Core service",
      link: WEBSITE,
      points: [
        "Email, mobile, social, ads and web",
        "Email marketing and SMS/MMS/push",
        "Social publishing and social listening",
      ],
      summary: "Personalised customer journeys across channels, with Marketing Cloud",
      title: "Marketing solution",
    },
    {
      ask: "ask:erp",
      label: "Core service",
      link: WEBSITE,
      points: ["Finance", "Inventory and purchasing", "Operations"],
      summary: "All of it in one cloud ERP system",
      title: "NetSuite ERP",
    },
    {
      ask: "ask:platforms",
      label: "Platforms we implement",
      points: [
        "DocuSign: e-signature and contract management",
        "Genesys: cloud contact center",
        "Connectors: LINE, Facebook, Instagram, TikTok, X, Pantip",
      ],
      summary:
        "Salesforce: Sales, Service, Marketing, Experience Cloud, Field Sales, Tableau Next, MuleSoft, Slack, AgentForce, CRM Analytics, Data Cloud",
      title: "Salesforce and more",
    },
    {
      ask: "ask:engagement",
      label: "How we work",
      points: [
        "Strategic consulting: planning your Digital Transformation",
        "Implementation: setting up and tailoring the platform",
        "Managed services: ongoing care after handover",
      ],
      title: "3 ways to work with us",
    },
  ],
  EN_BUTTONS
);

const USE_CASES = carousel(
  "ตัวอย่างลูกค้า: ธนาคารเกียรตินาคินภัทร กรุงศรีอยุธยา ไทยพาณิชย์ Sompo และ SCB Protect",
  [
    {
      ask: "ask:case-kkp",
      label: "ธนาคาร · Service / Marketing",
      points: [
        "Knowledge Base Management",
        "Feedback Management (แบบสำรวจลูกค้า)",
        "Campaign Management",
      ],
      title: "ธนาคารเกียรตินาคินภัทร",
    },
    {
      ask: "ask:case-krungsri",
      label: "ธนาคาร · Service",
      points: ["Contact Center", "Omnichannel ทั้ง voice และ non-voice", "Social Listening"],
      title: "ธนาคารกรุงศรีอยุธยา",
    },
    {
      ask: "ask:case-scb",
      label: "ธนาคาร · Sales / Service / Marketing",
      points: ["Lead Management และ automation", "Renewal Management", "Knowledge Base"],
      title: "ธนาคารไทยพาณิชย์",
    },
    {
      ask: "ask:case-sompo",
      label: "ประกันภัย · Service",
      points: ["Case Management", "Social Connection: LINE, Facebook", "Claim Process"],
      title: "Sompo",
    },
    {
      ask: "ask:case-scbprotect",
      label: "ประกันภัย",
      points: ["Lead nurturing", "Social Connection: LINE", "SMS Engagement"],
      title: "SCB Protect",
    },
  ],
  TH_BUTTONS
);

const USE_CASES_EN = carousel(
  "Customer cases: Kiatnakin Phatra Bank, Krungsri, Siam Commercial Bank, Sompo and SCB Protect",
  [
    {
      ask: "ask:case-kkp",
      label: "Banking · Service / Marketing",
      points: [
        "Knowledge Base Management",
        "Feedback Management (customer surveys)",
        "Campaign Management",
      ],
      title: "Kiatnakin Phatra Bank",
    },
    {
      ask: "ask:case-krungsri",
      label: "Banking · Service",
      points: ["Contact Center", "Omnichannel, voice and non-voice", "Social Listening"],
      title: "Krungsri (Bank of Ayudhya)",
    },
    {
      ask: "ask:case-scb",
      label: "Banking · Sales / Service / Marketing",
      points: ["Lead Management and automation", "Renewal Management", "Knowledge Base"],
      title: "Siam Commercial Bank",
    },
    {
      ask: "ask:case-sompo",
      label: "Insurance · Service",
      points: ["Case Management", "Social Connection: LINE, Facebook", "Claim Process"],
      title: "Sompo",
    },
    {
      ask: "ask:case-scbprotect",
      label: "Insurance",
      points: ["Lead nurturing", "Social Connection: LINE", "SMS Engagement"],
      title: "SCB Protect",
    },
  ],
  EN_BUTTONS
);

const row = (label: string, value: string): LineFlexComponent => ({
  contents: [
    { color: "#6B7280", flex: 2, size: "sm", text: label, type: "text" },
    { color: BODY, flex: 5, size: "sm", text: value, type: "text", wrap: true },
  ],
  layout: "baseline",
  spacing: "sm",
  type: "box",
});

/** The words on the contact card, in one language. */
interface ContactText {
  address: string;
  addressLabel: string;
  altText: string;
  bookDemo: string;
  copyEmail: string;
  email: string;
  map: string;
  openWebsite: string;
  title: string;
  website: string;
}

const contactCard = (text: ContactText): LineFlexMessage =>
  lineFlex(text.altText, {
    body: {
      contents: [
        row(text.email, EMAIL),
        row(text.website, "m-intelligence.tech"),
        row(text.addressLabel, text.address),
      ],
      layout: "vertical",
      spacing: "md",
      type: "box",
    },
    footer: {
      contents: [
        {
          action: { clipboardText: EMAIL, label: text.copyEmail, type: "clipboard" },
          color: BRAND,
          height: "sm",
          style: "primary",
          type: "button",
        },
        {
          action: {
            data: DEMO_ACTION_ID,
            displayText: text.bookDemo,
            label: text.bookDemo,
            type: "postback",
          },
          height: "sm",
          style: "secondary",
          type: "button",
        },
        {
          action: { label: text.openWebsite, type: "uri", uri: WEBSITE },
          height: "sm",
          style: "secondary",
          type: "button",
        },
        {
          action: { label: text.map, type: "uri", uri: MAP_URL },
          height: "sm",
          style: "link",
          type: "button",
        },
      ],
      layout: "vertical",
      spacing: "sm",
      type: "box",
    },
    header: {
      backgroundColor: BRAND,
      contents: [
        { color: ON_BRAND_MUTED, size: "xxs", text: "M Intelligence Co., Ltd.", type: "text" },
        { color: "#FFFFFF", size: "lg", text: text.title, type: "text", weight: "bold" },
      ],
      layout: "vertical",
      paddingAll: "16px",
      type: "box",
    },
    type: "bubble",
  });

const CONTACT = contactCard({
  address: ADDRESS,
  addressLabel: "ที่อยู่",
  altText: `ติดต่อทีมขาย M Intelligence: ${EMAIL}`,
  bookDemo: "ขอนัดเดโม",
  copyEmail: "คัดลอกอีเมล",
  email: "อีเมล",
  map: "ดูแผนที่",
  openWebsite: "เปิดเว็บไซต์",
  title: "ติดต่อทีมขาย",
  website: "เว็บไซต์",
});

const CONTACT_EN = contactCard({
  address: ADDRESS_EN,
  addressLabel: "Address",
  altText: `Contact M Intelligence sales: ${EMAIL}`,
  bookDemo: "Book a demo",
  copyEmail: "Copy email",
  email: "Email",
  map: "View map",
  openWebsite: "Open website",
  title: "Contact sales",
  website: "Website",
});

/** Cards answered instantly, by the postback data of the welcome card's buttons. */
const infoCards: Readonly<Record<string, LineFlexMessage>> = {
  "contact-sales": CONTACT,
  services: SERVICES,
  "use-cases": USE_CASES,
};

const infoCardsEn: Readonly<Record<string, LineFlexMessage>> = {
  "contact-sales": CONTACT_EN,
  services: SERVICES_EN,
  "use-cases": USE_CASES_EN,
};

/** Questions behind each card's "Ask more" button, answered by the model. */
const askPrompts: Readonly<Record<string, string>> = {
  "ask:case-kkp": "เล่าเคสที่ M Intelligence ทำให้ธนาคารเกียรตินาคินภัทรให้ฟังหน่อย",
  "ask:case-krungsri": "เล่าเคสที่ M Intelligence ทำให้ธนาคารกรุงศรีอยุธยาให้ฟังหน่อย",
  "ask:case-scb": "เล่าเคสที่ M Intelligence ทำให้ธนาคารไทยพาณิชย์ให้ฟังหน่อย",
  "ask:case-scbprotect": "เล่าเคสที่ M Intelligence ทำให้ SCB Protect ให้ฟังหน่อย",
  "ask:case-sompo": "เล่าเคสที่ M Intelligence ทำให้ Sompo ให้ฟังหน่อย",
  "ask:engagement": "รูปแบบการทำงานกับ M Intelligence ทั้ง 3 แบบต่างกันอย่างไร",
  "ask:erp": "อธิบาย NetSuite ERP ที่ M Intelligence ทำให้ละเอียดขึ้น",
  "ask:marketing": "อธิบาย Marketing solution ของ M Intelligence ให้ละเอียดขึ้น",
  "ask:platforms": "M Intelligence implement แพลตฟอร์มอะไรบ้าง และมี connector อะไรที่พัฒนาเอง",
  "ask:sales": "อธิบาย Sales solution ของ M Intelligence ให้ละเอียดขึ้น ว่าช่วยทีมขายได้อย่างไร",
  "ask:service": "อธิบาย Service solution ของ M Intelligence ให้ละเอียดขึ้น",
};

/** The same questions in English, so the model answers an English customer in English. */
const askPromptsEn: Readonly<Record<string, string>> = {
  "ask:case-kkp": "Tell me about the work M Intelligence did for Kiatnakin Phatra Bank",
  "ask:case-krungsri": "Tell me about the work M Intelligence did for Krungsri (Bank of Ayudhya)",
  "ask:case-scb": "Tell me about the work M Intelligence did for Siam Commercial Bank",
  "ask:case-scbprotect": "Tell me about the work M Intelligence did for SCB Protect",
  "ask:case-sompo": "Tell me about the work M Intelligence did for Sompo",
  "ask:engagement": "How do the 3 ways of working with M Intelligence differ?",
  "ask:erp": "Tell me more about the NetSuite ERP work M Intelligence does",
  "ask:marketing": "Tell me more about M Intelligence's Marketing solution",
  "ask:platforms": "Which platforms does M Intelligence implement, and which connectors has it built itself?",
  "ask:sales": "Tell me more about M Intelligence's Sales solution and how it helps sales teams",
  "ask:service": "Tell me more about M Intelligence's Service solution",
};

const chip = (data: string, label: string): LineQuickReplyItem =>
  quickReplyItem({ data, displayText: label, label, type: "postback" });

/** Quick-reply chips under every answer; the extension leaves out the one that opened a card. */
const FOLLOW_UPS: LineQuickReplyItem[] = [
  chip("services", "ดูบริการ"),
  chip("use-cases", "ตัวอย่างลูกค้า"),
  chip("contact-sales", "ติดต่อทีมขาย"),
  chip(DEMO_ACTION_ID, "ขอนัดเดโม"),
];

const FOLLOW_UPS_EN: LineQuickReplyItem[] = [
  chip("services", "Services"),
  chip("use-cases", "Customer cases"),
  chip("contact-sales", "Contact sales"),
  chip(DEMO_ACTION_ID, "Book a demo"),
];

/** Quick-start card shown when someone first messages the account. */
const WELCOME: CardElement = {
  children: [
    {
      content:
        "สอบถามเรื่อง Salesforce, Marketing Cloud, NetSuite หรือระบบ Contact Center ได้เลยครับ",
      type: "text",
    },
    {
      children: [
        { id: "services", label: "ดูบริการ", style: "primary", type: "button" },
        { id: "use-cases", label: "ตัวอย่างลูกค้า", type: "button" },
        { id: "contact-sales", label: "ติดต่อทีมขาย", type: "button" },
      ],
      type: "actions",
    },
  ],
  subtitle: "ผู้ช่วยตอบคำถามเรื่องบริการของเรา",
  title: "M Intelligence",
  type: "card",
};

const WELCOME_EN: CardElement = {
  children: [
    {
      content: "Ask us anything about Salesforce, Marketing Cloud, NetSuite or contact center systems.",
      type: "text",
    },
    {
      children: [
        { id: "services", label: "Services", style: "primary", type: "button" },
        { id: "use-cases", label: "Customer cases", type: "button" },
        { id: "contact-sales", label: "Contact sales", type: "button" },
      ],
      type: "actions",
    },
  ],
  subtitle: "Your assistant for questions about our services",
  title: "M Intelligence",
  type: "card",
};

const UPLOADS = `${WEBSITE}/wp-content/uploads`;

const env = (name: string): string | undefined => process.env[name]?.trim() || undefined;

export const lineSalesConfig = {
  company: { name: "M Intelligence", contactEmail: EMAIL, website: WEBSITE },
  brandColor: BRAND,
  /** Customers get cards in the language they write in; Thai until they write. The sales team reads Thai. */
  language: { customerDefault: "th", salesGroup: "th" } as const,
  demo: {
    /** The four service groups in agent/instructions/20-services.md. Saved to the Lead as they are. */
    topics: ["Sales solution", "Service solution", "Marketing solution", "NetSuite ERP"],
    leadSource: env("SALESFORCE_LEAD_SOURCE") ?? "LINE",
    requestsFile: env("DEMO_REQUESTS_FILE"),
  },
  salesforce: {
    loginUrl: env("SALESFORCE_LOGIN_URL"),
    clientId: env("SALESFORCE_CLIENT_ID"),
    clientSecret: env("SALESFORCE_CLIENT_SECRET"),
  },
  salesGroupId: env("LINE_SALES_GROUP_ID"),
  redisUrl: env("REDIS_URL"),
  cards: {
    welcome: WELCOME,
    info: infoCards,
    askPrompts,
    followUps: FOLLOW_UPS,
    demoActionId: DEMO_ACTION_ID,
    en: {
      welcome: WELCOME_EN,
      info: infoCardsEn,
      askPrompts: askPromptsEn,
      followUps: FOLLOW_UPS_EN,
    },
  },
  showcase: {
    /** 1536×1024 JPEG from the company website. */
    photoUrl: `${UPLOADS}/2023/07/futuristic-networking-technology-remix-with-woman-using-virtual-screen.jpg`,
    /** Second 1536×1024 JPEG, for carousels. */
    secondPhotoUrl: `${UPLOADS}/2026/06/Customer-Relationship-Management-copy.jpg`,
    /** 512×512 PNG logo, for the sender icon and a quick-reply icon. */
    iconUrl: `${UPLOADS}/2023/07/cropped-logo-1.png`,
    /** In English, like the rest of the showcase. */
    location: lineLocation({
      address: "Sukhumvit Road, Khlong Tan, Khlong Toei, Bangkok (near Soi Sukhumvit 26)",
      latitude: 13.7305,
      longitude: 100.5697,
      title: "BTS Phrom Phong",
    }),
  },
};
