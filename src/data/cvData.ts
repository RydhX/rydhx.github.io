export type ExperienceDomain = 'GIS & TECH' | 'DESIGN' | 'OPS & ENG';

export interface CvSocialLink {
  label: string;
  handle: string;
  href: string;
}

export interface CvProfile {
  name: string;
  headline: string;
  location: string;
  email: string;
  avatarUrl: string;
  pdfUrl: string;
  degreeBadge: string;
  disciplineBadge: string;
  summary: string;
  socials: CvSocialLink[];
  stats: {
    value: string;
    label: string;
  }[];
}

export interface CvExperience {
  id: string;
  organization: string;
  role: string;
  unit?: string;
  period: string;
  location: string;
  domain: ExperienceDomain;
  bullets: string[];
}

export interface CvEducation {
  id: string;
  institution: string;
  degree: string;
  period: string;
  location: string;
  badge: string;
  summary: string;
}

export interface CvProject {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  period: string;
  tags: string[];
  bullets: string[];
}

export interface CvPublication {
  title: string;
  citation: string;
  doi: string;
  url: string;
  platform: string;
}

export interface CvSkillGroup {
  code: string;
  category: string;
  skills: string[];
}

export interface CvLanguage {
  name: string;
  tier: string;
  note: string;
}

export interface CvCertificate {
  id: string;
  title: string;
  issuer: string;
  credentialId: string;
  period: string;
}

export interface CvCourse {
  id: string;
  title: string;
  provider: string;
  period: string;
  location: string;
  summary: string;
}

export interface CvOrganization {
  id: string;
  organization: string;
  role: string;
  period: string;
  location: string;
  bullets: string[];
}

const BASE = import.meta.env.BASE_URL;

export const CV_PROFILE: CvProfile = {
  name: 'Ridho Alif Utama',
  headline: 'Geostatistician | Graphic Designer | GIS Enthusiast',
  location: 'Jakarta / Yogyakarta, Indonesia',
  email: 'info@rydhx.art',
  avatarUrl: `${BASE}favicon.png`,
  pdfUrl: `${BASE}assets/CV-Ridho-Alif-Utama.pdf`,
  degreeBadge: 'UGM S.Tr.Geo',
  disciplineBadge: 'Kukkiwon 1st Dan Taekwondo Black Belt',
  summary:
    'A Graphic Designer and aspiring GIS Analyst with an academic background in Geography and Mapping at Universitas Gadjah Mada (UGM). Combining visual design, cartography, and geospatial analysis to transform complex data into clear, engaging, and meaningful visual insights. Key interests include spatial data visualization, map design, and the application of GIS to real-world challenges. Proficient in Adobe Photoshop and visual communication, with a strong interest in exploring new technologies and developing creative, data-driven solutions. Beyond spatial analytics, I build discipline through my Kukkiwon 1st Dan Taekwondo Black Belt, while staying grounded as an avid cat lover.',
  socials: [
    {
      label: 'GITHUB',
      handle: 'github.com/RydhX',
      href: 'https://github.com/RydhX',
    },
    {
      label: 'LINKEDIN',
      handle: 'in/ridhoalifutama',
      href: 'https://www.linkedin.com/in/ridhoalifutama',
    },
    {
      label: 'INSTAGRAM',
      handle: '@rydhx',
      href: 'https://www.instagram.com/rydhx',
    },
  ],
  stats: [
    { value: '11', label: 'ROLES' },
    { value: '08', label: 'CERTS' },
    { value: '06', label: 'ORGS' },
    { value: 'S.TR.GEO', label: 'UGM GIS' },
  ],
};

