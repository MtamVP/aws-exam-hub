import { Exam } from '../../types/exam';

export const CLF_C02_EXAM: Exam = {
  id: 'builtin-clf-c02',
  code: 'CLF-C02',
  title: 'AWS Certified Cloud Practitioner',
  subtitle: 'Practice Exam 1 of 2 — Baseline Diagnostic (Full-Length Authentic Simulation)',
  level: 'Foundational',
  timeAllowedMinutes: 90,
  passingScore: 700,
  totalQuestions: 65,
  scoredQuestionsCount: 50,
  unscoredQuestionsCount: 15,
  domains: [
    { id: 'D1', name: 'Domain 1: Cloud Concepts', weightPercent: 24, scoredCount: 12 },
    { id: 'D2', name: 'Domain 2: Security and Compliance', weightPercent: 30, scoredCount: 15 },
    { id: 'D3', name: 'Domain 3: Cloud Technology and Services', weightPercent: 34, scoredCount: 17 },
    { id: 'D4', name: 'Domain 4: Billing, Pricing, and Support', weightPercent: 12, scoredCount: 6 },
  ],
  instructions: [
    'Strict Exam Conditions: Set a countdown timer for 90 minutes. Do not consult study notes, documentation, or external references during the test.',
    'Question Formats: Multiple Choice (1 correct response out of 4 options, marked with circular radio buttons) and Multiple Response (2 correct responses out of 5 options, explicitly labeled "(Choose TWO.)" with square checkboxes).',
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
        'A retail company plans to migrate its on-premises e-commerce platform to AWS. The company experiences unpredictable traffic spikes during seasonal sales and currently pays for idle server capacity for most of the year. Which advantage of cloud computing best addresses this issue?',
      options: [
        { id: 'A', text: 'Trade variable expense for fixed expense' },
        { id: 'B', text: 'Stop guessing capacity' },
        { id: 'C', text: 'Maintain full physical control over data center hardware' },
        { id: 'D', text: 'Increase capital expenditure predictability' },
      ],
      correctAnswer: ['B'],
      scored: true,
      domain: 'D1: Cloud Concepts',
      explanation:
        'Lợi ích "Stop guessing capacity" (ngừng đoán dung lượng) cho phép mở rộng hoặc thu hẹp tài nguyên tự động theo lưu lượng thực tế thay vì mua sẵn phần cứng dư thừa. Đáp án A ngược lại với lợi ích cloud (đúng phải là chuyển fixed thành variable expense).',
    },
    {
      number: 2,
      type: 'single',
      selectCount: 1,
      prompt:
        'Under the AWS Shared Responsibility Model, which task is the responsibility of AWS when a customer runs an application on Amazon EC2 instances?',
      options: [
        { id: 'A', text: 'Patching the guest operating system on the EC2 instances' },
        { id: 'B', text: 'Configuring Amazon EC2 security group rules' },
        { id: 'C', text: 'Managing physical access controls to AWS data centers' },
        { id: 'D', text: 'Encrypting application data stored inside Amazon EBS volumes' },
      ],
      correctAnswer: ['C'],
      scored: true,
      domain: 'D2: Security and Compliance',
      explanation:
        'Theo Shared Responsibility Model, AWS chịu trách nhiệm "Security OF the Cloud" bao gồm bảo mật vật lý trung tâm dữ liệu. Với EC2 (IaaS), khách hàng tự vá hệ điều hành khách (A), cấu hình security group (B) và mã hóa dữ liệu (D).',
    },
    {
      number: 3,
      type: 'single',
      selectCount: 1,
      prompt:
        'A media company wants to deliver live video streams and static website assets with low latency to viewers across North America, Europe, and Asia. Which AWS service should the company use to cache content closer to end users?',
      options: [
        { id: 'A', text: 'AWS Direct Connect' },
        { id: 'B', text: 'Amazon CloudFront' },
        { id: 'C', text: 'AWS Transit Gateway' },
        { id: 'D', text: 'Amazon Route 53' },
      ],
      correctAnswer: ['B'],
      scored: false,
      domain: 'D3: Cloud Technology and Services',
      explanation:
        'Amazon CloudFront là mạng phân phối nội dung (CDN) sử dụng các Edge Locations toàn cầu để cache nội dung tĩnh và phát trực tuyến độ trễ thấp. Route 53 là dịch vụ DNS, còn Direct Connect là kết nối mạng riêng vật lý.',
    },
    {
      number: 4,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company needs to run a batch data processing job that takes 10 minutes to complete and is triggered whenever a new CSV file is uploaded to Amazon S3. The company wants to avoid provisioning or managing servers. Which AWS compute service meets this requirement?',
      options: [
        { id: 'A', text: 'Amazon EC2' },
        { id: 'B', text: 'AWS Lambda' },
        { id: 'C', text: 'Amazon Lightsail' },
        { id: 'D', text: 'AWS Elastic Beanstalk' },
      ],
      correctAnswer: ['B'],
      scored: true,
      domain: 'D3: Cloud Technology and Services',
      explanation:
        'AWS Lambda là dịch vụ serverless chạy mã theo sự kiện (như upload file lên S3) với thời gian thực thi tối đa 15 phút và không cần quản lý máy chủ. Các lựa chọn còn lại đều yêu cầu cấu hình hoặc chạy trên máy chủ EC2.',
    },
    {
      number: 5,
      type: 'multiple',
      selectCount: 2,
      prompt: 'Which pillars are part of the AWS Well-Architected Framework? (Choose TWO.)',
      options: [
        { id: 'A', text: 'Operational Excellence' },
        { id: 'B', text: 'Rapid Deployment' },
        { id: 'C', text: 'Sustainability' },
        { id: 'D', text: 'Data Residency' },
        { id: 'E', text: 'High Availability' },
      ],
      correctAnswer: ['A', 'C'],
      scored: true,
      domain: 'D1: Cloud Concepts',
      explanation:
        '6 trụ cột chính thức của AWS Well-Architected Framework gồm: Operational Excellence, Security, Reliability, Performance Efficiency, Cost Optimization và Sustainability. High Availability là nguyên lý thiết kế thuộc Reliability chứ không phải một trụ cột riêng.',
    },
    {
      number: 6,
      type: 'single',
      selectCount: 1,
      prompt:
        'A security administrator wants to enforce that all new IAM users must configure multi-factor authentication (MFA) and wants to follow AWS best practices for securing the AWS account root user. Which action should the administrator take regarding the root user?',
      options: [
        { id: 'A', text: 'Share the root user credentials only with senior developers' },
        { id: 'B', text: 'Create access keys for the root user to automate daily administrative scripts' },
        { id: 'C', text: 'Enable MFA on the root user and avoid using it for everyday tasks' },
        { id: 'D', text: 'Delete the root user after creating an IAM Administrator user' },
      ],
      correctAnswer: ['C'],
      scored: true,
      domain: 'D2: Security and Compliance',
      explanation:
        'Best practice của AWS là bật MFA cho tài khoản root, không tạo access key cho root và không dùng root cho công việc hàng ngày. Bạn không thể xóa tài khoản root (D sai).',
    },
    {
      number: 7,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company is designing a highly available web application on AWS. The application must continue operating even if an entire physical data center facility experiences a power outage. How should the company deploy its Amazon EC2 instances?',
      options: [
        { id: 'A', text: 'Deploy all instances in a single Availability Zone with Auto Scaling enabled' },
        { id: 'B', text: 'Deploy instances across multiple Availability Zones within an AWS Region' },
        { id: 'C', text: 'Deploy instances inside a single Amazon VPC subnet' },
        { id: 'D', text: 'Deploy instances exclusively at AWS Edge Locations' },
      ],
      correctAnswer: ['B'],
      scored: true,
      domain: 'D3: Cloud Technology and Services',
      explanation:
        'Mỗi Availability Zone (AZ) là một hoặc nhiều trung tâm dữ liệu tách biệt về nguồn điện và mạng. Triển khai EC2 trên nhiều AZ trong cùng một Region đảm bảo ứng dụng vẫn hoạt động khi một cơ sở gặp sự cố.',
    },
    {
      number: 8,
      type: 'single',
      selectCount: 1,
      prompt:
        'A healthcare startup needs to download AWS SOC 2 and HIPAA compliance reports to share with an external auditor. Which AWS service provides on-demand access to AWS security and compliance reports?',
      options: [
        { id: 'A', text: 'AWS Audit Manager' },
        { id: 'B', text: 'AWS Artifact' },
        { id: 'C', text: 'AWS Config' },
        { id: 'D', text: 'AWS Trusted Advisor' },
      ],
      correctAnswer: ['B'],
      scored: false,
      domain: 'D2: Security and Compliance',
      explanation:
        'AWS Artifact là cổng tự phục vụ miễn phí cung cấp các báo cáo tuân thủ (SOC, ISO, PCI) và thỏa thuận (BAA cho HIPAA) của AWS. AWS Audit Manager dùng để tự động thu thập bằng chứng kiểm toán cho tài nguyên của chính khách hàng.',
    },
    {
      number: 9,
      type: 'single',
      selectCount: 1,
      prompt:
        'A financial services company must store regulatory archive records for 7 years. The records are rarely accessed, and retrieval times of up to 12 hours are acceptable. Which Amazon S3 storage class provides the lowest storage cost for this use case?',
      options: [
        { id: 'A', text: 'Amazon S3 Standard-Infrequent Access (S3 Standard-IA)' },
        { id: 'B', text: 'Amazon S3 Intelligent-Tiering' },
        { id: 'C', text: 'Amazon S3 Glacier Instant Retrieval' },
        { id: 'D', text: 'Amazon S3 Glacier Deep Archive' },
      ],
      correctAnswer: ['D'],
      scored: true,
      domain: 'D3: Cloud Technology and Services',
      explanation:
        'Amazon S3 Glacier Deep Archive có chi phí lưu trữ thấp nhất trong các lớp S3, phù hợp dữ liệu lưu trữ dài hạn 7–10 năm với thời gian khôi phục tiêu chuẩn khoảng 12 giờ.',
    },
    {
      number: 10,
      type: 'single',
      selectCount: 1,
      prompt:
        'A manufacturing enterprise is migrating 50 legacy applications to AWS using the AWS Cloud Adoption Framework (AWS CAF). Which AWS CAF perspective focuses on ensuring that cloud investments accelerate digital transformation ambitions and business outcomes?',
      options: [
        { id: 'A', text: 'Business perspective' },
        { id: 'B', text: 'Platform perspective' },
        { id: 'C', text: 'Operations perspective' },
        { id: 'D', text: 'Governance perspective' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D1: Cloud Concepts',
      explanation:
        'Trong AWS CAF, Business perspective tập trung vào việc đảm bảo các khoản đầu tư đám mây thúc đẩy chuyển đổi số và mang lại kết quả kinh doanh. Governance tập trung vào điều phối sáng kiến và giảm thiểu rủi ro.',
    },
    {
      number: 11,
      type: 'multiple',
      selectCount: 2,
      prompt:
        'A company wants to detect unauthorized API calls and continuously monitor its AWS accounts for malicious activity, such as cryptocurrency mining on EC2 instances. Which TWO AWS services should the company use together to meet these requirements? (Choose TWO.)',
      options: [
        { id: 'A', text: 'Amazon GuardDuty' },
        { id: 'B', text: 'AWS CloudTrail' },
        { id: 'C', text: 'Amazon Inspector' },
        { id: 'D', text: 'Amazon Macie' },
        { id: 'E', text: 'AWS Shield' },
      ],
      correctAnswer: ['A', 'B'],
      scored: true,
      domain: 'D2: Security and Compliance',
      explanation:
        'AWS CloudTrail ghi lại toàn bộ lịch sử lệnh gọi API trong tài khoản, còn Amazon GuardDuty là dịch vụ phát hiện mối đe dọa thông minh (như đào tiền ảo trên EC2). Inspector quét lỗ hổng phần mềm, Macie phát hiện dữ liệu nhạy cảm PII trên S3.',
    },
    {
      number: 12,
      type: 'single',
      selectCount: 1,
      prompt:
        'A gaming company needs a fully managed NoSQL key-value database that delivers single-digit millisecond performance at any scale for storing player session data. Which AWS service should the company choose?',
      options: [
        { id: 'A', text: 'Amazon RDS' },
        { id: 'B', text: 'Amazon Redshift' },
        { id: 'C', text: 'Amazon DynamoDB' },
        { id: 'D', text: 'Amazon Aurora' },
      ],
      correctAnswer: ['C'],
      scored: true,
      domain: 'D3: Cloud Technology and Services',
      explanation:
        'Amazon DynamoDB là cơ sở dữ liệu NoSQL dạng key-value/document được quản lý hoàn toàn với độ trễ một chữ số mili-giây ở mọi quy mô. RDS và Aurora là cơ sở dữ liệu quan hệ, còn Redshift là data warehouse.',
    },
    {
      number: 13,
      type: 'single',
      selectCount: 1,
      prompt:
        'A startup wants to estimate the monthly cost of running a new architecture consisting of Amazon EC2 instances, Amazon RDS databases, and Amazon S3 buckets before deploying any resources. Which AWS tool should the startup use?',
      options: [
        { id: 'A', text: 'AWS Cost Explorer' },
        { id: 'B', text: 'AWS Pricing Calculator' },
        { id: 'C', text: 'AWS Budgets' },
        { id: 'D', text: 'AWS Cost and Usage Report' },
      ],
      correctAnswer: ['B'],
      scored: false,
      domain: 'D4: Billing, Pricing, and Support',
      explanation:
        'AWS Pricing Calculator dùng để ước tính chi phí trước khi triển khai tài nguyên. Cost Explorer và Cost and Usage Report dùng để phân tích chi phí đã phát sinh, còn AWS Budgets dùng để đặt ngưỡng cảnh báo chi tiêu.',
    },
    {
      number: 14,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company stores customer documents in Amazon S3 and wants to automatically discover and classify sensitive personally identifiable information (PII) such as credit card numbers and national IDs. Which AWS service should the company use?',
      options: [
        { id: 'A', text: 'Amazon Inspector' },
        { id: 'B', text: 'Amazon Macie' },
        { id: 'C', text: 'AWS WAF' },
        { id: 'D', text: 'AWS Secrets Manager' },
      ],
      correctAnswer: ['B'],
      scored: true,
      domain: 'D2: Security and Compliance',
      explanation:
        'Amazon Macie sử dụng machine learning để tự động phát hiện và bảo vệ dữ liệu nhạy cảm (PII) lưu trữ trong Amazon S3. Bẫy thi kinh điển: Macie = PII trên S3, Inspector = lỗ hổng phần mềm/mạng, GuardDuty = mối đe dọa hành vi.',
    },
    {
      number: 15,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company migrates an on-premises application to AWS by moving the virtual machines directly onto Amazon EC2 without modifying the application architecture or source code. Which of the 7 Rs of migration strategy does this represent?',
      options: [
        { id: 'A', text: 'Refactoring' },
        { id: 'B', text: 'Replatforming' },
        { id: 'C', text: 'Rehosting' },
        { id: 'D', text: 'Repurchasing' },
      ],
      correctAnswer: ['C'],
      scored: true,
      domain: 'D1: Cloud Concepts',
      explanation:
        'Rehosting (còn gọi là "lift-and-shift") là di chuyển ứng dụng lên AWS mà không thay đổi kiến trúc hay mã nguồn. Replatforming có tối ưu nhẹ (như chuyển sang RDS), còn Refactoring là thiết kế lại hoàn toàn theo cloud-native.',
    },
    {
      number: 16,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company needs a shared, fully managed POSIX-compliant file system that can be mounted simultaneously by hundreds of Linux-based Amazon EC2 instances across multiple Availability Zones. Which AWS storage service meets this requirement?',
      options: [
        { id: 'A', text: 'Amazon EBS' },
        { id: 'B', text: 'Amazon EFS' },
        { id: 'C', text: 'Amazon S3' },
        { id: 'D', text: 'AWS Storage Gateway' },
      ],
      correctAnswer: ['B'],
      scored: true,
      domain: 'D3: Cloud Technology and Services',
      explanation:
        'Amazon EFS (Elastic File System) là hệ thống tệp NFS/POSIX được quản lý, cho phép nhiều EC2 Linux mount đồng thời trên nhiều AZ. EBS là block storage thường gắn vào một EC2 trong cùng một AZ, còn S3 là object storage.',
    },
    {
      number: 17,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company runs a steady-state production workload on Amazon EC2 continuously for 24 hours a day, 7 days a week. The company wants to reduce compute costs significantly and is willing to commit to a consistent hourly spend ($/hour) for 3 years while retaining the flexibility to switch instance families and use AWS Fargate or AWS Lambda. Which pricing model is the best fit?',
      options: [
        { id: 'A', text: 'On-Demand Instances' },
        { id: 'B', text: 'Spot Instances' },
        { id: 'C', text: 'Compute Savings Plans' },
        { id: 'D', text: 'Standard Reserved Instances' },
      ],
      correctAnswer: ['C'],
      scored: true,
      domain: 'D4: Billing, Pricing, and Support',
      explanation:
        'Compute Savings Plans cho phép cam kết mức chi tiêu theo giờ trong 1 hoặc 3 năm để giảm chi phí mạnh, đồng thời linh hoạt đổi họ instance EC2 và áp dụng chung cho cả AWS Fargate và AWS Lambda.',
    },
    {
      number: 18,
      type: 'multiple',
      selectCount: 2,
      prompt:
        'Which statements accurately describe the difference between Amazon VPC Security Groups and Network ACLs (NACLs)? (Choose TWO.)',
      options: [
        { id: 'A', text: 'Security Groups operate at the instance level, whereas Network ACLs operate at the subnet level' },
        { id: 'B', text: 'Security Groups support both allow and deny rules, whereas Network ACLs support only allow rules' },
        { id: 'C', text: 'Security Groups are stateful, whereas Network ACLs are stateless' },
        { id: 'D', text: 'Network ACLs are stateful, whereas Security Groups are stateless' },
        { id: 'E', text: 'Security Groups evaluate rules in numerical order, whereas Network ACLs evaluate all rules before deciding' },
      ],
      correctAnswer: ['A', 'C'],
      scored: true,
      domain: 'D2: Security and Compliance',
      explanation:
        'Security Group hoạt động ở cấp instance, có trạng thái (stateful) và chỉ hỗ trợ luật Allow. Ngược lại, Network ACL hoạt động ở cấp subnet, không trạng thái (stateless) và hỗ trợ cả Allow lẫn Deny theo thứ tự số.',
    },
    {
      number: 19,
      type: 'single',
      selectCount: 1,
      prompt:
        'A global logistics firm wants to run its core ERP system on AWS while keeping a local latency-sensitive warehouse scanning application on premises with AWS-managed hardware racks. Which AWS service provides AWS infrastructure and services directly on premises?',
      options: [
        { id: 'A', text: 'AWS Local Zones' },
        { id: 'B', text: 'AWS Outposts' },
        { id: 'C', text: 'AWS Wavelength' },
        { id: 'D', text: 'AWS Direct Connect' },
      ],
      correctAnswer: ['B'],
      scored: false,
      domain: 'D1: Cloud Concepts',
      explanation:
        'AWS Outposts đưa phần cứng rack và các dịch vụ AWS quản lý trực tiếp vào trung tâm dữ liệu tại chỗ (on-premises) của khách hàng cho mô hình hybrid cloud.',
    },
    {
      number: 20,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company wants to decouple its order-processing microservice from its inventory-update microservice so that if the inventory service experiences a temporary slowdown, incoming customer orders are not lost. Which AWS service should the company use to buffer messages between these components?',
      options: [
        { id: 'A', text: 'Amazon SNS' },
        { id: 'B', text: 'Amazon SQS' },
        { id: 'C', text: 'Amazon EventBridge' },
        { id: 'D', text: 'AWS Step Functions' },
      ],
      correctAnswer: ['B'],
      scored: true,
      domain: 'D3: Cloud Technology and Services',
      explanation:
        'Amazon SQS (Simple Queue Service) là hàng đợi tin nhắn dùng để tách rời (decouple) và làm bộ đệm giữa các microservice, đảm bảo đơn hàng không bị mất khi dịch vụ phía sau xử lý chậm. SNS dùng cho mô hình pub/sub đẩy thông báo tức thời.',
    },
    {
      number: 21,
      type: 'single',
      selectCount: 1,
      prompt:
        'Which design principle of the AWS Well-Architected Framework Reliability pillar recommends breaking a large monolithic system into smaller, independent components so that a failure in one component does not cascade to the entire application?',
      options: [
        { id: 'A', text: 'Automatically recover from failure' },
        { id: 'B', text: 'Implement loosely coupled architectures' },
        { id: 'C', text: 'Right-size compute resources' },
        { id: 'D', text: 'Adopt a consumption model' },
      ],
      correctAnswer: ['B'],
      scored: true,
      domain: 'D1: Cloud Concepts',
      explanation:
        'Thiết kế kiến trúc lỏng lẻo (loosely coupled architectures) giúp cô lập lỗi giữa các thành phần độc lập, ngăn sự cố lan truyền toàn hệ thống.',
    },
    {
      number: 22,
      type: 'single',
      selectCount: 1,
      prompt:
        'A large enterprise manages 15 separate AWS accounts across different business units using AWS Organizations. The finance team wants to receive a single monthly invoice and automatically share volume pricing discounts across all accounts. Which feature provides this capability?',
      options: [
        { id: 'A', text: 'AWS Budgets' },
        { id: 'B', text: 'Consolidated Billing' },
        { id: 'C', text: 'AWS Cost Allocation Tags' },
        { id: 'D', text: 'AWS Savings Plans' },
      ],
      correctAnswer: ['B'],
      scored: true,
      domain: 'D4: Billing, Pricing, and Support',
      explanation:
        'Consolidated Billing trong AWS Organizations gộp hóa đơn của tất cả tài khoản thành viên về một hóa đơn duy nhất và tự động cộng dồn mức sử dụng để hưởng chiết khấu theo khối lượng (volume discounts).',
    },
    {
      number: 23,
      type: 'single',
      selectCount: 1,
      prompt:
        'A developer needs an application running on an Amazon EC2 instance to read files from an Amazon S3 bucket securely. What is the AWS-recommended way to grant the EC2 instance permissions to access S3?',
      options: [
        { id: 'A', text: 'Store IAM user access keys in an environment variable on the EC2 instance' },
        { id: 'B', text: 'Hardcode the AWS root user credentials in the application configuration file' },
        { id: 'C', text: 'Attach an IAM role with the required S3 permissions to the EC2 instance' },
        { id: 'D', text: 'Make the Amazon S3 bucket publicly readable' },
      ],
      correctAnswer: ['C'],
      scored: true,
      domain: 'D2: Security and Compliance',
      explanation:
        'Gắn IAM Role trực tiếp cho EC2 instance giúp ứng dụng tự động nhận thông tin xác thực tạm thời và xoay vòng tự động, tránh lưu khóa tĩnh (long-term access keys) gây rủi ro rò rỉ.',
    },
    {
      number: 24,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company wants to run containerized applications on AWS without having to provision, configure, or scale the underlying Amazon EC2 host servers. Which AWS compute engine for containers meets this requirement?',
      options: [
        { id: 'A', text: 'Amazon ECR' },
        { id: 'B', text: 'AWS Fargate' },
        { id: 'C', text: 'Amazon EC2 Auto Scaling' },
        { id: 'D', text: 'AWS App Runner' },
      ],
      correctAnswer: ['B'],
      scored: false,
      domain: 'D3: Cloud Technology and Services',
      explanation:
        'AWS Fargate là công cụ tính toán serverless dành cho container (chạy cùng ECS hoặc EKS), giúp bạn chạy container mà không cần quản lý máy chủ EC2 bên dưới. ECR là kho lưu trữ container image.',
    },
    {
      number: 25,
      type: 'multiple',
      selectCount: 2,
      prompt:
        'A company wants to migrate an on-premises Oracle database to Amazon Aurora PostgreSQL with minimal downtime and needs to convert the database schema and stored procedures. Which TWO AWS tools should the company use? (Choose TWO.)',
      options: [
        { id: 'A', text: 'AWS Database Migration Service (AWS DMS)' },
        { id: 'B', text: 'AWS Schema Conversion Tool (AWS SCT)' },
        { id: 'C', text: 'AWS DataSync' },
        { id: 'D', text: 'AWS Snowball Edge' },
        { id: 'E', text: 'Amazon S3 Transfer Acceleration' },
      ],
      correctAnswer: ['A', 'B'],
      scored: true,
      domain: 'D3: Cloud Technology and Services',
      explanation:
        'Khi di chuyển cơ sở dữ liệu khác hệ quản trị (heterogeneous migration: Oracle sang Aurora PostgreSQL), ta dùng AWS SCT để chuyển đổi schema/thủ tục và AWS DMS để di chuyển dữ liệu liên tục với thời gian gián đoạn tối thiểu.',
    },
    {
      number: 26,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company running business-critical production workloads on AWS requires 24/7 access to Cloud Support Engineers via phone, chat, and email, a response time of under 15 minutes for business-critical system down events, and a designated Technical Account Manager (TAM). What is the lowest-cost AWS Support plan that meets all these requirements?',
      options: [
        { id: 'A', text: 'AWS Developer Support' },
        { id: 'B', text: 'AWS Business Support' },
        { id: 'C', text: 'AWS Enterprise On-Ramp Support' },
        { id: 'D', text: 'AWS Enterprise Support' },
      ],
      correctAnswer: ['D'],
      scored: true,
      domain: 'D4: Billing, Pricing, and Support',
      explanation:
        'AWS Enterprise Support là gói duy nhất cung cấp đồng thời thời gian phản hồi dưới 15 phút cho sự cố hệ thống trọng yếu (business-critical system down) và một Technical Account Manager (TAM) chuyên trách. (Enterprise On-Ramp có phản hồi dưới 30 phút và nhóm TAM dùng chung).',
    },
    {
      number: 27,
      type: 'single',
      selectCount: 1,
      prompt:
        'A software company wants to launch its new SaaS product to customers in Europe, Japan, and Brazil within days rather than months, without purchasing or shipping servers overseas. Which advantage of AWS Cloud computing does this illustrate?',
      options: [
        { id: 'A', text: 'Benefit from massive economies of scale' },
        { id: 'B', text: 'Go global in minutes' },
        { id: 'C', text: 'Increase physical hardware ownership' },
        { id: 'D', text: 'Eliminate all software licensing fees' },
      ],
      correctAnswer: ['B'],
      scored: true,
      domain: 'D1: Cloud Concepts',
      explanation:
        'Lợi ích "Go global in minutes" cho phép triển khai ứng dụng tới nhiều AWS Regions trên toàn cầu chỉ trong vài phút với độ trễ thấp mà không cần đầu tư hạ tầng vật lý tại từng quốc gia.',
    },
    {
      number: 28,
      type: 'single',
      selectCount: 1,
      prompt:
        'A web application hosted behind an Application Load Balancer is experiencing SQL injection and cross-site scripting (XSS) attacks. Which AWS service should the company configure to inspect incoming HTTP/HTTPS requests and block these attacks?',
      options: [
        { id: 'A', text: 'AWS Shield Standard' },
        { id: 'B', text: 'AWS WAF' },
        { id: 'C', text: 'AWS Network Firewall' },
        { id: 'D', text: 'Amazon Inspector' },
      ],
      correctAnswer: ['B'],
      scored: true,
      domain: 'D2: Security and Compliance',
      explanation:
        'AWS WAF (Web Application Firewall) hoạt động ở tầng ứng dụng (Layer 7) để lọc và chặn các cuộc tấn công web như SQL injection và XSS. AWS Shield Standard chỉ bảo vệ chống tấn công DDoS ở Layer 3/4.',
    },
    {
      number: 29,
      type: 'single',
      selectCount: 1,
      prompt:
        'A research lab needs to transfer 60 TB of genomic sequencing data from a remote location with poor internet connectivity into Amazon S3. Which AWS service is most appropriate for this one-time bulk data transfer?',
      options: [
        { id: 'A', text: 'AWS Direct Connect' },
        { id: 'B', text: 'AWS Snowball Edge' },
        { id: 'C', text: 'Amazon S3 Transfer Acceleration' },
        { id: 'D', text: 'AWS Site-to-Site VPN' },
      ],
      correctAnswer: ['B'],
      scored: false,
      domain: 'D3: Cloud Technology and Services',
      explanation:
        'AWS Snowball Edge là thiết bị vật lý chống va đập giúp vận chuyển hàng chục TB dữ liệu ngoại tuyến vào AWS khi băng thông mạng tại chỗ kém hoặc không ổn định.',
    },
    {
      number: 30,
      type: 'single',
      selectCount: 1,
      prompt:
        'A DevOps team wants to define and provision its entire AWS infrastructure—including VPCs, subnets, EC2 instances, and RDS databases—using version-controlled JSON or YAML templates so environments can be replicated consistently. Which AWS service should the team use?',
      options: [
        { id: 'A', text: 'AWS Systems Manager' },
        { id: 'B', text: 'AWS CloudFormation' },
        { id: 'C', text: 'AWS Elastic Beanstalk' },
        { id: 'D', text: 'AWS Service Catalog' },
      ],
      correctAnswer: ['B'],
      scored: true,
      domain: 'D3: Cloud Technology and Services',
      explanation:
        'AWS CloudFormation là dịch vụ Infrastructure as Code (IaC) cho phép khai báo và triển khai nhất quán toàn bộ tài nguyên AWS thông qua các file mẫu JSON hoặc YAML.',
    },
    {
      number: 31,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company wants to automatically scan its Amazon EC2 instances and Amazon ECR container images for known software vulnerabilities (CVEs) and unintended network exposure. Which AWS service provides this capability?',
      options: [
        { id: 'A', text: 'Amazon Inspector' },
        { id: 'B', text: 'Amazon GuardDuty' },
        { id: 'C', text: 'AWS Trusted Advisor' },
        { id: 'D', text: 'AWS Security Hub' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D2: Security and Compliance',
      explanation:
        'Amazon Inspector tự động quét liên tục lỗ hổng phần mềm (CVE) và cấu hình mạng lộ lọt cho EC2, container image trong ECR và hàm Lambda.',
    },
    {
      number: 32,
      type: 'multiple',
      selectCount: 2,
      prompt: 'Which AWS services or features are available at NO additional charge to customers? (Choose TWO.)',
      options: [
        { id: 'A', text: 'AWS Identity and Access Management (IAM)' },
        { id: 'B', text: 'Amazon VPC (the core VPC construct itself)' },
        { id: 'C', text: 'AWS Shield Advanced' },
        { id: 'D', text: 'Amazon RDS Multi-AZ deployments' },
        { id: 'E', text: 'AWS Support Business Plan' },
      ],
      correctAnswer: ['A', 'B'],
      scored: true,
      domain: 'D4: Billing, Pricing, and Support',
      explanation:
        'IAM và cấu trúc cơ bản của Amazon VPC (cũng như CloudFormation, Auto Scaling, Elastic Beanstalk) đều miễn phí—bạn chỉ trả tiền cho tài nguyên chạy bên trong. Shield Advanced, RDS Multi-AZ và Business Support đều tính phí.',
    },
    {
      number: 33,
      type: 'single',
      selectCount: 1,
      prompt:
        'An analytics team wants to run ad-hoc SQL queries directly against petabytes of log files stored in Amazon S3 without loading the data into a traditional database or managing servers. Which AWS service should the team use?',
      options: [
        { id: 'A', text: 'Amazon Redshift' },
        { id: 'B', text: 'Amazon Athena' },
        { id: 'C', text: 'Amazon EMR' },
        { id: 'D', text: 'Amazon RDS' },
      ],
      correctAnswer: ['B'],
      scored: true,
      domain: 'D3: Cloud Technology and Services',
      explanation:
        'Amazon Athena là dịch vụ truy vấn tương tác serverless cho phép chạy câu lệnh SQL trực tiếp trên dữ liệu lưu trong Amazon S3 mà không cần nạp vào kho dữ liệu hay quản lý máy chủ.',
    },
    {
      number: 34,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company wants to centrally manage encryption keys used to encrypt data across Amazon S3, Amazon EBS, and Amazon RDS, and needs detailed audit logs of key usage. Which AWS service should the company use?',
      options: [
        { id: 'A', text: 'AWS Certificate Manager (ACM)' },
        { id: 'B', text: 'AWS Key Management Service (AWS KMS)' },
        { id: 'C', text: 'AWS IAM Identity Center' },
        { id: 'D', text: 'AWS WAF' },
      ],
      correctAnswer: ['B'],
      scored: false,
      domain: 'D2: Security and Compliance',
      explanation:
        'AWS KMS giúp tạo, quản lý tập trung khóa mã hóa tích hợp sẵn với S3, EBS, RDS và ghi log sử dụng khóa qua CloudTrail. ACM dùng để quản lý chứng chỉ SSL/TLS.',
    },
    {
      number: 35,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company wants to reduce its carbon footprint by optimizing resource utilization, choosing managed serverless services where appropriate, and removing unused Amazon EBS volumes. Which AWS Well-Architected Framework pillar directly aligns with these practices?',
      options: [
        { id: 'A', text: 'Performance Efficiency' },
        { id: 'B', text: 'Sustainability' },
        { id: 'C', text: 'Operational Excellence' },
        { id: 'D', text: 'Security' },
      ],
      correctAnswer: ['B'],
      scored: true,
      domain: 'D1: Cloud Concepts',
      explanation:
        'Trụ cột Sustainability tập trung vào việc giảm tác động môi trường của khối lượng công việc cloud thông qua tối ưu hóa hiệu suất sử dụng tài nguyên và loại bỏ tài nguyên nhàn rỗi.',
    },
    {
      number: 36,
      type: 'multiple',
      selectCount: 2,
      prompt:
        'A company uses AWS Organizations to manage multiple AWS accounts. Which TWO capabilities are provided by Service Control Policies (SCPs)? (Choose TWO.)',
      options: [
        { id: 'A', text: 'Define the maximum available permissions for member accounts in an organization' },
        { id: 'B', text: 'Grant IAM permissions directly to IAM users without needing IAM policies' },
        { id: 'C', text: 'Restrict member accounts from launching resources in unauthorized AWS Regions' },
        { id: 'D', text: 'Automatically encrypt all Amazon S3 buckets in the organization' },
        { id: 'E', text: 'Apply restrictions to the AWS Organizations management account' },
      ],
      correctAnswer: ['A', 'C'],
      scored: true,
      domain: 'D2: Security and Compliance',
      explanation:
        'SCP đặt ranh giới quyền tối đa (guardrails) cho các tài khoản thành viên (ví dụ chặn triển khai ở các Region không được phép). SCP không tự cấp quyền (B sai) và không áp dụng lên management account (E sai).',
    },
    {
      number: 37,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company hosts a public-facing web application on multiple Amazon EC2 instances across two Availability Zones. The company needs a managed service that automatically distributes incoming HTTP/HTTPS traffic across healthy instances and routes requests based on URL paths (such as /api and /images). Which service should the company use?',
      options: [
        { id: 'A', text: 'Network Load Balancer' },
        { id: 'B', text: 'Application Load Balancer' },
        { id: 'C', text: 'Amazon Route 53' },
        { id: 'D', text: 'AWS Global Accelerator' },
      ],
      correctAnswer: ['B'],
      scored: true,
      domain: 'D3: Cloud Technology and Services',
      explanation:
        'Application Load Balancer (ALB) hoạt động ở Layer 7 (HTTP/HTTPS), hỗ trợ định tuyến thông minh theo đường dẫn URL (/api, /images) và kiểm tra tình trạng (health check) các EC2 instance.',
    },
    {
      number: 38,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company wants to receive an email alert whenever its actual or forecasted monthly AWS spending exceeds $5,000. Which AWS service should the company configure?',
      options: [
        { id: 'A', text: 'AWS Pricing Calculator' },
        { id: 'B', text: 'AWS Budgets' },
        { id: 'C', text: 'AWS Trusted Advisor' },
        { id: 'D', text: 'AWS Artifact' },
      ],
      correctAnswer: ['B'],
      scored: false,
      domain: 'D4: Billing, Pricing, and Support',
      explanation:
        'AWS Budgets cho phép thiết lập ngân sách chi tiêu hoặc mức sử dụng và gửi cảnh báo qua email/SNS khi chi phí thực tế hoặc dự báo vượt ngưỡng đặt trước.',
    },
    {
      number: 39,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company needs a dedicated, private physical network connection between its on-premises corporate data center and AWS that bypasses the public internet to provide consistent network bandwidth and lower latency. Which AWS service meets this requirement?',
      options: [
        { id: 'A', text: 'AWS Site-to-Site VPN' },
        { id: 'B', text: 'AWS Direct Connect' },
        { id: 'C', text: 'Amazon VPC Peering' },
        { id: 'D', text: 'AWS Client VPN' },
      ],
      correctAnswer: ['B'],
      scored: true,
      domain: 'D3: Cloud Technology and Services',
      explanation:
        'AWS Direct Connect thiết lập kết nối mạng riêng vật lý chuyên dụng từ trung tâm dữ liệu on-premises tới AWS không đi qua internet công cộng, giúp băng thông ổn định và độ trễ thấp. Site-to-Site VPN vẫn đi qua internet công cộng.',
    },
    {
      number: 40,
      type: 'single',
      selectCount: 1,
      prompt:
        "A company is evaluating the Total Cost of Ownership (TCO) of moving from on-premises servers to AWS. Which factor represents a key benefit of AWS's economies of scale?",
      options: [
        { id: 'A', text: 'Customers receive lower pay-as-you-go prices as AWS aggregates usage from hundreds of thousands of customers' },
        { id: 'B', text: 'Customers must sign mandatory 5-year hardware leases to lower unit costs' },
        { id: 'C', text: 'Customers are responsible for purchasing spare servers in bulk' },
        { id: 'D', text: 'AWS eliminates all data transfer charges out to the internet' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D1: Cloud Concepts',
      explanation:
        'Nhờ lợi thế quy mô lớn (massive economies of scale) từ hàng trăm nghìn khách hàng toàn cầu, AWS tối ưu hóa chi phí hạ tầng và chuyển lợi ích này thành giá trả theo mức sử dụng thấp hơn cho khách hàng.',
    },
    {
      number: 41,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company needs to securely store database passwords and API keys and automatically rotate those credentials on a regular schedule without modifying application code. Which AWS service should the company use?',
      options: [
        { id: 'A', text: 'AWS KMS' },
        { id: 'B', text: 'AWS Secrets Manager' },
        { id: 'C', text: 'AWS IAM' },
        { id: 'D', text: 'Amazon S3' },
      ],
      correctAnswer: ['B'],
      scored: true,
      domain: 'D2: Security and Compliance',
      explanation:
        'AWS Secrets Manager chuyên dùng để lưu trữ bí mật (mật khẩu DB, API key) và hỗ trợ xoay vòng mật khẩu tự động (automatic rotation) tích hợp sẵn với RDS, Redshift, DocumentDB.',
    },
    {
      number: 42,
      type: 'single',
      selectCount: 1,
      prompt:
        'A development team wants to monitor CPU utilization, disk I/O, and custom application metrics for its Amazon EC2 instances, and trigger an alarm if CPU usage stays above 85% for 5 minutes. Which AWS service should the team use?',
      options: [
        { id: 'A', text: 'AWS CloudTrail' },
        { id: 'B', text: 'Amazon CloudWatch' },
        { id: 'C', text: 'AWS Config' },
        { id: 'D', text: 'AWS X-Ray' },
      ],
      correctAnswer: ['B'],
      scored: false,
      domain: 'D3: Cloud Technology and Services',
      explanation:
        'Amazon CloudWatch thu thập chỉ số hiệu năng (CPU, RAM, log) và tạo cảnh báo (Alarms). Bẫy thi: CloudWatch = giám sát hiệu năng/log; CloudTrail = nhật ký API; AWS Config = lịch sử thay đổi cấu hình.',
    },
    {
      number: 43,
      type: 'multiple',
      selectCount: 2,
      prompt: 'Which AWS services are categorized as managed relational database services? (Choose TWO.)',
      options: [
        { id: 'A', text: 'Amazon RDS' },
        { id: 'B', text: 'Amazon Aurora' },
        { id: 'C', text: 'Amazon DynamoDB' },
        { id: 'D', text: 'Amazon ElastiCache' },
        { id: 'E', text: 'Amazon Neptune' },
      ],
      correctAnswer: ['A', 'B'],
      scored: true,
      domain: 'D3: Cloud Technology and Services',
      explanation:
        'Amazon RDS và Amazon Aurora là hai dịch vụ cơ sở dữ liệu quan hệ (SQL/relational) được quản lý. DynamoDB là NoSQL key-value, ElastiCache là in-memory cache, còn Neptune là graph database.',
    },
    {
      number: 44,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company wants to track AWS spending separately for its Marketing, Finance, and Engineering departments across shared AWS accounts so it can perform accurate internal chargebacks. What should the company implement?',
      options: [
        { id: 'A', text: 'AWS CloudTrail trails for each department' },
        { id: 'B', text: 'Cost allocation tags activated in the AWS Billing and Cost Management console' },
        { id: 'C', text: 'Separate Amazon VPCs for each department' },
        { id: 'D', text: 'AWS Trusted Advisor performance checks' },
      ],
      correctAnswer: ['B'],
      scored: true,
      domain: 'D4: Billing, Pricing, and Support',
      explanation:
        'Cost allocation tags (thẻ phân bổ chi phí) cho phép gắn nhãn tài nguyên theo phòng ban hoặc dự án và kích hoạt trong Billing Console để tách báo cáo chi phí nội bộ chính xác.',
    },
    {
      number: 45,
      type: 'single',
      selectCount: 1,
      prompt:
        'A startup is building a new mobile backend and wants to minimize the operational effort of managing servers, operating system patches, and database backups. Which cloud computing concept is the startup leveraging by choosing AWS Lambda and Amazon DynamoDB?',
      options: [
        { id: 'A', text: 'Infrastructure as a Service (IaaS)' },
        { id: 'B', text: 'Serverless architecture' },
        { id: 'C', text: 'Bare-metal hosting' },
        { id: 'D', text: 'On-premises colocation' },
      ],
      correctAnswer: ['B'],
      scored: true,
      domain: 'D1: Cloud Concepts',
      explanation:
        'AWS Lambda và Amazon DynamoDB là các dịch vụ serverless giúp doanh nghiệp không cần quản trị máy chủ, vá hệ điều hành hay cấu hình mở rộng thủ công.',
    },
    {
      number: 46,
      type: 'single',
      selectCount: 1,
      prompt:
        'A compliance officer wants to continuously record configuration changes to AWS resources—such as when an Amazon S3 bucket policy is modified or a security group rule is opened—and evaluate whether those configurations comply with corporate rules. Which AWS service should the officer use?',
      options: [
        { id: 'A', text: 'AWS Config' },
        { id: 'B', text: 'Amazon CloudWatch Logs' },
        { id: 'C', text: 'AWS Trusted Advisor' },
        { id: 'D', text: 'Amazon Inspector' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D2: Security and Compliance',
      explanation:
        'AWS Config ghi lại liên tục lịch sử thay đổi cấu hình tài nguyên AWS và tự động kiểm tra tuân thủ theo các quy tắc (Config Rules) định sẵn.',
    },
    {
      number: 47,
      type: 'single',
      selectCount: 1,
      prompt:
        'Which AWS Well-Architected Framework pillar focuses on the ability to run systems to deliver business value and continually improve supporting processes and procedures?',
      options: [
        { id: 'A', text: 'Reliability' },
        { id: 'B', text: 'Operational Excellence' },
        { id: 'C', text: 'Performance Efficiency' },
        { id: 'D', text: 'Cost Optimization' },
      ],
      correctAnswer: ['B'],
      scored: false,
      domain: 'D1: Cloud Concepts',
      explanation:
        'Trụ cột Operational Excellence tập trung vào việc vận hành hệ thống hiệu quả để tạo giá trị kinh doanh và liên tục cải tiến quy trình vận hành (như tự động hóa runbook, thực hiện thay đổi nhỏ có thể đảo ngược).',
    },
    {
      number: 48,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company runs a high-traffic web application that queries an Amazon RDS database for frequently requested product catalog data. Database read latency is increasing. Which AWS service can the company deploy in front of RDS to cache frequently accessed data in memory for sub-millisecond read latency?',
      options: [
        { id: 'A', text: 'Amazon Redshift' },
        { id: 'B', text: 'Amazon ElastiCache' },
        { id: 'C', text: 'Amazon S3 Glacier' },
        { id: 'D', text: 'Amazon Kinesis Data Firehose' },
      ],
      correctAnswer: ['B'],
      scored: true,
      domain: 'D3: Cloud Technology and Services',
      explanation:
        'Amazon ElastiCache (hỗ trợ Redis/Valkey và Memcached) lưu cache dữ liệu truy cập thường xuyên trong bộ nhớ RAM giúp giảm tải cho RDS và đạt độ trễ dưới một mili-giây.',
    },
    {
      number: 49,
      type: 'multiple',
      selectCount: 2,
      prompt: 'Which of the following data transfer scenarios on AWS are generally FREE of charge? (Choose TWO.)',
      options: [
        { id: 'A', text: 'Inbound data transfer from the internet into AWS' },
        { id: 'B', text: 'Outbound data transfer from Amazon EC2 to the public internet' },
        { id: 'C', text: 'Data transfer between Amazon EC2 and Amazon S3 within the same AWS Region' },
        { id: 'D', text: 'Data transfer between two different AWS Regions' },
        { id: 'E', text: 'Data transfer across Availability Zones using public IP addresses' },
      ],
      correctAnswer: ['A', 'C'],
      scored: true,
      domain: 'D4: Billing, Pricing, and Support',
      explanation:
        'Dữ liệu truyền vào AWS từ internet (Inbound) và dữ liệu truyền giữa EC2 với S3 trong cùng một Region thường được miễn phí. Dữ liệu ra internet (Outbound) và truyền liên Region đều tính phí.',
    },
    {
      number: 50,
      type: 'single',
      selectCount: 1,
      prompt:
        'Under the AWS Shared Responsibility Model, which security control is considered a "Shared Control" that applies to both the infrastructure layer (managed by AWS) and the customer layer (managed by the customer)?',
      options: [
        { id: 'A', text: 'Physical security of AWS data centers' },
        { id: 'B', text: 'Client-side data encryption' },
        { id: 'C', text: 'Patch management' },
        { id: 'D', text: 'Disposal of decommissioned storage disks' },
      ],
      correctAnswer: ['C'],
      scored: true,
      domain: 'D2: Security and Compliance',
      explanation:
        'Patch management (quản lý bản vá), Configuration management và Awareness & Training là các Shared Controls: AWS vá lớp hạ tầng vật lý/dịch vụ quản lý, còn khách hàng vá hệ điều hành khách và ứng dụng của mình.',
    },
    {
      number: 51,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company wants to provide its remote employees with managed, cloud-based Windows and Linux virtual desktops that can be accessed from laptops and tablets without storing sensitive corporate data on local devices. Which AWS service meets this need?',
      options: [
        { id: 'A', text: 'Amazon WorkSpaces' },
        { id: 'B', text: 'Amazon Connect' },
        { id: 'C', text: 'Amazon AppFlow' },
        { id: 'D', text: 'AWS Amplify' },
      ],
      correctAnswer: ['A'],
      scored: false,
      domain: 'D3: Cloud Technology and Services',
      explanation:
        'Amazon WorkSpaces là dịch vụ máy tính để bàn ảo được quản lý (VDI/DaaS) cho phép nhân viên truy cập môi trường Windows/Linux từ xa mà không lưu dữ liệu lên thiết bị cá nhân.',
    },
    {
      number: 52,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company has a strict legal requirement that all customer medical records must be stored exclusively inside Germany. Which AWS Global Infrastructure concept should the company evaluate first when choosing where to deploy its workloads?',
      options: [
        { id: 'A', text: 'Edge Locations' },
        { id: 'B', text: 'AWS Regions' },
        { id: 'C', text: 'Regional Edge Caches' },
        { id: 'D', text: 'Amazon CloudFront distributions' },
      ],
      correctAnswer: ['B'],
      scored: true,
      domain: 'D1: Cloud Concepts',
      explanation:
        'Dữ liệu lưu trong một AWS Region (ví dụ eu-central-1 tại Frankfurt, Đức) sẽ không bao giờ bị AWS tự ý sao chép ra khỏi Region đó trừ khi khách hàng cấu hình. Do đó, tuân thủ cư trú dữ liệu (data residency) là tiêu chí hàng đầu khi chọn AWS Region.',
    },
    {
      number: 53,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company wants to run a fault-tolerant, stateless video-rendering workload that can be interrupted at any time and resumed later. The company wants to minimize its Amazon EC2 compute bill by up to 90% compared to On-Demand pricing. Which EC2 purchasing option should the company choose?',
      options: [
        { id: 'A', text: 'Dedicated Hosts' },
        { id: 'B', text: 'Spot Instances' },
        { id: 'C', text: 'Convertible Reserved Instances' },
        { id: 'D', text: 'On-Demand Capacity Reservations' },
      ],
      correctAnswer: ['B'],
      scored: true,
      domain: 'D3: Cloud Technology and Services',
      explanation:
        'Amazon EC2 Spot Instances tận dụng năng lực tính toán dư thừa của AWS với mức giảm giá tới 90% so với On-Demand, lý tưởng cho workload chịu lỗi và chấp nhận bị gián đoạn như render video hoặc batch processing.',
    },
    {
      number: 54,
      type: 'multiple',
      selectCount: 2,
      prompt:
        'Which AWS security principles follow the Principle of Least Privilege in AWS Identity and Access Management (IAM)? (Choose TWO.)',
      options: [
        { id: 'A', text: 'Grant users only the exact permissions required to perform their job duties' },
        { id: 'B', text: 'Assign AdministratorAccess to all developers during initial testing' },
        { id: 'C', text: 'Use IAM groups to assign permissions to users with similar job roles rather than attaching policies to individual users' },
        { id: 'D', text: 'Share a single IAM user account among members of the same team' },
        { id: 'E', text: 'Disable password rotation policies to prevent user lockouts' },
      ],
      correctAnswer: ['A', 'C'],
      scored: true,
      domain: 'D2: Security and Compliance',
      explanation:
        'Nguyên tắc đặc quyền tối thiểu (Least Privilege) yêu cầu chỉ cấp đúng quyền cần thiết cho công việc (A) và nên quản lý quyền thông qua IAM Groups thay vì gắn rời rạc từng user hoặc dùng chung tài khoản (C).',
    },
    {
      number: 55,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company needs to provision, manage, and automatically renew public SSL/TLS certificates for its websites hosted on Amazon CloudFront and Application Load Balancers. Which AWS service provides this capability at no extra cost for public certificates?',
      options: [
        { id: 'A', text: 'AWS KMS' },
        { id: 'B', text: 'AWS Certificate Manager (ACM)' },
        { id: 'C', text: 'AWS CloudHSM' },
        { id: 'D', text: 'AWS Secrets Manager' },
      ],
      correctAnswer: ['B'],
      scored: false,
      domain: 'D2: Security and Compliance',
      explanation:
        'AWS Certificate Manager (ACM) cung cấp, quản lý và tự động gia hạn chứng chỉ SSL/TLS công khai miễn phí khi sử dụng cùng CloudFront, ALB và API Gateway.',
    },
    {
      number: 56,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company wants to host a static marketing website consisting of HTML, CSS, JavaScript, and images with high durability and minimal operational overhead. Which AWS service can host this static website directly without provisioning web servers?',
      options: [
        { id: 'A', text: 'Amazon EC2' },
        { id: 'B', text: 'Amazon S3' },
        { id: 'C', text: 'Amazon EFS' },
        { id: 'D', text: 'Amazon RDS' },
      ],
      correctAnswer: ['B'],
      scored: true,
      domain: 'D3: Cloud Technology and Services',
      explanation:
        'Amazon S3 hỗ trợ tính năng Static Website Hosting cho phép lưu trữ và phục vụ trực tiếp HTML/CSS/JS với độ bền 99.999999999% (11 số 9) mà không cần vận hành máy chủ web.',
    },
    {
      number: 57,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company is building an application that must automatically add more Amazon EC2 instances during peak business hours and terminate unneeded instances at night to match demand. Which cloud computing characteristic does this describe?',
      options: [
        { id: 'A', text: 'Durability' },
        { id: 'B', text: 'Elasticity' },
        { id: 'C', text: 'Latency' },
        { id: 'D', text: 'Fault isolation' },
      ],
      correctAnswer: ['B'],
      scored: true,
      domain: 'D1: Cloud Concepts',
      explanation:
        'Elasticity (tính co giãn) là khả năng tự động mở rộng (scale out) khi nhu cầu tăng và thu hẹp (scale in) khi nhu cầu giảm để chỉ trả tiền cho tài nguyên thực sự cần dùng.',
    },
    {
      number: 58,
      type: 'single',
      selectCount: 1,
      prompt:
        'A security operations team wants a single, centralized dashboard that aggregates, organizes, and prioritizes security findings from Amazon GuardDuty, Amazon Inspector, Amazon Macie, and AWS Firewall Manager across multiple AWS accounts. Which service should the team enable?',
      options: [
        { id: 'A', text: 'AWS Security Hub' },
        { id: 'B', text: 'AWS CloudTrail' },
        { id: 'C', text: 'AWS Config' },
        { id: 'D', text: 'AWS Shield' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D2: Security and Compliance',
      explanation:
        'AWS Security Hub tổng hợp, chuẩn hóa và xếp hạng ưu tiên các phát hiện bảo mật từ GuardDuty, Inspector, Macie và các công cụ đối tác về một bảng điều khiển duy nhất.',
    },
    {
      number: 59,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company wants to register a new domain name (example.com) and route user traffic to its web application hosted on AWS using latency-based routing policies. Which AWS service provides both domain registration and highly available DNS routing?',
      options: [
        { id: 'A', text: 'Amazon CloudFront' },
        { id: 'B', text: 'Amazon Route 53' },
        { id: 'C', text: 'Amazon VPC' },
        { id: 'D', text: 'AWS Direct Connect' },
      ],
      correctAnswer: ['B'],
      scored: false,
      domain: 'D3: Cloud Technology and Services',
      explanation:
        'Amazon Route 53 là dịch vụ DNS đám mây độ sẵn sàng cao (SLA 100%) hỗ trợ đăng ký tên miền, kiểm tra sức khỏe (health check) và định tuyến theo độ trễ (latency-based routing).',
    },
    {
      number: 60,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company needs a cloud-based contact center service that enables customer service agents to handle inbound and outbound voice calls and chat sessions at scale, paying only for actual usage. Which AWS service meets this requirement?',
      options: [
        { id: 'A', text: 'Amazon SES' },
        { id: 'B', text: 'Amazon Connect' },
        { id: 'C', text: 'Amazon Pinpoint' },
        { id: 'D', text: 'Amazon SNS' },
      ],
      correctAnswer: ['B'],
      scored: true,
      domain: 'D3: Cloud Technology and Services',
      explanation:
        'Amazon Connect là dịch vụ tổng đài chăm sóc khách hàng đa kênh (thoại và chat) trên nền tảng đám mây theo mô hình trả tiền theo mức sử dụng.',
    },
    {
      number: 61,
      type: 'multiple',
      selectCount: 2,
      prompt:
        'Which benefits are gained when a company uses AWS Managed Services such as Amazon RDS instead of self-managing a database on Amazon EC2? (Choose TWO.)',
      options: [
        { id: 'A', text: 'AWS handles automated database software patching and backups' },
        { id: 'B', text: "AWS automatically optimizes the customer's SQL queries and application schema" },
        { id: 'C', text: 'AWS manages the underlying operating system and hardware maintenance' },
        { id: 'D', text: 'The customer no longer needs to control database user access or encryption settings' },
        { id: 'E', text: 'The customer gains SSH root access to the underlying database host OS' },
      ],
      correctAnswer: ['A', 'C'],
      scored: true,
      domain: 'D1: Cloud Concepts',
      explanation:
        'Với dịch vụ quản lý như Amazon RDS, AWS đảm nhận bảo trì phần cứng, vá hệ điều hành, vá phần mềm DB và sao lưu tự động (A, C). Khách hàng vẫn phải tự tối ưu truy vấn/schema (B sai) và quản lý quyền truy cập dữ liệu (D sai).',
    },
    {
      number: 62,
      type: 'single',
      selectCount: 1,
      prompt:
        'An AWS customer on the Basic Support plan wants real-time guidance to inspect their AWS environment for common best practices across cost optimization, performance, security, fault tolerance, and service quotas. Which AWS service provides these automated checks?',
      options: [
        { id: 'A', text: 'AWS Trusted Advisor' },
        { id: 'B', text: 'AWS Compute Optimizer' },
        { id: 'C', text: 'AWS Well-Architected Tool' },
        { id: 'D', text: 'AWS Health Dashboard' },
      ],
      correctAnswer: ['A'],
      scored: false,
      domain: 'D4: Billing, Pricing, and Support',
      explanation:
        'AWS Trusted Advisor tự động kiểm tra tài khoản AWS theo 5 nhóm khuyến nghị (Cost Optimization, Performance, Security, Fault Tolerance, Service Limits). Gói Basic nhận được các kiểm tra cốt lõi, còn Business/Enterprise mở khóa toàn bộ kiểm tra.',
    },
    {
      number: 63,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company wants to protect its public-facing web applications against distributed denial-of-service (DDoS) attacks at Layers 3 and 4 automatically at no additional cost. Which AWS service provides this baseline protection by default for all AWS customers?',
      options: [
        { id: 'A', text: 'AWS Shield Standard' },
        { id: 'B', text: 'AWS Shield Advanced' },
        { id: 'C', text: 'AWS WAF' },
        { id: 'D', text: 'AWS Network Firewall' },
      ],
      correctAnswer: ['A'],
      scored: true,
      domain: 'D2: Security and Compliance',
      explanation:
        'AWS Shield Standard được kích hoạt tự động và miễn phí cho mọi khách hàng AWS để chống các cuộc tấn công DDoS phổ biến ở Layer 3 và Layer 4. Shield Advanced là gói trả phí có thêm đội ứng cứu SRT và bảo vệ chi phí mở rộng.',
    },
    {
      number: 64,
      type: 'single',
      selectCount: 1,
      prompt:
        'A company needs a petabyte-scale cloud data warehouse service to run complex online analytical processing (OLAP) queries and business intelligence dashboards across historical sales data. Which AWS service should the company choose?',
      options: [
        { id: 'A', text: 'Amazon DynamoDB' },
        { id: 'B', text: 'Amazon Redshift' },
        { id: 'C', text: 'Amazon Aurora' },
        { id: 'D', text: 'Amazon DocumentDB' },
      ],
      correctAnswer: ['B'],
      scored: true,
      domain: 'D3: Cloud Technology and Services',
      explanation:
        'Amazon Redshift là kho dữ liệu đám mây (data warehouse) quy mô petabyte tối ưu cho phân tích OLAP và báo cáo BI. Aurora dùng cho giao dịch OLTP, còn DynamoDB/DocumentDB là cơ sở dữ liệu NoSQL.',
    },
    {
      number: 65,
      type: 'single',
      selectCount: 1,
      prompt:
        'A software developer wants to deploy a Node.js web application to AWS quickly by uploading only the application code, letting AWS automatically handle capacity provisioning, load balancing, auto scaling, and health monitoring while retaining access to the underlying EC2 resources if needed. Which AWS service should the developer use?',
      options: [
        { id: 'A', text: 'AWS Elastic Beanstalk' },
        { id: 'B', text: 'AWS CloudFormation' },
        { id: 'C', text: 'AWS OpsWorks' },
        { id: 'D', text: 'AWS CodeCommit' },
      ],
      correctAnswer: ['A'],
      scored: false,
      domain: 'D3: Cloud Technology and Services',
      explanation:
        'AWS Elastic Beanstalk (PaaS) cho phép lập trình viên chỉ cần tải mã nguồn lên, dịch vụ sẽ tự động cấp phát EC2, cân bằng tải và Auto Scaling nhưng vẫn cho phép tùy chỉnh hạ tầng bên dưới khi cần.',
    },
  ],
};
