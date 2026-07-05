import { JobRequirement, CandidateResume } from '../types';

export const SAMPLE_JOBS: JobRequirement[] = [
  {
    id: 'react-lead',
    title: 'Lead React Developer',
    department: 'Engineering - Frontend',
    description: 'We are seeking a Lead React Developer to join our core product team. You will be responsible for spearheading the architecture of our user interfaces, optimizing client-side performance, mentoring junior engineers, and driving the adoption of modern React state management paradigms. You will collaborate closely with UI/UX designers and product managers to deliver a seamless customer experience.',
    mustHaveSkills: ['React 18+', 'TypeScript', 'Tailwind CSS', 'Redux Toolkit / Zustand', 'State Management'],
    niceToHaveSkills: ['Next.js', 'Framer Motion', 'Web Accessibility (WCAG)', 'Jest / React Testing Library'],
    minExperience: 5,
    education: "Bachelor's Degree in Computer Science or equivalent"
  },
  {
    id: 'ai-engineer',
    title: 'Full-Stack AI Engineer',
    department: 'Engineering - AI & Search',
    description: 'Join our innovative R&D team as a Full-Stack AI Engineer. In this role, you will bridge the gap between machine learning capabilities and robust production web apps. You will design and deploy server-side API endpoints that proxy LLM providers like Gemini, optimize context-window caching, build responsive chat/dashboard widgets, and establish secure streaming data connections.',
    mustHaveSkills: ['Node.js / Express', 'Python (FastAPI / Flask)', 'LLM integration (Gemini / OpenAI)', 'SQL / NoSQL Databases', 'API Design'],
    niceToHaveSkills: ['React', 'Vector Databases (Chroma / Pinecone)', 'Docker', 'Google Cloud Platform (GCP)'],
    minExperience: 3,
    education: "Bachelor's or Master's Degree in CS, AI, or equivalent"
  }
];