export const CV_EXPERIENCES: CvExperience[] = [
  {
    id: 'exp-01',
    organization: 'PT. Industri Telekomunikasi Indonesia (INTI Group)',
    role: 'Internship General Affair & QHSE',
    period: 'Oct 2026 – Dec 2026',
    location: 'Bandung, West Java',
    domain: 'GIS & TECH',
    bullets: [
      'Developed a WebGIS-based asset and tenant management platform featuring interactive floor plan maps to optimize corporate facility and rooftop tenant space utilization.',
      'Streamlined General Affairs operations by integrating Role-Based Access Control (RBAC) and automated client invoice generation into the facility management workflow.',
      'Supported Quality, Health, Safety, and Environment (QHSE) compliance by mapping safety zones and assisting with facility audits across the corporate premises.',
    ],
  },
  {
    id: 'exp-02',
    organization: 'Ministry of National Development Planning / Bappenas RI',
    role: 'Internship GIS Analyst',
    unit: 'Direktorat TRP3B',
    period: 'Jan 2026 – Feb 2026',
    location: 'Jakarta, Indonesia',
    domain: 'GIS & TECH',
    bullets: [
      'Analyzed spatial data to support regional planning and infrastructure development projects.',
      'Utilized ArcGIS Engine and spatial analysis tools to model geographic trends and impact assessments.',
      'Collaborated with multidisciplinary teams to produce spatial intelligence for policy planning.',
    ],
  },
  {
    id: 'exp-03',
    organization: 'PT. Kimia Farma Tbk',
    role: 'Project Quantity Surveyor',
    unit: 'WH1 KAEF',
    period: 'Oct 2025 – Dec 2025',
    location: 'Jakarta, Indonesia',
    domain: 'OPS & ENG',
    bullets: [
      'Managed Bill of Quantities (BOQ) and executed material take-offs from technical engineering drawings.',
      'Monitored project expenditures to ensure alignment with financial and budgetary constraints.',
      'Assisted the project management team with detailed cost estimations and financial analysis.',
    ],
  },
  {
    id: 'exp-04',
    organization: 'PT. Siloam Internationals Hospitals Tbk.',
    role: 'Project Base Contract Graphic Designer',
    period: 'Mar 2025 – May 2025',
    location: 'Sleman, Yogyakarta, Indonesia',
    domain: 'DESIGN',
    bullets: [
      'Concept Development: Developed a comprehensive design concept focused on creating a therapeutic environment.',
      "Collaborated closely with Siloam's management and the hospital's project team.",
      'Designed and prepared detailed digital mockups and final artwork for large-scale wall mural.',
    ],
  },
  {
    id: 'exp-05',
    organization: 'PT Adhi Karya (Persero) Tbk.',
    role: 'Procurement Assistant',
    unit: 'Pandansimo Bridge',
    period: 'Nov 2024 – May 2025',
    location: 'Bantul, Yogyakarta, Indonesia',
    domain: 'OPS & ENG',
    bullets: [
      'Audited procurement workflows and monitored supply chain efficiency for large-scale bridge construction.',
      'Liaised between technical engineering teams and vendors to guarantee material compliance.',
      'Optimized acquisition processes to meet cost constraints and project timelines.',
    ],
  },
  {
    id: 'exp-06',
    organization: 'Ikatan Surveyor Indonesia',
    role: 'Project based Graphic Designer',
    period: 'Jun 2024 – Nov 2024',
    location: 'Yogyakarta, Indonesia',
    domain: 'DESIGN',
    bullets: [
      'Designed comprehensive visual identity, promotional materials, and web assets for the Annual Scientific Forum 2024.',
      'Created high-quality physical mockups and event branding elements in Yogyakarta.',
    ],
  },
  {
    id: 'exp-07',
    organization: 'Liberte Custom Apparel & Clo',
    role: 'Graphic Designer',
    period: 'Jul 2022 – Jul 2023',
    location: 'Bekasi, West Java',
    domain: 'DESIGN',
    bullets: [
      'Developed visual design concepts for custom jerseys aligned with client and team identities.',
      'Worked closely with the design team to ensure final products met high visual and functional quality standards.',
      'Led the design team in the conceptualization and execution of innovative jersey designs.',
    ],
  },
  {
    id: 'exp-08',
    organization: 'PT. Bank Central Asia Tbk (BCA)',
    role: 'Replenishment Officer',
    period: 'May 2022 – Jun 2022',
    location: 'Jakarta, Indonesia',
    domain: 'OPS & ENG',
    bullets: [
      'Managed cash replenishment operations and secured ATM cash distribution routines.',
      'Ensured strict compliance with financial security protocols.',
    ],
  },
  {
    id: 'exp-09',
    organization: 'PT. Advantage SCM',
    role: 'Internship Custodian',
    period: 'Nov 2021 – May 2022',
    location: 'Jakarta, Indonesia',
    domain: 'OPS & ENG',
    bullets: [
      'Managed cash replenishment operations and secured ATM cash distribution routines.',
      'Ensured strict compliance with financial security protocols during vault and cash transportation tasks.',
    ],
  },
  {
    id: 'exp-10',
    organization: 'PT. Bank Central Asia Tbk (BCA)',
    role: 'Custodian Officer',
    period: 'Jul 2021 – May 2022',
    location: 'Rawamangun, East Jakarta',
    domain: 'OPS & ENG',
    bullets: [
      'Managed cash replenishment operations and secured ATM cash distribution routines.',
      'Ensured strict compliance with financial security protocols.',
    ],
  },
  {
    id: 'exp-11',
    organization: 'PT. Djojonegoro C-1000',
    role: 'Project Helper',
    period: 'Nov 2020 – Feb 2021',
    location: 'Sukabumi, West Java, Indonesia',
    domain: 'OPS & ENG',
    bullets: [
      'Assisted technical teams during pipe installation projects at the Sukabumi production plant.',
      'Executed on-site technical tasks including basic welding, pipe cutting, and site maintenance.',
    ],
  },
];

