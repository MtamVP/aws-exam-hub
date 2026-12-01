import { LearnLessonMeta, LearnProgressMap, LearnTrack } from '../../types/learn';

const LEARN_PROGRESS_KEY = 'aws_sim_learn_progress_v1';

export const LEARN_TRACKS: LearnTrack[] = [
  {
    id: 'saa-c03',
    code: 'SAA-C03',
    shortName: 'SAA',
    title: 'AWS Certified Solutions Architect – Associate',
    subtitle:
      'Sổ tay Section 1 → 28 chuẩn hóa, 15 bài dịch vụ chi tiết, mẫu kiến trúc tình huống (A–E), chiến thuật phòng thi (K–M) & sơ đồ kiến trúc (P–T).',
    level: 'Associate',
    examDomains: [
      { name: 'Domain 1: Secure Architectures', weightPercent: 30 },
      { name: 'Domain 2: Resilient Architectures', weightPercent: 26 },
      { name: 'Domain 3: High-Performing Architectures', weightPercent: 24 },
      { name: 'Domain 4: Cost-Optimized Architectures', weightPercent: 20 },
    ],
    groups: [
      'Sổ tay Lý thuyết (Section 1 → 28)',
      'Lộ trình & Kiến trúc Tình huống (A–E)',
      'Chiến thuật & Mẹo Phòng thi (K–M)',
      'Dịch vụ AWS Chi tiết (00–14)',
      'Sơ đồ Kiến trúc, So sánh & Labs (P–T)',
    ],
    lessonCount: 51,
    linkedExamCode: 'SAA-C03',
    loadLessonIndex: async () =>
      (await import('../generated/saa-learn-index.json')).default as LearnLessonMeta[],
    loadLessonContent: async (lesson: LearnLessonMeta) => {
      const res = await fetch(lesson.contentUrl);
      if (!res.ok) {
        throw new Error(`Không thể tải nội dung bài học (${res.status})`);
      }
      const data = (await res.json()) as { content?: string };
      if (typeof data.content !== 'string') {
        throw new Error('Nội dung bài học không hợp lệ.');
      }
      return data.content;
    },
  },
  {
    id: 'clf-c02',
    code: 'CLF-C02',
    shortName: 'CLF',
    title: 'AWS Certified Cloud Practitioner',
    subtitle:
      'Nền tảng Cloud Concepts, Security & Compliance, Core Services và Billing/Pricing dành cho người mới bắt đầu.',
    level: 'Foundational',
    examDomains: [
      { name: 'Cloud Concepts', weightPercent: 24 },
      { name: 'Security & Compliance', weightPercent: 30 },
      { name: 'Cloud Technology & Services', weightPercent: 34 },
      { name: 'Billing, Pricing & Support', weightPercent: 12 },
    ],
    groups: [],
    lessonCount: 0,
    linkedExamCode: 'CLF-C02',
    comingSoon: true,
  },
  {
    id: 'aif-c01',
    code: 'AIF-C01',
    shortName: 'AIF',
    title: 'AWS Certified AI Practitioner',
    subtitle:
      'Tổng hợp lý thuyết AI/ML, Generative AI, Amazon Bedrock, RAG, Prompt Engineering và Responsible AI.',
    level: 'Foundational',
    examDomains: [
      { name: 'Fundamentals of AI and ML', weightPercent: 20 },
      { name: 'Fundamentals of Generative AI', weightPercent: 24 },
      { name: 'Applications of Foundation Models', weightPercent: 28 },
      { name: 'Guidelines for Responsible AI', weightPercent: 14 },
      { name: 'Security, Compliance & Governance', weightPercent: 14 },
    ],
    groups: [],
    lessonCount: 0,
    linkedExamCode: 'AIF-C01',
    comingSoon: true,
  },
  {
    id: 'dva-c02',
    code: 'DVA-C02',
    shortName: 'DVA',
    title: 'AWS Certified Developer – Associate',
    subtitle:
      'Phát triển ứng dụng serverless, CI/CD, SDK/CLI, DynamoDB, API Gateway và bảo mật ứng dụng trên AWS.',
    level: 'Associate',
    examDomains: [
      { name: 'Development with AWS Services', weightPercent: 32 },
      { name: 'Security', weightPercent: 26 },
      { name: 'Deployment', weightPercent: 24 },
      { name: 'Troubleshooting & Optimization', weightPercent: 18 },
    ],
    groups: [],
    lessonCount: 0,
    linkedExamCode: 'DVA-C02',
    comingSoon: true,
  },
];

export function loadLearnProgress(): LearnProgressMap {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return {};
    const raw = window.localStorage.getItem(LEARN_PROGRESS_KEY);
    return raw ? (JSON.parse(raw) as LearnProgressMap) : {};
  } catch {
    return {};
  }
}

export function saveLearnProgress(map: LearnProgressMap): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(LEARN_PROGRESS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}
