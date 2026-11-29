export interface PromptConfig {
  examCode: string;
  examTitle: string;
  level: 'Foundational' | 'Associate' | 'Professional' | 'Specialty';
  questionCount: number;
  timeAllowedMinutes: number;
  passingScore: number;
  includeAdvancedTypes: boolean;
  explanationLang: 'Vietnamese' | 'English';
  outputFormat: 'json' | 'pdf_text';
}

export const EXAM_PRESETS: Array<{
  code: string;
  title: string;
  level: PromptConfig['level'];
  questionCount: number;
  timeAllowedMinutes: number;
  passingScore: number;
}> = [
  {
    code: 'SAA-C03',
    title: 'AWS Certified Solutions Architect – Associate',
    level: 'Associate',
    questionCount: 65,
    timeAllowedMinutes: 130,
    passingScore: 720,
  },
  {
    code: 'DVA-C02',
    title: 'AWS Certified Developer – Associate',
    level: 'Associate',
    questionCount: 65,
    timeAllowedMinutes: 130,
    passingScore: 720,
  },
  {
    code: 'SOA-C02',
    title: 'AWS Certified SysOps Administrator – Associate',
    level: 'Associate',
    questionCount: 65,
    timeAllowedMinutes: 130,
    passingScore: 720,
  },
  {
    code: 'MLA-C01',
    title: 'AWS Certified Machine Learning Engineer – Associate',
    level: 'Associate',
    questionCount: 65,
    timeAllowedMinutes: 130,
    passingScore: 720,
  },
  {
    code: 'SAP-C02',
    title: 'AWS Certified Solutions Architect – Professional',
    level: 'Professional',
    questionCount: 75,
    timeAllowedMinutes: 180,
    passingScore: 750,
  },
  {
    code: 'CLF-C02',
    title: 'AWS Certified Cloud Practitioner',
    level: 'Foundational',
    questionCount: 65,
    timeAllowedMinutes: 90,
    passingScore: 700,
  },
  {
    code: 'AIF-C01',
    title: 'AWS Certified AI Practitioner',
    level: 'Foundational',
    questionCount: 65,
    timeAllowedMinutes: 90,
    passingScore: 700,
  },
];