export const CV_EDUCATION: CvEducation[] = [
  {
    id: 'edu-01',
    institution: 'Geotech Department, Universitas Gadjah Mada',
    degree: 'Applied Bachelor of Geographic Information System (S.Tr.Geo)',
    period: '2023 – Present',
    location: 'Yogyakarta, ID',
    badge: 'S.TR.GEO // ACTIVE',
    summary:
      'Studying theoretical and applied Geographic Information Systems, spanning spatial data processing, predictive modeling, and WebGIS platform development.',
  },
  {
    id: 'edu-02',
    institution: 'SMK Yayasan Abdi Karya',
    degree: 'Network & Computer Engineering (TKJ)',
    period: '2019 – 2022',
    location: 'Bekasi, West Java',
    badge: 'GPA 91.2',
    summary:
      'Gained comprehensive training in network architecture setup, hardware maintenance, system administration, and basic IT troubleshooting.',
  },
];

export const CV_PROJECTS: CvProject[] = [
  {
    id: 'proj-01',
    code: 'PRJ.01 // SPATIAL MCDA',
    title: 'Blue Ocean Coffee Shop Site Selection Analysis',
    subtitle: 'Geospatial Data Science & Spatial MCDA (VIKOR Method)',
    period: 'Feb 2026 – May 2026',
    tags: ['Spatial MCDA', 'VIKOR Method', 'Hexbins (MAUP)', 'ZNT Pricing', 'Q-Index'],
    bullets: [
      'Executed Spatial MCDA using the VIKOR method to model optimal Blue Ocean coffee shop locations across South Jakarta.',
      'Employed Hexagon Grids (Hexbins) to reduce spatial bias (MAUP) for accurate territorial representation.',
      'Integrated demand proxies, land value zonal pricing (ZNT), and competitor proximity to generate actionable expansion Q-indexes.',
    ],
  },
  {
    id: 'proj-02',
    code: 'PRJ.02 // REMOTE SENSING',
    title: 'Spatial Assessment of Urban Heat Island (UHI) in D.I. Yogyakarta',
    subtitle: 'Satellite Remote Sensing & Environmental Spatial Analytics',
    period: 'Sep 2025 – Nov 2025',
    tags: ['Multi-Spectral Imagery', 'LST', 'NDVI', 'NDBI', 'Urban Climate'],
    bullets: [
      'Conducted a comprehensive spatial analysis of Urban Heat Island (UHI) dynamics across D.I. Yogyakarta using multi-spectral satellite imagery.',
      'Integrated Land Surface Temperature (LST), NDVI (vegetation density), and NDBI (built-up index) to map microclimate thermal variations and urban hot spots.',
      'Delivered evidence-based geospatial insights to support climate-sensitive urban planning and green infrastructure strategy.',
    ],
  },
];

export const CV_PUBLICATION: CvPublication = {
  title:
    'Classification of Land Use Change in 2020 and 2024 in West Manggarai Regency, West Nusa Tenggara using supervised maximum likelihood method',
  citation: 'Utama, Ridho. (2024).',
  doi: '10.13140/RG.2.2.30434.24006',
  url: 'https://doi.org/10.13140/RG.2.2.30434.24006',
  platform: 'ResearchGate',
};