export const SAMPLE_CANDIDATES: CandidateResume[] = [
  {
    id: 'alice-vance',
    name: 'Alice Vance',
    email: 'alice.vance@techdev.io',
    phone: '+1 (555) 019-2834',
    textContent: `ALICE VANCE
San Francisco, CA | +1 (555) 019-2834 | alice.vance@techdev.io | github.com/alicev-dev

PROFESSIONAL SUMMARY
Highly accomplished Frontend Software Engineer with over 6 years of experience specializing in building responsive, high-performance web applications using React, TypeScript, and modern ecosystem tools. Proven track record of spearheading front-end architectures, reducing page load times by up to 40%, and mentoring junior developers. Expert in fluid animation, strict state management, and accessible component libraries.

EXPERIENCE

Lead Frontend Engineer | TechCorp Inc.
Jan 2022 – Present
- Architected the core React 18 dashboard utilizing Zustand for lightweight global state management and Tailwind CSS for responsive, pixel-perfect styling.
- Led a team of 4 frontend engineers to rebuild a legacy billing application into TypeScript, resulting in 90% fewer runtime errors.
- Integrated Framer Motion and layout transitions to create highly interactive bento-grid interfaces and analytics screens.
- Oversaw WCAG AA accessibility compliance across all customer-facing web applications.

Senior Frontend Developer | DevLaunch Studio
Aug 2019 – Dec 2021
- Developed complex SPA dashboards using React, Redux Toolkit, and styled-components.
- Optimized bundle sizes using code-splitting, tree shaking, and Vite configuration, decreasing final build size by 35%.
- Implemented robust unit and integration testing suite using Jest and React Testing Library, increasing test coverage from 20% to 85%.
- Collaborated with product owners to implement real-time collaborative whiteboards using WebSockets.

EDUCATION
Bachelor of Science in Computer Science
University of California, Berkeley (Graduated 2019)

SKILLS & CERTIFICATIONS
- Languages & Frameworks: React, TypeScript, JavaScript (ES6+), HTML5, CSS3, Sass.
- Libraries & Tools: Redux Toolkit, Zustand, Tailwind CSS, Framer Motion, Axios, React Router, Vite, Webpack, npm/pnpm.
- Testing & DevOps: Jest, React Testing Library, Cypress, Git, Docker, CI/CD pipelines.
- Certifications: AWS Certified Cloud Practitioner (2022)`,
    fileName: 'Alice_Vance_Resume_2026.pdf',
    status: 'unscreened',
    uploadedAt: new Date(Date.now() - 3600000 * 24).toISOString() // 1 day ago
  },
  {
    id: 'bob-martinez',
    name: 'Bob Martinez',
    email: 'bob.martinez.dev@gmail.com',
    phone: '+1 (555) 014-9988',
    textContent: `BOB MARTINEZ
Seattle, WA | +1 (555) 014-9988 | bob.martinez.dev@gmail.com | linkedin.com/in/bobm-dev

SUMMARY
Versatile Full-Stack Developer with 4+ years of professional experience designing, building, and deploying AI-augmented cloud applications. Strong expertise in building backend service APIs using Python (FastAPI, Flask) and Node.js (Express), integrated with modern LLMs and vector search engines. Passionate about creating seamless user experiences by connecting powerful models to performant client-side UI.

EXPERIENCE

Full-Stack AI Developer | Intelligent Systems Lab
Mar 2023 – Present
- Designed and built scalable API gateways using Python with FastAPI, implementing request rate limiting, JWT authentication, and structured JSON validation.
- Successfully integrated Gemini Pro and Flash models for semantic document parsing, RAG (Retrieval-Augmented Generation), and automated summarization.
- Configured ChromaDB vector stores for embedding-based semantic search, improving document retrieve-relevance by 50%.
- Created a real-time responsive chat widget in React, styled with Tailwind CSS, establishing stable WebSocket connections to stream AI token responses.

Backend Engineer | CloudNative Solutions
Sep 2021 – Feb 2023
- Developed microservices in Node.js and Express to process heavy financial transactions, interfacing with PostgreSQL databases.
- Deployed Docker containers to Google Cloud Run, configuring automated CD pipelines via GitHub Actions.
- Optimized slow SQL query operations, reducing median database request latency by 120ms.
- Built internal administration dashboards using Python and Flask.

EDUCATION
Bachelor of Science in Software Engineering
University of Washington (Graduated 2021)

TECHNICAL SKILLS
- Backend: Python (FastAPI, Flask, Django), Node.js (Express, NestJS).
- AI & LLMs: Google GenAI SDK, OpenAI API, LangChain, ChromaDB, HuggingFace embeddings.
- Frontend: React, JavaScript (ES6), HTML/CSS, Tailwind CSS.
- Databases & Cloud: PostgreSQL, MongoDB, Redis, Docker, GCP (Cloud Run, Cloud SQL), AWS.
`,
    fileName: 'Bob_Martinez_CV.txt',
    status: 'unscreened',
    uploadedAt: new Date(Date.now() - 3600000 * 12).toISOString() // 12 hours ago
  },
  {
    id: 'charlie-kim',
    name: 'Charlie Kim',
    email: 'charlie.kim.cs@outlook.com',
    phone: '+1 (555) 012-7744',
    textContent: `CHARLIE KIM
Boston, MA | charlie.kim.cs@outlook.com | +1 (555) 012-7744

OBJECTIVE
Passionate and motivated recent Computer Science graduate seeking an entry-level Junior Frontend Developer position. Eager to apply academic learning, knowledge of modern HTML, CSS, JavaScript, and basic React skills to build user-friendly web interfaces and grow alongside an experienced development team.

EDUCATION
B.S. in Computer Science
Boston University (Graduated May 2025)
GPA: 3.6/4.0
Relevant Coursework: Web Application Development, Software Engineering, Data Structures, Database Management.

PROJECTS

Personal Budget Tracker (React SPA)
- Built a client-side personal finance manager using React and local storage.
- Implemented state handling for adding/removing expenses and styled the interface with pure CSS.
- Deployed the application to GitHub Pages.

Weather Forecast App (HTML/CSS/JS)
- Designed a single-page weather application that fetches data from a public REST API.
- Leveraged vanilla JavaScript to parse JSON and dynamically manipulate the DOM.

EXPERIENCE

IT Helpdesk Assistant (Part-Time) | Boston University IT Dept
Sep 2023 – May 2025
- Resolved technical issues for students and faculty regarding software setup, network access, and printer configurations.
- Documented over 200 service tickets, maintaining a 96% customer satisfaction rate.

TECHNICAL SKILLS
- Programming: JavaScript, Python, Java, HTML5, CSS3, SQL.
- Libraries & Frameworks: React, Bootstrap.
- Version Control & Tools: Git, GitHub, VS Code, Figma.`,
    fileName: 'Charlie_Kim_Grad_Resume.txt',
    status: 'unscreened',
    uploadedAt: new Date(Date.now() - 3600000 * 6).toISOString() // 6 hours ago
  },
  {
    id: 'diana-prince',
    name: 'Diana Prince',
    email: 'diana.prince@ambassador.co',
    phone: '+1 (555) 017-3030',
    textContent: `DIANA PRINCE
Los Angeles, CA | diana.prince@ambassador.co | +1 (555) 017-3030

SUMMARY
Senior Software Engineer with 8 years of cross-functional experience in full-stack web architectures, product management, and systems engineering. Fluent in multiple languages and frameworks, with extensive experience leading cross-discipline engineering initiatives. A strong generalist who excels at problem-solving, product scoping, and API integration.

EXPERIENCE

Senior Product Engineer | Nexus Enterprise
Feb 2021 – Present
- Lead development of public APIs and webhook architectures, serving over 50,000 monthly integrations.
- Oversee migrations of monolithic architectures into serverless microservices on AWS (Lambda, API Gateway).
- Manage full-stack features utilizing Node.js, Angular, and PostgreSQL.
- Conduct regular code reviews, aligning engineering outputs with product design specifications.

Full-Stack Developer | Innovate Web Corp
Jul 2018 – Jan 2021
- Developed interactive web portals using Vue.js on the frontend and Django (Python) on the backend.
- Created data pipelines to ingest, clean, and store geographic map data for delivery.
- Set up automated Docker container deployments to AWS ECS.

Senior QA Analyst & Developer | TechShield Security
Jun 2016 – Jun 2018
- Built automated end-to-end integration test suites using Selenium and Python.
- Maintained legacy PHP portals, fixing critical security exploits.

EDUCATION
Bachelor of Arts in Classical Studies (Minor in Computer Science)
Georgetown University (Graduated 2016)

TECHNICAL SKILLS
- Languages: Python, JavaScript, Java, SQL, PHP.
- Frameworks: Django, Express, Angular, Vue.js.
- Cloud & Infrastructure: AWS (S3, Lambda, RDS), Docker, Jenkins.
- Databases: PostgreSQL, MySQL, Redis.`,
    fileName: 'Diana_Prince_Resume.pdf',
    status: 'unscreened',
    uploadedAt: new Date(Date.now() - 3600000 * 3).toISOString() // 3 hours ago
  }
];