export function generateExamPrompt(config: PromptConfig): string {
  const unscoredCount = config.questionCount >= 65 ? 15 : Math.round(config.questionCount * 0.23);
  const scoredCount = config.questionCount - unscoredCount;
  const langLabel =
    config.explanationLang === 'Vietnamese'
      ? 'Vietnamese (Tiếng Việt tự nhiên, giữ nguyên tên dịch vụ AWS tiếng Anh). EVERY explanation MUST be systematic and structured: (1) Từ khóa quyết định trong đề; (2) Tại sao đáp án đúng thỏa mãn toàn bộ yêu cầu; (3) Tại sao TỪNG đáp án sai (A/B/C/D/E) bị loại; (4) Bẫy thi cần nhớ.'
      : 'English. EVERY explanation MUST be systematic and structured: (1) Key scenario constraints; (2) Why the correct option(s) fit; (3) Why EACH distractor option (A/B/C/D/E) is eliminated; (4) Key AWS exam trap.';

  if (config.outputFormat === 'json') {
    const advancedTypesNote = config.includeAdvancedTypes
      ? `- Mix question types realistically: ~75% "single" (4 options A-D), ~15% "multiple" (5 options A-E, ending prompt with "(Choose TWO.)" and selectCount: 2), plus 2 "ordering" questions, 2 "matching" questions, and 1 3-question "caseStudy" block.`
      : `- Use ~82% "single" (4 options A-D) and ~18% "multiple" (5 options A-E, ending prompt with "(Choose TWO.)" and selectCount: 2).`;

    return `You are a Principal AWS Certified Exam Item Author. Generate a realistic, full-length practice exam for **${config.examCode} — ${config.examTitle}** (${config.level}) strictly as a single valid JSON object (no markdown commentary outside the JSON code block).

Requirements:
1. Total questions: ${config.questionCount} (${scoredCount} with "scored": true, ${unscoredCount} with "scored": false distributed randomly as experimental items).
2. Follow the official ${config.examCode} Exam Blueprint domains and weights so the "scored": true counts per domain match the official blueprint percentages.
3. ${advancedTypesNote}
4. Every question must be scenario-based in authentic Pearson VUE English, with realistic, closely-related AWS service distractors (avoid obvious jokes or impossible choices).
5. Write "explanation" in ${langLabel}
6. Never use partial-credit tricks; ensure Multiple Response, Ordering, and Matching keys are 100% unambiguous according to current AWS documentation.

Output MUST strictly match this JSON schema:
\`\`\`json
{
  "code": "${config.examCode}",
  "title": "${config.examTitle}",
  "subtitle": "Practice Exam — Full-Length Authentic Simulation",
  "level": "${config.level}",
  "timeAllowedMinutes": ${config.timeAllowedMinutes},
  "passingScore": ${config.passingScore},
  "domains": [
    { "id": "D1", "name": "Domain 1: ...", "weightPercent": 30, "scoredCount": 15 }
  ],
  "questions": [
    {
      "number": 1,
      "type": "single",
      "selectCount": 1,
      "prompt": "Scenario question text...",
      "options": [
        { "id": "A", "text": "Option A" },
        { "id": "B", "text": "Option B" },
        { "id": "C", "text": "Option C" },
        { "id": "D", "text": "Option D" }
      ],
      "correctAnswer": ["B"],
      "scored": true,
      "domain": "D1: Domain Name",
      "explanation": "[ĐÚNG] Đáp án B (AWS Secrets Manager) đáp ứng... | [LOẠI A] ... vì ... | [LOẠI C] ... vì ... | [LOẠI D] ... vì ... | [BẪY THI] Phân biệt B vs A..."
    },
    {
      "number": 2,
      "type": "multiple",
      "selectCount": 2,
      "prompt": "Scenario question... (Choose TWO.)",
      "options": [
        { "id": "A", "text": "..." },
        { "id": "B", "text": "..." },
        { "id": "C", "text": "..." },
        { "id": "D", "text": "..." },
        { "id": "E", "text": "..." }
      ],
      "correctAnswer": ["A", "C"],
      "scored": true,
      "domain": "D2: Domain Name",
      "explanation": "..."
    }${
      config.includeAdvancedTypes
        ? `,
    {
      "number": 3,
      "type": "ordering",
      "prompt": "Arrange the following four steps in the correct sequence (1 through 4).",
      "options": [
        { "id": "A", "text": "Step description A" },
        { "id": "B", "text": "Step description B" },
        { "id": "C", "text": "Step description C" },
        { "id": "D", "text": "Step description D" }
      ],
      "correctAnswer": ["B", "D", "A", "C"],
      "scored": true,
      "domain": "D3: Domain Name",
      "explanation": "..."
    },
    {
      "number": 4,
      "type": "matching",
      "prompt": "Match each AWS service on the left with the use case on the right.",
      "options": [
        { "id": "A", "text": "Service A" },
        { "id": "B", "text": "Service B" },
        { "id": "C", "text": "Service C" },
        { "id": "D", "text": "Service D" }
      ],
      "matchingPrompts": [
        { "id": "1", "text": "Use case 1" },
        { "id": "2", "text": "Use case 2" },
        { "id": "3", "text": "Use case 3" },
        { "id": "4", "text": "Use case 4" }
      ],
      "correctMapping": { "1": "C", "2": "A", "3": "D", "4": "B" },
      "scored": true,
      "domain": "D1: Domain Name",
      "explanation": "..."
    }`
        : ''
    }
  ]
}
\`\`\``;
  }

  return `You are an AWS Certification Exam Item Author. Generate a printable **Pearson VUE Paper Diagnostic Edition** practice exam for **${config.examCode} — ${config.examTitle}** formatted cleanly so our PDF Exam Parser can import it automatically.

Structure your document using these EXACT headings and labels:

1. **Cover Page**:
   - \`EXAM CODE: ${config.examCode}\`
   - \`${config.examTitle}\`
   - \`TIME ALLOWED: ${config.timeAllowedMinutes} Minutes\`
   - \`PASSING SCORE: ${config.passingScore} / 1000\`
   - \`OFFICIAL EXAM BLUEPRINT & SCORED DOMAIN WEIGHTING\` table listing each \`Domain X: Name | XX% (YY Scored)\`

2. **Questions (1 to ${config.questionCount})**:
   - Each question MUST start with \`Question N\` (e.g., \`Question 1\`, \`Question 2\`).
   - Single-choice: 4 options \`A.\`, \`B.\`, \`C.\`, \`D.\`
   - Multiple-response: end prompt with \`(Choose TWO.)\` and provide 5 options \`A.\` through \`E.\`
   ${
     config.includeAdvancedTypes
       ? `- Ordering: start with "Arrange the following four steps in the correct order" and list \`A.\`–\`D.\`
   - Matching: use a two-column block \`AWS Services / Techniques\` (A–D) on the left and \`Business Use Cases\` (1–4) on the right
   - Case Study: header \`Case Study: <Title> (Questions X–Y)\` followed by scenario paragraph`
       : ''
   }

3. **Answer Key Table (at the end of the document)**:
   - Heading: \`COMPLETE ANSWER KEY & SCORING GUIDE\`
   - 5-column table with exact headers: \`Q# | Answer | Type | Domain | Brief Explanation (${config.explanationLang === 'Vietnamese' ? 'Tiếng Việt' : 'English'})\`
   - \`Type\` must be \`SCORED\` (${scoredCount} items) or \`UNSCORED\` (${unscoredCount} items).
   - \`Answer\` formats: \`B\`, \`A, C\`, \`B -> D -> A -> C\`, or \`1-C, 2-A, 3-D, 4-B\`.
   - Each explanation MUST systematically state: (a) why the correct answer fits the scenario constraints, (b) why each distractor option is eliminated, and (c) the key AWS exam trap.`;
}