export const CV_SKILL_GROUPS: CvSkillGroup[] = [
  {
    code: 'SKL.01',
    category: 'Spatial Data Analysis',
    skills: [
      'ArcGIS Engine',
      'QGIS',
      'MapLibre',
      'Geostatistical Modeling',
      'Remote Sensing',
      'Spatial Autocorrelation',
      'Land Use Classification',
    ],
  },
  {
    code: 'SKL.02',
    category: 'Graphic Design',
    skills: [
      'Adobe Photoshop',
      'Illustrator',
      'Visual Identity & Branding',
      'UI/UX Mockups',
      'Spatial Data Visualization',
    ],
  },
  {
    code: 'SKL.03',
    category: 'Project Management',
    skills: [
      'Agile & Waterfall Methodology',
      'Bill of Quantities (BOQ)',
      'Procurement Audit',
      'Resource Allocation',
      'Facility Management',
    ],
  },
  {
    code: 'SKL.04',
    category: 'Leadership & Public Advocacy',
    skills: [
      'Public & Institutional Relations',
      'Strategic Digital Campaigns',
      'Event Logistics & Coordination',
      'Cross-Functional Team Leadership',
    ],
  },
];

export const CV_LANGUAGES: CvLanguage[] = [
  {
    name: 'Indonesian',
    tier: 'NATIVE',
    note: 'Bahasa ibu, insyaAllah tidak mengecewakan.',
  },
  {
    name: 'English',
    tier: 'PROFESSIONAL',
    note: 'Proficient in professional written and spoken communication, technical documentation, and spatial reports.',
  },
  {
    name: 'Python 3',
    tier: 'TECHNICAL',
    note: 'print("Hello World") | Advanced Technical & Spatial Documentation',
  },
];

export const CV_CERTIFICATES: CvCertificate[] = [
  {
    id: 'cert-01',
    title: 'Test of English for International Communication TOEIC Program',
    issuer: 'TOEIC Program',
    credentialId: '136849-70171',
    period: 'Oct 2020 – Jun 2024',
  },
  {
    id: 'cert-02',
    title: 'Network & Computing Engineering – Certificate of Competence',
    issuer: 'PT Bakrie Pipe Industries',
    credentialId: 'BPI/NCE/2022/001084',
    period: 'Oct 2020 – Jun 2024',
  },
  {
    id: 'cert-03',
    title: 'Computing & Microsoft Office – Very Good',
    issuer: 'Sabar Parade Wedya',
    credentialId: 'SPW/CMO/2021/00842',
    period: 'Oct 2020 – Jun 2024',
  },
  {
    id: 'cert-04',
    title: 'General English – Advanced Grade',
    issuer: 'Sabar Parade Wedya',
    credentialId: 'SPW/ENG/2021/00916',
    period: 'Oct 2020 – Jun 2024',
  },
  {
    id: 'cert-05',
    title: '1000 Guru Pionir – National Level',
    issuer: 'MileaLAB',
    credentialId: 'MLAB/1GP/2023/001287',
    period: 'Oct 2020 – Jun 2024',
  },
  {
    id: 'cert-06',
    title: 'BNSP Level II – Indonesian National Qualifications Framework (KKNI)',
    issuer: 'Badan Nasional Sertifikasi Profesi (BNSP)',
    credentialId: '02310.0332.2.0001847.2022',
    period: 'Jul 2024',
  },
  {
    id: 'cert-07',
    title: 'BCA Cash Management Academy – Vocational Certification',
    issuer: 'PT Bank Central Asia Tbk (BCA)',
    credentialId: '20211101010820220376',
    period: 'Aug 2022',
  },
  {
    id: 'cert-08',
    title: 'BNSP Level V – Stainless Steel Welding (GTAW & SMAW)',
    issuer: 'Badan Nasional Sertifikasi Profesi (BNSP)',
    credentialId: '03312.0340.5.0002196.2023',
    period: 'Feb 2022',
  },
];

