import { CaseStudy, Exam } from '../../types/exam';

const FINSERVE_CASE_STUDY: CaseStudy = {
  id: 'finserve-genai-assistant',
  title: 'Case Study: FinServe Retail Banking GenAI Assistant',
  questionRange: 'Questions 26–28',
  content:
    'FinServe Bank is building an AI-powered assistant on AWS to help retail banking customers check mortgage eligibility, summarize lengthy loan policy PDFs, and execute account actions such as scheduling a branch appointment. The bank operates under strict financial regulations, experiences predictable high request volumes during weekday business hours, and wants minimal operational overhead.',
};

export const AIF_C01_EXAM: Exam = {
  id: 'builtin-aif-c01',
  code: 'AIF-C01',
  title: 'AWS Certified AI Practitioner',
  subtitle: 'Practice Exam 2 of 2 — Baseline Diagnostic (Full-Length Authentic Simulation)',
  level: 'Foundational',
  timeAllowedMinutes: 90,
  passingScore: 700,
  totalQuestions: 65,
  scoredQuestionsCount: 50,
  unscoredQuestionsCount: 15,
  domains: [
    { id: 'D1', name: 'Domain 1: Fundamentals of AI and ML', weightPercent: 20, scoredCount: 10 },
    { id: 'D2', name: 'Domain 2: Fundamentals of Generative AI', weightPercent: 24, scoredCount: 12 },
    { id: 'D3', name: 'Domain 3: Applications of Foundation Models', weightPercent: 28, scoredCount: 14 },
    { id: 'D4', name: 'Domain 4: Guidelines for Responsible AI', weightPercent: 14, scoredCount: 7 },
    {
      id: 'D5',
      name: 'Domain 5: Security, Compliance, and Governance for AI Solutions',
      weightPercent: 14,
      scoredCount: 7,
    },
  ],
  instructions: [
    'Strict Exam Conditions: Set a countdown timer for 90 minutes. Do not consult study notes, documentation, or external references during the test.',
    'Question Formats: Multiple Choice (1 of 4), Multiple Response (2 of 5, labeled "(Choose TWO.)"), Ordering (arrange 4 steps in sequence), Matching (match 4 AWS services/techniques to use cases), and a 3-question Case Study.',
    'Unscored Experimental Items: Exactly 15 of the 65 questions are unscored experimental items randomly distributed throughout the exam. They are not identified during the test; answer every question as if it were scored.',
    'No Penalty for Guessing: Unanswered questions are scored as incorrect. Multiple-response, ordering, and matching questions require an exact, complete match for credit (no partial credit).',
    'Flag & Review: Use "Flag for Review" on uncertain items and verify all selections in the Item Review screen before submitting your examination.',
  ],
  source: 'builtin',
  createdAt: '2026-11-29T00:00:00.000Z',
  questions: [
    {
      number: 1,
      type: 'single',
      selectCount: 1,
      prompt:
        'A real estate company wants to predict the exact selling price of residential houses based on historical records containing square footage, number of bedrooms, neighborhood, and past sale prices. Which type of machine learning problem is this?',
      options: [
        { id: 'A', text: 'Unsupervised clustering' },
        { id: 'B', text: 'Supervised regression' },
        { id: 'C', text: 'Supervised classification' },
        { id: 'D', text: 'Reinforcement learning' },
      ],
      correctAnswer: ['B'],
      scored: true,
      domain: 'D1: Fundamentals of AI and ML',
      explanation:
        'Dự đoán một giá trị số liên tục (giá bán nhà) từ dữ liệu lịch sử đã có nhãn là bài toán hồi quy có giám sát (Supervised regression). Classification dùng để dự đoán nhãn rời rạc.',
    },
    {
      number: 2,
      type: 'single',
      selectCount: 1,
      prompt:
        'In a transformer-based large language model (LLM), what is the primary role of the self-attention mechanism?',
      options: [
        { id: 'A', text: 'To compress training images into lower-resolution pixel grids' },
        { id: 'B', text: 'To weigh the relevance of different tokens in a sequence relative to each other, capturing long-range context' },
        { id: 'C', text: 'To permanently store user chat history inside a relational database' },
        { id: 'D', text: 'To convert audio waveforms into text transcripts' },
      ],
      correctAnswer: ['B'],
      scored: true,
      domain: 'D2: Fundamentals of Generative AI',
      explanation:
        'Cơ chế self-attention cho phép mô hình Transformer tính trọng số mức độ liên quan giữa tất cả các token trong chuỗi đầu vào, giúp nắm bắt ngữ cảnh xa hiệu quả hơn RNN truyền thống.',
    },
    {
      number: 3,
      type: 'single',
      selectCount: 1,
      prompt:
        'A startup wants to build a generative AI customer support assistant using foundation models from Anthropic, Meta, and Amazon through a single unified API without provisioning or managing any GPU servers. Which AWS service is the best fit?',
      options: [
        { id: 'A', text: 'Amazon SageMaker Training' },
        { id: 'B', text: 'Amazon Bedrock' },
        { id: 'C', text: 'Amazon EC2 P5 instances' },
        { id: 'D', text: 'Amazon Rekognition' },
      ],
      correctAnswer: ['B'],
      scored: true,
      domain: 'D3: Applications of Foundation Models',
      explanation:
        'Amazon Bedrock là dịch vụ serverless cung cấp quyền truy cập qua một API thống nhất tới nhiều foundation model hàng đầu (Anthropic Claude, Meta Llama, Amazon Nova/Titan...) mà không cần quản lý hạ tầng GPU.',
    },
    {
      number: 4,
      type: 'single',
      selectCount: 1,
      prompt:
        'A data scientist notices that a fraud detection model achieves 99% accuracy on the training dataset but only 62% accuracy on the unseen validation dataset. What phenomenon is occurring, and which action best mitigates it?',
      options: [
        { id: 'A', text: 'Underfitting; increase model complexity and train for more epochs' },
        { id: 'B', text: 'Overfitting; apply regularization, dropout, or collect more diverse training data' },
        { id: 'C', text: 'Data leakage; remove all validation data' },
        { id: 'D', text: 'Class imbalance; remove all regularization penalties' },
      ],
      correctAnswer: ['B'],
      scored: false,
      domain: 'D1: Fundamentals of AI and ML',
      explanation:
        'Độ chính xác rất cao trên tập huấn luyện (99%) nhưng rất thấp trên tập kiểm thử (62%) là dấu hiệu điển hình của Overfitting (học vẹt). Cách khắc phục gồm regularization, dropout hoặc bổ sung dữ liệu đa dạng hơn.',
    },
    {
      number: 5,
      type: 'multiple',
      selectCount: 2,
      prompt: "Which TWO core dimensions are part of AWS's framework for Responsible AI? (Choose TWO.)",
      options: [
        { id: 'A', text: 'Fairness' },
        { id: 'B', text: 'Explainability' },
        { id: 'C', text: 'Maximum GPU Utilization' },
        { id: 'D', text: 'Proprietary Lock-in' },
        { id: 'E', text: 'Zero Latency' },
      ],
      correctAnswer: ['A', 'B'],
      scored: true,
      domain: 'D4: Guidelines for Responsible AI',
      explanation:
        'Các chiều cốt lõi của Responsible AI theo AWS bao gồm Fairness (công bằng), Explainability (khả năng giải thích), Privacy and Security, Safety, Controllability, Veracity and Robustness, Governance và Transparency.',
    },
    {
      number: 6,
      type: 'single',
      selectCount: 1,
      prompt:
        'A medical screening AI model is designed to detect a rare, life-threatening cancer from X-ray scans. Missing an actual cancer case (a False Negative) is far more dangerous than flagging a healthy scan for follow-up review (a False Positive). Which evaluation metric should the clinical team prioritize?',
      options: [
        { id: 'A', text: 'Recall (Sensitivity)' },
        { id: 'B', text: 'Specificity' },
        { id: 'C', text: 'Mean Absolute Error (MAE)' },
        { id: 'D', text: 'R-squared (R²)' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D1: Fundamentals of AI and ML',
      explanation:
        'Recall = TP / (TP + FN) đo lường tỷ lệ ca bệnh thực tế được phát hiện đúng. Khi bỏ sót ca bệnh (False Negative) gây hậu quả nghiêm trọng nhất, đội ngũ cần tối ưu hóa Recall.',
    },
    {
      number: 7,
      type: 'single',
      selectCount: 1,
      prompt:
        'A developer is configuring inference parameters for a foundation model in Amazon Bedrock that generates factual legal summaries. The developer wants the output to be as deterministic, focused, and consistent as possible. How should the developer adjust the temperature parameter?',
      options: [
        { id: 'A', text: 'Set temperature close to 0.0' },
        { id: 'B', text: 'Set temperature to 1.0 or higher' },
        { id: 'C', text: 'Increase temperature while increasing top-k to the maximum value' },
        { id: 'D', text: 'Disable the context window' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D2: Fundamentals of Generative AI',
      explanation:
        'Giá trị temperature thấp (gần 0.0) khiến mô hình ưu tiên các token có xác suất cao nhất, tạo ra câu trả lời nhất quán và ít sáng tạo/ngẫu nhiên hơn—rất phù hợp cho tóm tắt pháp lý.',
    },
    {
      number: 8,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company wants to ask natural-language questions about its internal HR policies that are updated weekly, without retraining or fine-tuning a foundation model every week. Which architectural pattern should the company implement?',
      options: [
        { id: 'A', text: 'Pre-training a new foundation model from scratch' },
        { id: 'B', text: 'Retrieval-Augmented Generation (RAG) using a vector database' },
        { id: 'C', text: 'Unsupervised k-means clustering' },
        { id: 'D', text: 'Quantizing the model weights to 4-bit integers' },
      ],
      correctAnswer: ['B'],
      scored: true,
      domain: 'D3: Applications of Foundation Models',
      explanation:
        'Retrieval-Augmented Generation (RAG) truy xuất các đoạn tài liệu cập nhật mới nhất từ cơ sở dữ liệu vector và đưa vào prompt ngữ cảnh, giúp LLM trả lời chính xác dữ liệu nội bộ thay đổi thường xuyên mà không cần huấn luyện lại.',
    },
    {
      number: 9,
      type: 'single',
      selectCount: 1,
      prompt:
        'Which term describes the process of breaking down raw input text into smaller units—such as words, subwords, or characters—so that a large language model can convert them into numerical IDs?',
      options: [
        { id: 'A', text: 'Tokenization' },
        { id: 'B', text: 'Normalization' },
        { id: 'C', text: 'Regularization' },
        { id: 'D', text: 'Pruning' },
      ],
      correctAnswer: ['A'],
      scored: false,
      domain: 'D2: Fundamentals of Generative AI',
      explanation:
        'Tokenization là bước tách văn bản thô thành các đơn vị nhỏ (từ, từ con hoặc ký tự gọi là token) và ánh xạ chúng sang mã số nguyên trước khi đưa vào mô hình ngôn ngữ.',
    },
    {
      number: 10,
      type: 'single',
      selectCount: 1,
      prompt:
        'A healthcare enterprise wants to deploy a generative AI application on Amazon Bedrock. The compliance team requires that prompts, completions, and custom fine-tuning data are NEVER used by AWS or third-party model providers to train their base foundation models, and that all traffic stays off the public internet. How does Amazon Bedrock support these requirements?',
      options: [
        { id: 'A', text: 'Bedrock automatically keeps customer data private from base model training, and supports AWS PrivateLink for private VPC connectivity' },
        { id: 'B', text: 'Bedrock shares prompts with model providers unless the customer purchases an Enterprise Support plan' },
        { id: 'C', text: 'Customers must manually delete model weights after every API call' },
        { id: 'D', text: 'Bedrock can only be accessed over public HTTPS endpoints with no VPC support' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D5: Security, Compliance, and Governance for AI Solutions',
      explanation:
        'Amazon Bedrock cam kết không bao giờ dùng dữ liệu prompt/fine-tuning của khách hàng để huấn luyện lại mô hình gốc, đồng thời hỗ trợ AWS PrivateLink để kết nối riêng tư trực tiếp từ VPC mà không qua internet công cộng.',
    },
    {
      number: 11,
      type: 'multiple',
      selectCount: 2,
      prompt:
        'What are TWO common limitations or risks inherent to large language models (LLMs) that organizations must mitigate in production? (Choose TWO.)',
      options: [
        { id: 'A', text: 'Hallucinations (generating plausible-sounding but factually incorrect information)' },
        { id: 'B', text: 'Knowledge cutoffs (lacking awareness of events after their training data date)' },
        { id: 'C', text: 'Inability to process English text longer than 10 words' },
        { id: 'D', text: 'Guaranteed 100% deterministic outputs regardless of decoding parameters' },
        { id: 'E', text: 'Complete immunity to biased training data' },
      ],
      correctAnswer: ['A', 'B'],
      scored: true,
      domain: 'D2: Fundamentals of Generative AI',
      explanation:
        'Hai hạn chế kinh điển của LLM là Hallucinations (ảo giác tạo thông tin sai nhưng nghe rất thuyết phục) và Knowledge cutoffs (không biết các sự kiện xảy ra sau mốc dữ liệu huấn luyện).',
    },
    {
      number: 12,
      type: 'single',
      selectCount: 1,
      prompt:
        'A marketing team has a dataset of 500,000 unlabeled customer purchase histories and wants to automatically group customers into distinct behavioral segments for targeted campaigns. Which machine learning paradigm is most appropriate?',
      options: [
        { id: 'A', text: 'Unsupervised learning (clustering)' },
        { id: 'B', text: 'Supervised classification' },
        { id: 'C', text: 'Supervised regression' },
        { id: 'D', text: 'Reinforcement learning' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D1: Fundamentals of AI and ML',
      explanation:
        'Dữ liệu chưa có nhãn (unlabeled) và mục tiêu là tự động gom nhóm theo hành vi tương đồng chính là bài toán phân cụm thuộc học không giám sát (Unsupervised learning / clustering).',
    },
    {
      number: 13,
      type: 'ordering',
      prompt:
        'A solutions architect is designing a Retrieval-Augmented Generation (RAG) workflow using Amazon Bedrock Knowledge Bases. Arrange the following four steps in the correct end-to-end execution order (1 through 4).',
      options: [
        {
          id: 'A',
          text: "Convert the user's query into a vector embedding and perform a similarity search against the vector store to retrieve relevant document chunks.",
        },
        {
          id: 'B',
          text: 'Chunk source documents in Amazon S3, generate vector embeddings using an embedding model, and index them in a vector database.',
        },
        {
          id: 'C',
          text: 'Send the augmented prompt (original user query plus retrieved context chunks) to the foundation model to generate a grounded response.',
        },
        {
          id: 'D',
          text: 'Receive a natural-language question from the end user through the application interface.',
        },
      ],
      correctAnswer: ['B', 'D', 'A', 'C'],
      scored: true,
      domain: 'D3: Applications of Foundation Models',
      explanation:
        'Thứ tự chuẩn của pipeline RAG: (1) B — Chia nhỏ tài liệu (chunking), tạo vector embedding và lập chỉ mục vào vector DB; (2) D — Nhận câu hỏi từ người dùng; (3) A — Nhúng câu hỏi thành vector và tìm đoạn văn liên quan; (4) C — Ghép ngữ cảnh vào prompt và gửi tới FM tạo câu trả lời.',
    },
    {
      number: 14,
      type: 'single',
      selectCount: 1,
      prompt:
        'A developer is prompting an LLM to solve a complex multi-step math word problem. When the developer adds the phrase "Think step by step before providing the final answer," accuracy improves dramatically. Which prompt engineering technique is this?',
      options: [
        { id: 'A', text: 'Zero-shot classification' },
        { id: 'B', text: 'Chain-of-thought (CoT) prompting' },
        { id: 'C', text: 'Negative prompting' },
        { id: 'D', text: 'Token truncation' },
      ],
      correctAnswer: ['B'],
      scored: false,
      domain: 'D3: Applications of Foundation Models',
      explanation:
        'Chain-of-thought (CoT) prompting khuyến khích mô hình trình bày từng bước suy luận trung gian trước khi đưa ra đáp án cuối cùng, giúp cải thiện rõ rệt độ chính xác với bài toán logic và toán học.',
    },
    {
      number: 15,
      type: 'single',
      selectCount: 1,
      prompt: 'What is the primary purpose of vector embeddings in generative AI and semantic search applications?',
      options: [
        { id: 'A', text: 'To encrypt text files using AES-256 symmetric keys' },
        { id: 'B', text: 'To represent text, images, or audio as dense numerical vectors that capture semantic meaning so similar concepts lie close together in vector space' },
        { id: 'C', text: 'To reduce the number of AWS Regions needed for deployment' },
        { id: 'D', text: 'To replace IAM authentication policies for API requests' },
      ],
      correctAnswer: ['B'],
      scored: true,
      domain: 'D2: Fundamentals of Generative AI',
      explanation:
        'Vector embeddings biểu diễn văn bản/hình ảnh/âm thanh thành các vector số thực trong không gian nhiều chiều sao cho các khái niệm có ngữ nghĩa gần nhau sẽ có khoảng cách gần nhau, làm nền tảng cho tìm kiếm ngữ nghĩa và RAG.',
    },
    {
      number: 16,
      type: 'single',
      selectCount: 1,
      prompt:
        "A company wants to provide its business employees with an out-of-the-box generative AI workplace assistant that connects directly to internal Confluence wikis, SharePoint sites, and Amazon S3 documents while respecting each employee's existing document access permissions. Which AWS service meets this need with minimal custom development?",
      options: [
        { id: 'A', text: 'Amazon Q Business' },
        { id: 'B', text: 'Amazon SageMaker JumpStart' },
        { id: 'C', text: 'Amazon Comprehend' },
        { id: 'D', text: 'AWS Glue' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D3: Applications of Foundation Models',
      explanation:
        'Amazon Q Business là trợ lý AI doanh nghiệp dựng sẵn có hơn 40 connector (SharePoint, Confluence, S3...) và tự động tuân thủ quyền truy cập (ACL) của từng nhân viên mà không cần tự lập trình hệ thống RAG từ đầu.',
    },
    {
      number: 17,
      type: 'single',
      selectCount: 1,
      prompt:
        'A bank is building an AI loan-approval model and wants to detect pre-training data bias (such as class imbalance across demographic groups) as well as generate feature-importance explanations (SHAP values) for individual loan decisions. Which AWS tool should the bank use?',
      options: [
        { id: 'A', text: 'Amazon SageMaker Clarify' },
        { id: 'B', text: 'Amazon Polly' },
        { id: 'C', text: 'AWS Artifact' },
        { id: 'D', text: 'Amazon Transcribe' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D4: Guidelines for Responsible AI',
      explanation:
        'Amazon SageMaker Clarify chuyên dùng để phát hiện thiên vị (bias) trước và sau khi huấn luyện cũng như cung cấp khả năng giải thích mô hình (explainability) thông qua giá trị SHAP.',
    },
    {
      number: 18,
      type: 'single',
      selectCount: 1,
      prompt:
        'A software development team wants an AI coding companion directly inside their IDE (such as VS Code) that generates code suggestions, explains legacy functions, runs security vulnerability scans, and helps upgrade Java applications. Which AWS service should the team adopt?',
      options: [
        { id: 'A', text: 'Amazon Q Developer' },
        { id: 'B', text: 'Amazon Lex' },
        { id: 'C', text: 'Amazon Kendra' },
        { id: 'D', text: 'Amazon Translate' },
      ],
      correctAnswer: ['A'],
      scored: false,
      domain: 'D3: Applications of Foundation Models',
      explanation:
        'Amazon Q Developer (kế nhiệm CodeWhisperer) là trợ lý AI dành cho lập trình viên tích hợp trong IDE, hỗ trợ gợi ý mã, quét lỗ hổng bảo mật và tự động nâng cấp phiên bản mã nguồn (như Java).',
    },
    {
      number: 19,
      type: 'matching',
      prompt:
        'Match each managed AWS AI service on the left with the business use case it best solves on the right. Each service is used ONCE.',
      options: [
        { id: 'A', text: 'Amazon Rekognition' },
        { id: 'B', text: 'Amazon Comprehend' },
        { id: 'C', text: 'Amazon Textract' },
        { id: 'D', text: 'Amazon Polly' },
      ],
      matchingPrompts: [
        { id: '1', text: 'Extract structured key-value pairs and tables from scanned PDF tax forms and invoices.' },
        { id: '2', text: 'Detect inappropriate objects, faces, and unsafe content in user-uploaded video streams.' },
        { id: '3', text: 'Convert written e-learning articles into lifelike spoken audio narration.' },
        { id: '4', text: 'Perform sentiment analysis and named entity recognition on customer product reviews.' },
      ],
      correctMapping: { '1': 'C', '2': 'A', '3': 'D', '4': 'B' },
      scored: true,
      domain: 'D1: Fundamentals of AI and ML',
      explanation:
        'Textract (C) trích xuất bảng/form từ tài liệu scan; Rekognition (A) phân tích ảnh và video; Polly (D) chuyển văn bản thành giọng nói; Comprehend (B) xử lý ngôn ngữ tự nhiên (phân tích cảm xúc, nhận diện thực thể).',
    },
    {
      number: 20,
      type: 'multiple',
      selectCount: 2,
      prompt:
        'A company is exposing a public customer-facing chatbot powered by Amazon Bedrock. Which TWO security threats specifically target generative AI applications and should be mitigated using Guardrails for Amazon Bedrock and input validation? (Choose TWO.)',
      options: [
        { id: 'A', text: 'Prompt injection attacks attempting to override system instructions' },
        { id: 'B', text: 'Sensitive PII leakage in user prompts or model responses' },
        { id: 'C', text: 'Physical hard drive sector corruption in AWS data centers' },
        { id: 'D', text: 'Ethernet cable signal attenuation in Availability Zones' },
        { id: 'E', text: 'BIOS firmware tampering on AWS Nitro hypervisors' },
      ],
      correctAnswer: ['A', 'B'],
      scored: true,
      domain: 'D5: Security, Compliance, and Governance for AI Solutions',
      explanation:
        'Prompt injection (cố tình chèn lệnh để vượt qua chỉ dẫn hệ thống) và rò rỉ dữ liệu nhạy cảm PII trong prompt/phản hồi là hai rủi ro bảo mật đặc thù của ứng dụng GenAI mà Amazon Bedrock Guardrails giúp ngăn chặn.',
    },
    {
      number: 21,
      type: 'single',
      selectCount: 1,
      prompt:
        'A content studio wants to generate photorealistic marketing images from text descriptions. Which class of generative AI models works by learning to iteratively remove random noise from an image conditioned on a text prompt?',
      options: [
        { id: 'A', text: 'Diffusion models' },
        { id: 'B', text: 'Decision tree ensembles' },
        { id: 'C', text: 'Logistic regression models' },
        { id: 'D', text: 'Linear support vector machines' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D2: Fundamentals of Generative AI',
      explanation:
        'Diffusion models (như Stable Diffusion, Amazon Titan Image Generator) tạo ảnh bằng cách học quy trình khử nhiễu từng bước từ nhiễu ngẫu nhiên dựa trên mô tả văn bản đầu vào.',
    },
    {
      number: 22,
      type: 'single',
      selectCount: 1,
      prompt:
        'A financial firm uses an LLM in Amazon Bedrock to extract structured JSON fields from quarterly earnings reports. Providing 3–5 input/output examples directly inside the prompt significantly improves formatting reliability without changing model weights. Which technique is the firm using?',
      options: [
        { id: 'A', text: 'Zero-shot prompting' },
        { id: 'B', text: 'Few-shot prompting' },
        { id: 'C', text: 'Continued pre-training' },
        { id: 'D', text: 'Reinforcement Learning from Human Feedback (RLHF)' },
      ],
      correctAnswer: ['B'],
      scored: true,
      domain: 'D3: Applications of Foundation Models',
      explanation:
        'Few-shot prompting là kỹ thuật cung cấp một vài cặp ví dụ đầu vào/đầu ra ngay trong prompt để hướng dẫn mô hình định dạng và suy luận đúng mà không cần huấn luyện thay đổi trọng số.',
    },
    {
      number: 23,
      type: 'single',
      selectCount: 1,
      prompt:
        'A logistics company wants to train a custom computer vision model using its own PyTorch training scripts, manage experiment tracking, perform hyperparameter tuning, and deploy a real-time endpoint with full control over the ML infrastructure. Which AWS service should the data science team choose?',
      options: [
        { id: 'A', text: 'Amazon SageMaker AI' },
        { id: 'B', text: 'Amazon Bedrock' },
        { id: 'C', text: 'Amazon Comprehend' },
        { id: 'D', text: 'Amazon Translate' },
      ],
      correctAnswer: ['A'],
      scored: false,
      domain: 'D1: Fundamentals of AI and ML',
      explanation:
        'Amazon SageMaker AI là nền tảng ML toàn diện dành cho data scientist cần tự viết mã PyTorch/TensorFlow, tinh chỉnh siêu tham số, theo dõi thử nghiệm và kiểm soát hạ tầng triển khai. Bẫy thi kinh điển: Bedrock = gọi API FM không cần quản lý hạ tầng; SageMaker = tự xây dựng/huấn luyện/kiểm soát mô hình ML.',
    },
    {
      number: 24,
      type: 'single',
      selectCount: 1,
      prompt:
        'A customer service chatbot built on Amazon Bedrock occasionally answers questions about competitor products and provides unauthorized investment advice. Which native Amazon Bedrock feature lets the team define denied topics, filter harmful content, and redact PII across any supported foundation model?',
      options: [
        { id: 'A', text: 'Amazon Bedrock Guardrails' },
        { id: 'B', text: 'Amazon Bedrock Provisioned Throughput' },
        { id: 'C', text: 'AWS IAM Access Analyzer' },
        { id: 'D', text: 'Amazon CloudWatch Synthetics' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D4: Guidelines for Responsible AI',
      explanation:
        'Amazon Bedrock Guardrails cho phép thiết lập các chủ đề bị cấm (denied topics như tư vấn đầu tư/đối thủ), bộ lọc nội dung độc hại, kiểm tra căn cứ (contextual grounding) và che giấu thông tin cá nhân PII.',
    },
    {
      number: 25,
      type: 'single',
      selectCount: 1,
      prompt:
        'A retail chain wants to build a machine learning model to forecast product demand. The data engineering team discovers that 15% of historical records have missing values, inconsistent date formats, and extreme outlier spikes. Which phase of the ML lifecycle addresses fixing these data quality issues before training?',
      options: [
        { id: 'A', text: 'Data preprocessing and feature engineering' },
        { id: 'B', text: 'Model hosting and autoscaling' },
        { id: 'C', text: 'Inference monitoring' },
        { id: 'D', text: 'Model distillation' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D1: Fundamentals of AI and ML',
      explanation:
        'Tiền xử lý dữ liệu và tạo đặc trưng (Data preprocessing & feature engineering) là giai đoạn xử lý giá trị thiếu, chuẩn hóa định dạng và loại bỏ ngoại lai trước khi đưa dữ liệu vào huấn luyện mô hình.',
    },
    {
      number: 26,
      type: 'single',
      selectCount: 1,
      caseStudy: FINSERVE_CASE_STUDY,
      prompt:
        "Referring to the FinServe Bank scenario above, the assistant must not only answer questions from loan policy PDFs but also autonomously invoke internal banking APIs to check real-time appointment slots and book a meeting on the customer's behalf. Which Amazon Bedrock capability enables this multi-step reasoning and API execution?",
      options: [
        { id: 'A', text: 'Agents for Amazon Bedrock' },
        { id: 'B', text: 'Amazon Bedrock Model Evaluation' },
        { id: 'C', text: 'Amazon Bedrock Watermark Detection' },
        { id: 'D', text: 'Amazon S3 Intelligent-Tiering' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D3: Applications of Foundation Models',
      explanation:
        'Agents for Amazon Bedrock cho phép mô hình tự chia nhỏ tác vụ phức tạp thành nhiều bước, truy vấn Knowledge Bases và gọi các API nội bộ (thông qua AWS Lambda action groups) để thực hiện hành động thay người dùng.',
    },
    {
      number: 27,
      type: 'single',
      selectCount: 1,
      caseStudy: FINSERVE_CASE_STUDY,
      prompt:
        "Referring to the FinServe Bank scenario above, the bank's loan-summary feature experiences high, predictable traffic every weekday and requires guaranteed throughput capacity and consistent latency for a customized foundation model in Amazon Bedrock. Which pricing option should FinServe choose?",
      options: [
        { id: 'A', text: 'On-Demand pricing' },
        { id: 'B', text: 'Provisioned Throughput' },
        { id: 'C', text: 'Batch Inference' },
        { id: 'D', text: 'Amazon EC2 Spot Instances' },
      ],
      correctAnswer: ['B'],
      scored: true,
      domain: 'D3: Applications of Foundation Models',
      explanation:
        'Amazon Bedrock Provisioned Throughput cho phép mua trước công suất xử lý dành riêng (Model Units) để đảm bảo thông lượng ổn định cho lưu lượng cao, dễ dự đoán và là yêu cầu bắt buộc khi chạy các mô hình đã fine-tune.',
    },
    {
      number: 28,
      type: 'multiple',
      selectCount: 2,
      caseStudy: FINSERVE_CASE_STUDY,
      prompt:
        'Referring to the FinServe Bank scenario above, the engineering team wants to objectively compare two candidate foundation models for summarizing loan policy PDFs before launch. Which TWO evaluation approaches are supported natively by Amazon Bedrock Model Evaluation? (Choose TWO.)',
      options: [
        { id: 'A', text: 'Automatic evaluation using built-in datasets and metrics such as accuracy, robustness, and toxicity' },
        { id: 'B', text: "Human-based evaluation using FinServe's internal banking subject-matter experts or an AWS-managed workforce" },
        { id: 'C', text: 'Hardware benchmarking of bare-metal GPU clock speeds' },
        { id: 'D', text: 'Penetration testing of customer smartphones' },
        { id: 'E', text: 'Automatic replacement of AWS IAM roles with root credentials' },
      ],
      correctAnswer: ['A', 'B'],
      scored: true,
      domain: 'D3: Applications of Foundation Models',
      explanation:
        'Amazon Bedrock Model Evaluation hỗ trợ cả đánh giá tự động (dựa trên chỉ số định lượng như độ chính xác, độ độc hại, độ bền vững) và đánh giá bởi con người (nhân sự nội bộ hoặc đội ngũ AWS quản lý).',
    },
    {
      number: 29,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company wants to use a single AI model that can accept both a photograph of a damaged car bumper and a text claim description as simultaneous inputs to generate an automated repair estimate. What type of foundation model is required?',
      options: [
        { id: 'A', text: 'Multimodal foundation model' },
        { id: 'B', text: 'Unimodal text-only model' },
        { id: 'C', text: 'Tabular regression tree' },
        { id: 'D', text: 'Audio-only speech synthesizer' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D2: Fundamentals of Generative AI',
      explanation:
        'Multimodal foundation model có khả năng xử lý đồng thời nhiều dạng dữ liệu đầu vào (như hình ảnh + văn bản) trong cùng một ngữ cảnh để đưa ra phân tích tổng hợp.',
    },
    {
      number: 30,
      type: 'single',
      selectCount: 1,
      prompt:
        'A publishing company deploys a generative AI tool to create illustrations and wants downstream verification that an image was AI-generated to combat misinformation. Which Amazon Titan Image Generator feature embeds an imperceptible signature into generated images?',
      options: [
        { id: 'A', text: 'Invisible watermarking' },
        { id: 'B', text: 'Token pruning' },
        { id: 'C', text: 'Temperature scaling' },
        { id: 'D', text: 'Vector quantization' },
      ],
      correctAnswer: ['A'],
      scored: false,
      domain: 'D4: Guidelines for Responsible AI',
      explanation:
        'Amazon Titan Image Generator tích hợp sẵn tính năng Invisible Watermarking (thủy vân ẩn) giúp nhận diện ảnh do AI tạo ra mà không làm giảm chất lượng thẩm mỹ, hỗ trợ minh bạch và chống tin giả.',
    },
    {
      number: 31,
      type: 'single',
      selectCount: 1,
      prompt:
        "An organization wants to keep standardized, auditable documentation describing an ML model's intended use cases, risk rating, training datasets, evaluation metrics, and known limitations in a single governance record. Which Amazon SageMaker feature provides this?",
      options: [
        { id: 'A', text: 'Amazon SageMaker Model Cards' },
        { id: 'B', text: 'Amazon SageMaker Canvas' },
        { id: 'C', text: 'Amazon SageMaker Ground Truth' },
        { id: 'D', text: 'Amazon SageMaker Pipelines' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D4: Guidelines for Responsible AI',
      explanation:
        'Amazon SageMaker Model Cards tập trung hóa tài liệu quản trị mô hình (mục đích sử dụng, mức độ rủi ro, dữ liệu huấn luyện, kết quả đánh giá và giới hạn) phục vụ minh bạch và kiểm toán Responsible AI.',
    },
    {
      number: 32,
      type: 'multiple',
      selectCount: 2,
      prompt:
        'A company is building an AI pipeline on AWS that stores sensitive training datasets in Amazon S3 and invokes Amazon Bedrock APIs. Which TWO AWS services help audit API calls and enforce data encryption with customer-managed keys? (Choose TWO.)',
      options: [
        { id: 'A', text: 'AWS CloudTrail' },
        { id: 'B', text: 'AWS Key Management Service (AWS KMS)' },
        { id: 'C', text: 'Amazon Polly' },
        { id: 'D', text: 'Amazon Translate' },
        { id: 'E', text: 'AWS Pricing Calculator' },
      ],
      correctAnswer: ['A', 'B'],
      scored: true,
      domain: 'D5: Security, Compliance, and Governance for AI Solutions',
      explanation:
        'AWS CloudTrail ghi lại toàn bộ nhật ký kiểm toán các lệnh gọi API (bao gồm Bedrock và S3), còn AWS KMS cho phép mã hóa dữ liệu huấn luyện và tùy chỉnh bằng khóa do khách hàng quản lý (CMK).',
    },
    {
      number: 33,
      type: 'single',
      selectCount: 1,
      prompt:
        'A team notices that when they paste an entire 300-page financial report into a single LLM prompt, the API returns an error stating the input exceeds the maximum limit. Which fundamental LLM constraint have they exceeded?',
      options: [
        { id: 'A', text: 'Context window (maximum token limit)' },
        { id: 'B', text: 'Top-p nucleus threshold' },
        { id: 'C', text: 'Learning rate schedule' },
        { id: 'D', text: 'Dropout probability' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D2: Fundamentals of Generative AI',
      explanation:
        'Context window (cửa sổ ngữ cảnh) là giới hạn tối đa số lượng token (bao gồm cả đầu vào và đầu ra) mà LLM có thể xử lý trong một lần gọi API.',
    },
    {
      number: 34,
      type: 'single',
      selectCount: 1,
      prompt:
        'A business analyst with no programming or machine learning coding experience wants to upload a CSV dataset of customer churn records, build a predictive ML model through a visual point-and-click interface, and generate predictions. Which AWS tool is designed specifically for this persona?',
      options: [
        { id: 'A', text: 'Amazon SageMaker Canvas' },
        { id: 'B', text: 'Amazon EC2 Deep Learning AMIs' },
        { id: 'C', text: 'AWS Trainium' },
        { id: 'D', text: 'Amazon EKS' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D1: Fundamentals of AI and ML',
      explanation:
        'Amazon SageMaker Canvas là công cụ no-code (giao diện kéo-thả trực quan) được thiết kế riêng cho chuyên viên phân tích nghiệp vụ (business analysts) để xây dựng mô hình ML và dự đoán mà không cần viết mã.',
    },
    {
      number: 35,
      type: 'single',
      selectCount: 1,
      prompt:
        'Which inference parameter limits the foundation model to selecting the next token only from the smallest set of highest-probability tokens whose cumulative probability meets or exceeds a specified threshold (for example, 0.9)?',
      options: [
        { id: 'A', text: 'Top-p (nucleus sampling)' },
        { id: 'B', text: 'Max tokens' },
        { id: 'C', text: 'Stop sequences' },
        { id: 'D', text: 'Batch size' },
      ],
      correctAnswer: ['A'],
      scored: false,
      domain: 'D2: Fundamentals of Generative AI',
      explanation:
        'Top-p (nucleus sampling) chỉ xét tập nhỏ nhất các token có xác suất cao nhất sao cho tổng xác suất tích lũy đạt ngưỡng p (ví dụ 0.9), giúp cân bằng giữa sự đa dạng và tính mạch lạc.',
    },
    {
      number: 36,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company is comparing Generative AI with traditional discriminative Machine Learning. Which statement accurately distinguishes Generative AI from traditional discriminative ML?',
      options: [
        { id: 'A', text: 'Generative AI creates new content (such as text, images, or code) by learning underlying data distributions, whereas discriminative ML primarily classifies inputs or predicts numeric values' },
        { id: 'B', text: 'Generative AI can only run on CPUs, whereas discriminative ML requires GPUs' },
        { id: 'C', text: 'Discriminative ML always uses transformer architectures, whereas Generative AI never uses neural networks' },
        { id: 'D', text: 'Generative AI eliminates the need for evaluation metrics' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D2: Fundamentals of Generative AI',
      explanation:
        'Generative AI học phân phối dữ liệu để tạo ra nội dung mới (văn bản, hình ảnh, mã nguồn), trong khi ML phân biệt truyền thống (discriminative ML) tập trung phân loại nhãn hoặc dự đoán giá trị số.',
    },
    {
      number: 37,
      type: 'single',
      selectCount: 1,
      prompt:
        'A media company needs to process 2 million historical product descriptions overnight using an Amazon Bedrock foundation model to generate SEO tags. Real-time latency is not required, and the company wants to reduce inference costs by up to 50% compared to On-Demand pricing. Which Bedrock feature should the company use?',
      options: [
        { id: 'A', text: 'Amazon Bedrock Batch Inference' },
        { id: 'B', text: 'Amazon Bedrock Provisioned Throughput' },
        { id: 'C', text: 'Amazon Bedrock Streaming API' },
        { id: 'D', text: 'Amazon Lex' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D3: Applications of Foundation Models',
      explanation:
        'Amazon Bedrock Batch Inference xử lý bất đồng bộ khối lượng lớn prompt lưu trên S3 với chi phí thấp hơn đáng kể (giảm khoảng 50% so với On-Demand), lý tưởng cho tác vụ chạy nền ban đêm không cần thời gian thực.',
    },
    {
      number: 38,
      type: 'multiple',
      selectCount: 2,
      prompt:
        'A company wants to reduce the risk of hallucinations in its customer-facing RAG chatbot on Amazon Bedrock. Which TWO practices directly improve factual grounding and verifiability? (Choose TWO.)',
      options: [
        { id: 'A', text: 'Instruct the model in the system prompt to answer ONLY from retrieved context and respond "I don\'t know" when information is absent' },
        { id: 'B', text: 'Enable Contextual Grounding Checks in Amazon Bedrock Guardrails to verify responses against source passages' },
        { id: 'C', text: 'Increase the temperature parameter to 1.0 to encourage creative answers' },
        { id: 'D', text: 'Remove all source citations from the chatbot interface' },
        { id: 'E', text: 'Disable retrieval from the vector database' },
      ],
      correctAnswer: ['A', 'B'],
      scored: true,
      domain: 'D4: Guidelines for Responsible AI',
      explanation:
        'Ràng buộc system prompt chỉ trả lời dựa trên ngữ cảnh truy xuất (A) và bật Contextual Grounding Checks trong Bedrock Guardrails (B) là hai biện pháp trực tiếp giảm thiểu ảo giác và tăng tính kiểm chứng.',
    },
    {
      number: 39,
      type: 'single',
      selectCount: 1,
      prompt: 'In reinforcement learning, how does an agent learn the optimal policy over time?',
      options: [
        { id: 'A', text: 'By interacting with an environment and maximizing cumulative rewards through trial and error' },
        { id: 'B', text: 'By memorizing labeled input-output pairs from a static CSV table' },
        { id: 'C', text: 'By clustering unlabeled documents using cosine similarity' },
        { id: 'D', text: 'By manually coding if-else rules for every possible state' },
      ],
      correctAnswer: ['A'],
      scored: false,
      domain: 'D1: Fundamentals of AI and ML',
      explanation:
        'Trong học tăng cường (Reinforcement Learning), tác tử (agent) học chính sách tối ưu thông qua tương tác thử-và-sai với môi trường để tối đa hóa tổng phần thưởng (cumulative reward).',
    },
    {
      number: 40,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company is adopting generative AI services on AWS and wants to implement a comprehensive governance, risk, and compliance structure tailored specifically to AI systems. Which published AWS framework helps organizations align AI security controls across scope, governance, and lifecycle?',
      options: [
        { id: 'A', text: 'AWS Generative AI Security Scoping Matrix' },
        { id: 'B', text: 'AWS Snow Family Migration Guide' },
        { id: 'C', text: 'Amazon S3 Lifecycle Configuration' },
        { id: 'D', text: 'AWS Direct Connect Resiliency Toolkit' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D5: Security, Compliance, and Governance for AI Solutions',
      explanation:
        'AWS Generative AI Security Scoping Matrix phân loại các mô hình sử dụng GenAI thành 5 phạm vi (từ ứng dụng SaaS tiêu dùng đến tự huấn luyện mô hình) để xác định rõ trách nhiệm và biện pháp kiểm soát bảo mật tương ứng.',
    },
    {
      number: 41,
      type: 'single',
      selectCount: 1,
      prompt:
        'An e-commerce company deploys a product recommendation model in production. Six months later, customer purchasing habits shift significantly due to new fashion trends, causing model accuracy to degrade even though the code has not changed. What is this phenomenon called?',
      options: [
        { id: 'A', text: 'Data drift (concept drift)' },
        { id: 'B', text: 'Hyperparameter tuning' },
        { id: 'C', text: 'Gradient explosion' },
        { id: 'D', text: 'Model quantization' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D1: Fundamentals of AI and ML',
      explanation:
        'Data drift / Concept drift xảy ra khi phân phối dữ liệu thực tế hoặc mối quan hệ giữa đầu vào và đầu ra thay đổi theo thời gian sau khi triển khai, khiến hiệu năng mô hình suy giảm dù mã nguồn không đổi.',
    },
    {
      number: 42,
      type: 'single',
      selectCount: 1,
      prompt:
        'A startup wants to reduce the memory footprint and inference latency of a 70-billion-parameter open-source LLM so it can run on smaller, lower-cost GPU instances with minimal accuracy loss by converting model weights from 32-bit floating point to 8-bit integers. Which optimization technique is this?',
      options: [
        { id: 'A', text: 'Quantization' },
        { id: 'B', text: 'Data augmentation' },
        { id: 'C', text: 'One-hot encoding' },
        { id: 'D', text: 'Tokenization' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D2: Fundamentals of Generative AI',
      explanation:
        'Quantization (lượng tử hóa) giảm độ chính xác số học của trọng số mô hình (ví dụ từ FP32 xuống INT8 hoặc INT4), giúp giảm mạnh dung lượng VRAM, tăng tốc suy luận và tiết kiệm chi phí GPU.',
    },
    {
      number: 43,
      type: 'single',
      selectCount: 1,
      prompt:
        'A global customer support center wants to automatically transcribe recorded phone calls in multiple languages and redact credit card numbers and social security numbers from the resulting text transcripts. Which AWS AI service supports both automatic speech recognition and PII redaction?',
      options: [
        { id: 'A', text: 'Amazon Transcribe' },
        { id: 'B', text: 'Amazon Polly' },
        { id: 'C', text: 'Amazon Rekognition' },
        { id: 'D', text: 'Amazon Forecast' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D3: Applications of Foundation Models',
      explanation:
        'Amazon Transcribe chuyển đổi giọng nói thành văn bản (ASR) và tích hợp sẵn tính năng tự động ẩn thông tin cá nhân nhạy cảm (PII redaction) trong bản ghi thoại.',
    },
    {
      number: 44,
      type: 'single',
      selectCount: 1,
      prompt:
        'A team is evaluating text summarization models using an automated metric that measures n-gram overlap between the AI-generated summary and human-written reference summaries. Which metric are they using?',
      options: [
        { id: 'A', text: 'ROUGE (Recall-Oriented Understudy for Gisting Evaluation)' },
        { id: 'B', text: 'Root Mean Squared Error (RMSE)' },
        { id: 'C', text: 'Silhouette Score' },
        { id: 'D', text: 'Area Under the ROC Curve (AUC-ROC)' },
      ],
      correctAnswer: ['A'],
      scored: false,
      domain: 'D3: Applications of Foundation Models',
      explanation:
        'ROUGE là bộ chỉ số tiêu chuẩn dùng để đánh giá chất lượng tóm tắt văn bản thông qua mức độ trùng khớp n-gram giữa bản tóm tắt do AI tạo và bản tóm tắt tham chiếu của con người. (BLEU thường dùng cho dịch máy).',
    },
    {
      number: 45,
      type: 'single',
      selectCount: 1,
      prompt:
        'A hiring platform trained a resume-screening ML model on 10 years of historical company hiring records. After deployment, an audit reveals that the model systematically scores female applicants lower for engineering roles because historical hires were predominantly male. What type of bias is this?',
      options: [
        { id: 'A', text: 'Historical (representation) bias in the training data' },
        { id: 'B', text: 'Hardware quantization bias' },
        { id: 'C', text: 'Network latency bias' },
        { id: 'D', text: 'Prompt token bias' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D4: Guidelines for Responsible AI',
      explanation:
        'Thiên vị lịch sử (Historical/representation bias) xảy ra khi dữ liệu huấn luyện phản ánh sự mất cân bằng hoặc định kiến có sẵn trong quá khứ, khiến mô hình học và tái tạo lại sự bất công đó.',
    },
    {
      number: 46,
      type: 'multiple',
      selectCount: 2,
      prompt:
        'A company wants to apply the Principle of Least Privilege and data governance controls to its Amazon Bedrock and Amazon SageMaker environments. Which TWO practices align with AWS security best practices? (Choose TWO.)',
      options: [
        { id: 'A', text: 'Restrict IAM policies so applications can invoke only specifically approved foundation model ARNs' },
        { id: 'B', text: 'Enable Amazon Bedrock Model Invocation Logging to Amazon S3 or Amazon CloudWatch for auditing and compliance' },
        { id: 'C', text: 'Grant bedrock:* permissions to all IAM users to simplify development' },
        { id: 'D', text: 'Store unencrypted training datasets in publicly accessible Amazon S3 buckets' },
        { id: 'E', text: 'Disable AWS CloudTrail to reduce storage costs' },
      ],
      correctAnswer: ['A', 'B'],
      scored: true,
      domain: 'D5: Security, Compliance, and Governance for AI Solutions',
      explanation:
        'Giới hạn IAM policy chỉ cho phép gọi đúng ARN của các mô hình được phê duyệt (A) và bật Model Invocation Logging để kiểm toán nhật ký gọi mô hình (B) là các thực hành tốt nhất về bảo mật và quản trị AI.',
    },
    {
      number: 47,
      type: 'ordering',
      prompt:
        'An ML engineering team is building a custom predictive maintenance model using Amazon SageMaker. Arrange the following four stages of the Machine Learning lifecycle in the correct chronological sequence (1 through 4).',
      options: [
        { id: 'A', text: 'Train and tune the model using selected algorithms and evaluate its performance on a holdout test dataset.' },
        { id: 'B', text: 'Deploy the validated model to a production endpoint and continuously monitor for data drift and model quality degradation.' },
        { id: 'C', text: 'Define the business problem, success metrics, and determine whether ML is the right approach.' },
        { id: 'D', text: 'Collect, clean, label, and transform raw sensor data into structured features.' },
      ],
      correctAnswer: ['C', 'D', 'A', 'B'],
      scored: true,
      domain: 'D1: Fundamentals of AI and ML',
      explanation:
        'Chu trình chuẩn của một dự án ML: (1) C — Xác định bài toán kinh doanh và chỉ số thành công; (2) D — Thu thập, làm sạch và tạo đặc trưng dữ liệu; (3) A — Huấn luyện, tinh chỉnh và đánh giá mô hình; (4) B — Triển khai production và giám sát drift liên tục.',
    },
    {
      number: 48,
      type: 'single',
      selectCount: 1,
      prompt:
        'What is the primary goal of Reinforcement Learning from Human Feedback (RLHF) during the post-training phase of a large language model?',
      options: [
        { id: 'A', text: "To align the model's responses with human preferences so outputs are more helpful, honest, and harmless" },
        { id: 'B', text: 'To convert an image model into a tabular regression model' },
        { id: 'C', text: "To compress the model's vocabulary size by 90%" },
        { id: 'D', text: 'To eliminate the need for GPU compute during inference' },
      ],
      correctAnswer: ['A'],
      scored: false,
      domain: 'D2: Fundamentals of Generative AI',
      explanation:
        'RLHF (Học tăng cường từ phản hồi con người) giúp căn chỉnh (align) đầu ra của LLM theo kỳ vọng con người—hữu ích hơn, trung thực hơn và an toàn/ít độc hại hơn.',
    },
    {
      number: 49,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company wants to train its own large-scale foundation models on AWS while lowering deep-learning training costs compared to traditional GPU instances. Which purpose-built AWS machine learning accelerator chip is specifically designed for high-performance, cost-effective model training?',
      options: [
        { id: 'A', text: 'AWS Trainium' },
        { id: 'B', text: 'AWS Inferentia' },
        { id: 'C', text: 'AWS Graviton' },
        { id: 'D', text: 'AWS Nitro Enclaves' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D2: Fundamentals of Generative AI',
      explanation:
        'AWS Trainium là chip tăng tốc chuyên dụng do AWS thiết kế riêng cho tác vụ huấn luyện (training) deep learning và GenAI. Bẫy thi: Trainium = Training; Inferentia = Inference (suy luận); Graviton = CPU ARM đa dụng.',
    },
    {
      number: 50,
      type: 'matching',
      prompt:
        'Match each foundation model customization approach on the left with the scenario it best fits on the right. Each approach is used ONCE.',
      options: [
        { id: 'A', text: 'Prompt Engineering' },
        { id: 'B', text: 'Retrieval-Augmented Generation (RAG)' },
        { id: 'C', text: 'Fine-Tuning (Instruction-Based)' },
        { id: 'D', text: 'Continued Pre-Training' },
      ],
      matchingPrompts: [
        {
          id: '1',
          text: 'Adapt a model to deeply internalize unlabeled domain-specific terminology from millions of proprietary genomics research papers.',
        },
        { id: '2', text: "Quickly guide an FM's tone and output format using clear instructions and examples with zero training cost." },
        {
          id: '3',
          text: 'Teach a model a very specific, consistent writing style or specialized task format using a labeled dataset of prompt-completion pairs.',
        },
        {
          id: '4',
          text: 'Ground answers in frequently changing company policies and product catalogs without modifying model weights.',
        },
      ],
      correctMapping: { '1': 'D', '2': 'A', '3': 'C', '4': 'B' },
      scored: true,
      domain: 'D3: Applications of Foundation Models',
      explanation:
        'Continued Pre-Training (D) dùng dữ liệu chưa gắn nhãn quy mô lớn để nạp tri thức chuyên ngành; Prompt Engineering (A) tối ưu nhanh không tốn chi phí huấn luyện; Fine-Tuning (C) dùng cặp prompt-completion có nhãn để định hình phong cách/tác vụ; RAG (B) kết nối dữ liệu thay đổi thường xuyên không sửa trọng số.',
    },
    {
      number: 51,
      type: 'single',
      selectCount: 1,
      prompt:
        'A legal tech firm wants to verify that third-party datasets used to fine-tune its foundation models do not violate intellectual property rights, licensing terms, or data privacy regulations. Which governance practice addresses tracking the origin, ownership, and transformations of training datasets?',
      options: [
        { id: 'A', text: 'Data lineage and provenance tracking' },
        { id: 'B', text: 'Model temperature tuning' },
        { id: 'C', text: 'Auto scaling group configuration' },
        { id: 'D', text: 'Blue/green deployment' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D5: Security, Compliance, and Governance for AI Solutions',
      explanation:
        'Theo dõi nguồn gốc và dòng chảy dữ liệu (Data lineage and provenance) giúp kiểm chứng tính hợp pháp, bản quyền, giấy phép và quy trình biến đổi của toàn bộ dữ liệu huấn luyện AI.',
    },
    {
      number: 52,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company needs to deploy a conversational voice and text chatbot that integrates directly with Amazon Connect to handle routine customer inquiries such as checking order status and resetting PINs. Which AWS AI service is purpose-built for building conversational interfaces?',
      options: [
        { id: 'A', text: 'Amazon Lex' },
        { id: 'B', text: 'Amazon Comprehend' },
        { id: 'C', text: 'Amazon Textract' },
        { id: 'D', text: 'Amazon Personalize' },
      ],
      correctAnswer: ['A'],
      scored: false,
      domain: 'D3: Applications of Foundation Models',
      explanation:
        'Amazon Lex là dịch vụ chuyên xây dựng giao diện hội thoại (chatbot thoại và văn bản) tích hợp sẵn với tổng đài Amazon Connect.',
    },
    {
      number: 53,
      type: 'single',
      selectCount: 1,
      prompt:
        'An e-commerce startup wants to add real-time "Recommended for You" product carousels to its website based on each shopper\'s clickstream and purchase history, using the same machine learning technology behind Amazon.com without building recommendation algorithms from scratch. Which AWS service should the startup use?',
      options: [
        { id: 'A', text: 'Amazon Personalize' },
        { id: 'B', text: 'Amazon Kendra' },
        { id: 'C', text: 'Amazon Comprehend' },
        { id: 'D', text: 'Amazon Translate' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D3: Applications of Foundation Models',
      explanation:
        'Amazon Personalize là dịch vụ ML được quản lý hoàn toàn chuyên tạo hệ thống gợi ý cá nhân hóa thời gian thực (sản phẩm, nội dung) dựa trên hành vi người dùng.',
    },
    {
      number: 54,
      type: 'multiple',
      selectCount: 2,
      prompt:
        'A data scientist is evaluating a binary classification model using a confusion matrix. Which TWO metrics are derived directly from True Positives (TP), False Positives (FP), and False Negatives (FN) to balance exactness and completeness? (Choose TWO.)',
      options: [
        { id: 'A', text: 'Precision' },
        { id: 'B', text: 'F1 Score' },
        { id: 'C', text: 'Mean Squared Error (MSE)' },
        { id: 'D', text: 'Perplexity' },
        { id: 'E', text: 'R-squared (R²)' },
      ],
      correctAnswer: ['A', 'B'],
      scored: true,
      domain: 'D1: Fundamentals of AI and ML',
      explanation:
        'Precision = TP/(TP+FP) và F1 Score (trung bình điều hòa giữa Precision và Recall) được tính trực tiếp từ ma trận nhầm lẫn (confusion matrix) cho bài toán phân loại. MSE và R² dùng cho hồi quy, còn Perplexity dùng cho mô hình ngôn ngữ.',
    },
    {
      number: 55,
      type: 'single',
      selectCount: 1,
      prompt:
        'A mobile app developer wants to run a compact, fast foundation model for simple customer review classification at low cost, while reserving a larger frontier model only for complex reasoning tasks. Which model optimization technique transfers knowledge from a large "teacher" model into a smaller, faster "student" model?',
      options: [
        { id: 'A', text: 'Model distillation' },
        { id: 'B', text: 'Data sharding' },
        { id: 'C', text: 'Feature hashing' },
        { id: 'D', text: 'Bagging' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D2: Fundamentals of Generative AI',
      explanation:
        'Model distillation (chưng cất mô hình) truyền tri thức từ một mô hình lớn (teacher) sang một mô hình nhỏ hơn (student) để giảm độ trễ và chi phí suy luận mà vẫn giữ chất lượng tốt cho tác vụ cụ thể.',
    },
    {
      number: 56,
      type: 'single',
      selectCount: 1,
      prompt:
        'A healthcare AI team builds a diagnostic assistant and decides that every AI-generated clinical recommendation must be reviewed and approved by a licensed physician before being shared with a patient. Which Responsible AI design pattern does this represent?',
      options: [
        { id: 'A', text: 'Human-in-the-loop (HITL) oversight' },
        { id: 'B', text: 'Zero-shot autonomy' },
        { id: 'C', text: 'Unsupervised self-labeling' },
        { id: 'D', text: 'Shadow deployment' },
      ],
      correctAnswer: ['A'],
      scored: false,
      domain: 'D4: Guidelines for Responsible AI',
      explanation:
        'Human-in-the-loop (HITL) đảm bảo con người (như bác sĩ có chuyên môn) kiểm duyệt và phê duyệt các quyết định rủi ro cao của AI trước khi áp dụng thực tế, có thể triển khai trên AWS qua Amazon A2I (Augmented AI).',
    },
    {
      number: 57,
      type: 'single',
      selectCount: 1,
      prompt:
        'A sustainability-conscious enterprise wants to minimize the environmental and energy footprint of its generative AI workloads on AWS. Which practice is MOST effective for reducing energy consumption during daily production operations?',
      options: [
        { id: 'A', text: 'Select the smallest foundation model that meets accuracy requirements and use purpose-built chips such as AWS Inferentia' },
        { id: 'B', text: 'Pre-train a brand-new 100B-parameter model from scratch every month' },
        { id: 'C', text: 'Always route simple classification tasks to the largest available multimodal model' },
        { id: 'D', text: 'Keep idle GPU endpoints running 24/7 at maximum capacity' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D4: Guidelines for Responsible AI',
      explanation:
        'Chọn mô hình nhỏ nhất đủ đáp ứng yêu cầu độ chính xác (right-sizing model) và chạy trên chip suy luận tiết kiệm năng lượng như AWS Inferentia là cách hiệu quả nhất giảm tiêu thụ điện và phát thải carbon.',
    },
    {
      number: 58,
      type: 'single',
      selectCount: 1,
      prompt:
        'A software company wants to allow its data scientists to quickly discover, test, and deploy hundreds of pre-trained open-source foundation models (such as Llama, Mistral, and Falcon) directly into their own managed Amazon SageMaker endpoints within their VPC. Which SageMaker feature provides this model hub?',
      options: [
        { id: 'A', text: 'Amazon SageMaker JumpStart' },
        { id: 'B', text: 'Amazon SageMaker Ground Truth' },
        { id: 'C', text: 'Amazon SageMaker Data Wrangler' },
        { id: 'D', text: 'Amazon SageMaker Feature Store' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D3: Applications of Foundation Models',
      explanation:
        'Amazon SageMaker JumpStart là kho mô hình ML/FM dựng sẵn cho phép tìm kiếm, đánh giá, fine-tune và triển khai hàng trăm mô hình mã nguồn mở trực tiếp lên endpoint SageMaker trong VPC riêng.',
    },
    {
      number: 59,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company is deploying an internal RAG system where documents from both the Finance department and the HR department are indexed in the same vector database. How should the company prevent a Marketing employee from retrieving confidential HR salary documents through the chatbot?',
      options: [
        { id: 'A', text: "Implement document-level metadata filtering and role-based access control (RBAC) aligned with the user's identity before retrieving chunks" },
        { id: 'B', text: 'Ask the LLM nicely in the user prompt not to mention salaries' },
        { id: 'C', text: "Lower the model's temperature to 0.0" },
        { id: 'D', text: 'Increase the vector embedding dimension size' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D5: Security, Compliance, and Governance for AI Solutions',
      explanation:
        'Không bao giờ dựa vào prompt để bảo mật dữ liệu! Cần áp dụng lọc metadata theo quyền truy cập tài liệu (RBAC/ACL) gắn với danh tính người dùng ngay ở bước truy xuất vector DB để ngăn đoạn dữ liệu mật lọt vào ngữ cảnh.',
    },
    {
      number: 60,
      type: 'single',
      selectCount: 1,
      prompt:
        'A machine learning team needs to create a high-quality labeled dataset of 50,000 bounding-box annotations on dashcam images for an autonomous driving project using a combination of human labelers and automated active learning. Which AWS service should the team use?',
      options: [
        { id: 'A', text: 'Amazon SageMaker Ground Truth' },
        { id: 'B', text: 'Amazon SageMaker Model Monitor' },
        { id: 'C', text: 'Amazon Comprehend Medical' },
        { id: 'D', text: 'AWS Lake Formation' },
      ],
      correctAnswer: ['A'],
      scored: false,
      domain: 'D1: Fundamentals of AI and ML',
      explanation:
        'Amazon SageMaker Ground Truth giúp xây dựng tập dữ liệu gắn nhãn chất lượng cao (ảnh, văn bản, video, point cloud 3D) bằng cách kết hợp nhân lực gắn nhãn và học chủ động tự động.',
    },
    {
      number: 61,
      type: 'single',
      selectCount: 1,
      prompt:
        'A cybersecurity team deploys an ML model to monitor network traffic and detect rare zero-day intrusion patterns that deviate significantly from normal baseline traffic, without having labeled examples of every possible future attack. Which ML technique is best suited for this task?',
      options: [
        { id: 'A', text: 'Anomaly detection' },
        { id: 'B', text: 'Multi-class supervised classification' },
        { id: 'C', text: 'Linear regression' },
        { id: 'D', text: 'Text-to-speech synthesis' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D1: Fundamentals of AI and ML',
      explanation:
        'Anomaly detection (phát hiện bất thường) học mô hình hành vi bình thường để phát hiện các mẫu lưu lượng hiếm gặp hoặc tấn công zero-day chưa từng có nhãn trước đó.',
    },
    {
      number: 62,
      type: 'multiple',
      selectCount: 2,
      prompt:
        'Which TWO factors directly influence the cost of using foundation models in Amazon Bedrock under On-Demand pricing? (Choose TWO.)',
      options: [
        { id: 'A', text: 'The number of input tokens processed in the prompt' },
        { id: 'B', text: 'The number of output tokens generated in the completion' },
        { id: 'C', text: 'The number of IAM users created in the AWS account' },
        { id: 'D', text: "The geographic distance between the user's laptop and the AWS Region" },
        { id: 'E', text: 'The number of Amazon CloudWatch dashboards created' },
      ],
      correctAnswer: ['A', 'B'],
      scored: true,
      domain: 'D2: Fundamentals of Generative AI',
      explanation:
        'Với gói On-Demand của Amazon Bedrock cho mô hình văn bản, chi phí được tính trực tiếp dựa trên số lượng input tokens (prompt đầu vào) và output tokens (nội dung mô hình sinh ra), đồng thời khác nhau tùy từng loại mô hình.',
    },
    {
      number: 63,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company wants to continuously monitor its deployed Amazon SageMaker endpoints in production to automatically alert engineers if incoming live features drift from the training data distribution or if prediction quality drops. Which SageMaker capability provides this?',
      options: [
        { id: 'A', text: 'Amazon SageMaker Model Monitor' },
        { id: 'B', text: 'Amazon SageMaker Studio Lab' },
        { id: 'C', text: 'Amazon Bedrock Knowledge Bases' },
        { id: 'D', text: 'AWS Trusted Advisor' },
      ],
      correctAnswer: ['A'],
      scored: false,
      domain: 'D5: Security, Compliance, and Governance for AI Solutions',
      explanation:
        'Amazon SageMaker Model Monitor liên tục giám sát chất lượng dữ liệu, chất lượng mô hình, độ lệch (bias drift) và sự thay đổi đặc trưng (feature attribution drift) trên các endpoint đang chạy production.',
    },
    {
      number: 64,
      type: 'single',
      selectCount: 1,
      prompt:
        'A multinational retailer wants to automatically translate product listings and customer support emails from English into 15 languages in real time using a neural machine translation service. Which AWS service is purpose-built for this task?',
      options: [
        { id: 'A', text: 'Amazon Translate' },
        { id: 'B', text: 'Amazon Transcribe' },
        { id: 'C', text: 'Amazon Polly' },
        { id: 'D', text: 'Amazon Textract' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D3: Applications of Foundation Models',
      explanation:
        'Amazon Translate là dịch vụ dịch máy thần kinh (neural machine translation) tốc độ cao, chất lượng cao cho văn bản đa ngôn ngữ theo thời gian thực hoặc theo lô.',
    },
    {
      number: 65,
      type: 'single',
      selectCount: 1,
      prompt:
        'An engineering team wants to deploy a fine-tuned foundation model on AWS for high-volume, real-time customer inference at the lowest possible cost per prediction. Which purpose-built AWS chip is specifically optimized for deep learning and generative AI inference?',
      options: [
        { id: 'A', text: 'AWS Inferentia' },
        { id: 'B', text: 'AWS Trainium' },
        { id: 'C', text: 'AWS Snowcone' },
        { id: 'D', text: 'AWS Outposts' },
      ],
      correctAnswer: ['A'],
      scored: false,
      domain: 'D2: Fundamentals of Generative AI',
      explanation:
        'AWS Inferentia (như Inferentia2 trên EC2 Inf2) là chip tăng tốc chuyên dụng do AWS thiết kế riêng để tối ưu thông lượng cao và chi phí thấp nhất cho tác vụ suy luận (inference) mô hình AI.',
    },
  ],
};