export const SAMPLE_EXAM_JSON = JSON.stringify(
  {
    code: 'SAA-SAMPLE',
    title: 'AWS Certified Solutions Architect – Associate (Sample Template)',
    subtitle: 'Mini 4-Question Sample Demonstrating All Supported Question Types',
    level: 'Associate',
    timeAllowedMinutes: 15,
    passingScore: 720,
    domains: [
      { id: 'D1', name: 'Domain 1: Design Secure Architectures', weightPercent: 50, scoredCount: 2 },
      { id: 'D2', name: 'Domain 2: Design Resilient Architectures', weightPercent: 50, scoredCount: 2 },
    ],
    questions: [
      {
        number: 1,
        type: 'single',
        selectCount: 1,
        prompt:
          'A company wants to store sensitive database credentials and automatically rotate them every 30 days without modifying application code. Which AWS service should the solutions architect recommend?',
        options: [
          { id: 'A', text: 'AWS Systems Manager Parameter Store (Standard)' },
          { id: 'B', text: 'AWS Secrets Manager' },
          { id: 'C', text: 'AWS KMS' },
          { id: 'D', text: 'AWS Certificate Manager' },
        ],
        correctAnswer: ['B'],
        scored: true,
        domain: 'D1: Design Secure Architectures',
        explanation:
          'AWS Secrets Manager hỗ trợ lưu trữ mật khẩu/API key và xoay vòng tự động (automatic rotation) tích hợp sẵn với Amazon RDS.',
      },
      {
        number: 2,
        type: 'multiple',
        selectCount: 2,
        prompt:
          'Which TWO actions help protect an Amazon S3 bucket against accidental deletion or overwriting of objects? (Choose TWO.)',
        options: [
          { id: 'A', text: 'Enable S3 Versioning on the bucket' },
          { id: 'B', text: 'Enable MFA Delete on the bucket' },
          { id: 'C', text: 'Disable S3 server-side encryption' },
          { id: 'D', text: 'Make the bucket ACL public-read' },
          { id: 'E', text: 'Move objects to S3 Standard-IA' },
        ],
        correctAnswer: ['A', 'B'],
        scored: true,
        domain: 'D1: Design Secure Architectures',
        explanation:
          'S3 Versioning giữ lại các phiên bản trước của object, còn MFA Delete yêu cầu xác thực MFA trước khi xóa vĩnh viễn phiên bản hoặc tắt versioning.',
      },
      {
        number: 3,
        type: 'ordering',
        prompt:
          'Arrange the steps in order to securely expose a private Amazon S3 static site globally via Amazon CloudFront.',
        options: [
          { id: 'A', text: 'Create a CloudFront distribution and configure Origin Access Control (OAC).' },
          { id: 'B', text: 'Create a private Amazon S3 bucket with Block Public Access enabled.' },
          { id: 'C', text: 'Update the S3 bucket policy to allow s3:GetObject only from the CloudFront distribution ARN.' },
          { id: 'D', text: 'Point your custom domain in Amazon Route 53 using an Alias record to the CloudFront domain.' },
        ],
        correctAnswer: ['B', 'A', 'C', 'D'],
        scored: true,
        domain: 'D2: Design Resilient Architectures',
        explanation:
          'Quy trình chuẩn: Tạo S3 bucket riêng tư (B) -> Tạo CloudFront với OAC (A) -> Cập nhật S3 bucket policy cho phép CloudFront (C) -> Trỏ Route 53 Alias tới CloudFront (D).',
      },
      {
        number: 4,
        type: 'matching',
        prompt: 'Match each AWS Load Balancer type with its primary routing capability.',
        options: [
          { id: 'A', text: 'Application Load Balancer (ALB)' },
          { id: 'B', text: 'Network Load Balancer (NLB)' },
          { id: 'C', text: 'Gateway Load Balancer (GWLB)' },
          { id: 'D', text: 'Amazon Route 53' },
        ],
        matchingPrompts: [
          { id: '1', text: 'Route HTTP/HTTPS traffic based on URL path and host headers.' },
          { id: '2', text: 'Handle millions of TCP/UDP requests per second with static IP addresses.' },
          { id: '3', text: 'Deploy and scale third-party virtual security appliances transparently.' },
          { id: '4', text: 'Provide global DNS routing with health checks across AWS Regions.' },
        ],
        correctMapping: { '1': 'A', '2': 'B', '3': 'C', '4': 'D' },
        scored: true,
        domain: 'D2: Design Resilient Architectures',
        explanation:
          'ALB xử lý Layer 7 HTTP/HTTPS (A); NLB xử lý Layer 4 TCP/UDP độ trễ cực thấp (B); GWLB dùng cho firewall/appliance bên thứ ba (C); Route 53 định tuyến DNS toàn cầu (D).',
      },
    ],
  },
  null,
  2,
);