export const CV_COURSES: CvCourse[] = [
  {
    id: 'crs-01',
    title: 'LinkedIn Content and Creative Design Certification',
    provider: 'LinkedIn Marketing Academy',
    period: 'Nov 2026 – Present',
    location: 'LinkedIn Marketing',
    summary:
      'Certified in B2B content strategy, visual campaign execution, and full-funnel approach combining organic and paid content to drive audience engagement.',
  },
  {
    id: 'crs-02',
    title: 'CS250: Python for Data Science',
    provider: 'Saylor Academy',
    period: 'Oct 2026 – Present',
    location: 'Online Course',
    summary:
      'Mastered core Python programming principles, data structures, and essential libraries for spatial data analytics, automated data manipulation, and exploratory data science.',
  },
  {
    id: 'crs-03',
    title: 'OPSWAT Cybersecurity Fundamentals Associate (OCFA)',
    provider: 'OPSWAT Academy',
    period: 'Oct 2026 – Present',
    location: 'Online Course',
    summary:
      'Trained in critical infrastructure protection, digital threat prevention, and core cybersecurity principles for secure enterprise data systems.',
  },
  {
    id: 'crs-04',
    title: 'OPSWAT: Critical Infrastructure Protection (OCIP+)',
    provider: 'OPSWAT Academy',
    period: 'Oct 2026 – Present',
    location: 'Online Course',
    summary:
      'Advanced specialization in safeguarding critical information systems, operational technology security, and high-security infrastructure protocols.',
  },
  {
    id: 'crs-05',
    title: 'Credible Leadership Applications (CCL-3)',
    provider: 'UNICEF',
    period: 'Oct 2026 – Present',
    location: 'Yogyakarta, Indonesia',
    summary:
      'Trained in educational leadership, cross-cultural team management, and strategic decision-making protocols for complex organizational environments.',
  },
];

export const CV_ORGANIZATIONS: CvOrganization[] = [
  {
    id: 'org-01',
    organization: 'Keluarga Mahasiswa DTK SV UGM',
    role: 'General Secretary',
    period: 'Nov 2024 – Nov 2025',
    location: 'Yogyakarta, Indonesia',
    bullets: [
      'Directed overall organizational governance, administrative workflows, and strategic policy execution.',
      'Supervised inter-divisional operations and coordinated key student programs across the department.',
      'Represented the organization in high-level institutional meetings and external stakeholder forums.',
    ],
  },
  {
    id: 'org-02',
    organization: 'Badan Eksekutif Mahasiswa KM UGM 2024',
    role: 'Dirjen Media & Propaganda BEM KM UGM',
    period: 'Feb 2025 – Jan 2026',
    location: 'Yogyakarta, Indonesia',
    bullets: [
      'Led and directed all digital media strategies, campaign issues, and public advocacy contents.',
      'Managed a dedicated creative team to produce high-engagement propaganda and informational visual assets.',
      'Monitored digital audience response and optimized content reach across organizational social platforms.',
    ],
  },
  {
    id: 'org-03',
    organization: 'Badan Eksekutif Mahasiswa KM UGM 2024',
    role: 'Staff Kementerian Aksi dan Propaganda',
    period: 'May 2024 – Jan 2025',
    location: 'Yogyakarta, Indonesia',
    bullets: [
      'Executed strategic student advocacy movements and public campaign programs (e.g., Safari Mayday).',
      'Designed visual communication materials to effectively disseminate key social-political issues.',
      'Coordinated ground logistics and cross-division communications for major student rallies and forums.',
    ],
  },
  {
    id: 'org-04',
    organization: 'Student Association of Remote Sensing & GIS (STARGIS)',
    role: 'Head of External Division',
    period: 'Dec 2024 – Dec 2025',
    location: 'Sleman, DIY',
    bullets: [
      'Spearheaded external partnership strategies and managed institutional relations with partner organizations.',
      'Led a division team to execute collaborative work programs and networking initiatives.',
      'Represented STARGIS in external forums to expand professional networks within the GIS domain.',
    ],
  },
  {
    id: 'org-05',
    organization: 'Student Association of Remote Sensing & GIS (STARGIS)',
    role: 'Staff of External Division',
    period: 'Apr 2024 – Jan 2025',
    location: 'Sleman, DIY',
    bullets: [
      'Built and maintained strategic relationships with external organizations and academic institutions.',
      'Coordinated joint events, work programs, and stakeholder networking gatherings.',
      'Represented STARGIS in external forums to expand professional networks within the GIS domain.',
    ],
  },
  {
    id: 'org-06',
    organization: 'POVVAF Sekolah Vokasi, Universitas Gadjah Mada',
    role: 'Design Decoration and Documentation Officer',
    period: 'Apr 2024 – Oct 2024',
    location: 'Yogyakarta, Indonesia',
    bullets: [
      'Produced creative visual design, event decoration concepts, and media documentation.',
      'Coordinated live event coverage and visual asset distribution throughout the festival.',
    ],
  },
];
