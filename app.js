/**
 * FREELANCEHUB v2.0 - Complete Application Logic
 * Features: Responsive UI, Profile Setup, Contracts, Connects, Offers, Work Rooms, Two-Way Reviews
 * Architecture: Modular IIFE with IndexedDB, LocalStorage, Router, Components
 */

(function() {
  'use strict';

  // ==========================================
  // CONFIGURATION
  // ==========================================
  const CONFIG = {
    DB_NAME: 'FreelanceHubDB',
    DB_VERSION: 2,
    STORES: {
      USERS: 'users',
      PROFILES: 'profiles',
      PROJECTS: 'projects',
      PROPOSALS: 'proposals',
      MESSAGES: 'messages',
      REVIEWS: 'reviews',
      SAVED: 'savedItems',
      NOTIFICATIONS: 'notifications',
      ACTIVITIES: 'activities',
      CONTRACTS: 'contracts',
      MILESTONES: 'milestones',
      OFFERS: 'offers',
      CONNECTS: 'connects',
      PORTFOLIO_ITEMS: 'portfolioItems',
      SKILL_TESTS: 'skillTests'
    },
    ROUTES: {
      HOME: '/',
      ABOUT: '/about',
      SERVICES: '/services',
      FREELANCERS: '/freelancers',
      PROJECTS: '/projects',
      LOGIN: '/login',
      REGISTER: '/register',
      DASHBOARD: '/dashboard',
      PROFILE: '/profile',
      PROFILE_ID: '/profile/:id',
      PROFILE_SETUP: '/profile-setup',
      POST_PROJECT: '/projects/post',
      MANAGE_PROJECTS: '/projects/manage',
      PROJECT_DETAIL: '/projects/:id',
      PROPOSALS: '/proposals',
      MESSAGES: '/messages',
      SAVED: '/saved',
      FAVORITES: '/favorites',
      SETTINGS: '/settings',
      CONTRACTS: '/contracts',
      CONTRACT_DETAIL: '/contracts/:id',
      OFFERS: '/offers',
      WORK_ROOM: '/work-room/:id',
      REVIEWS: '/reviews',
      NOT_FOUND: '/404'
    }
  };

  // ==========================================
  // STATE MANAGEMENT
  // ==========================================
  const State = {
    user: null,
    theme: localStorage.getItem('fh_theme') || 'light',
    accent: localStorage.getItem('fh_accent') || '239',
    sidebarCollapsed: localStorage.getItem('fh_sidebar') === 'collapsed',
    notifications: [],
    unreadCount: 0,
    mobileMenuOpen: false,

    init() {
      this.user = JSON.parse(localStorage.getItem('fh_session') || 'null');
      this.applyTheme();
    },

    applyTheme() {
      document.documentElement.setAttribute('data-theme', this.theme);
      document.documentElement.style.setProperty('--hue', this.accent);
    },

    setTheme(theme) {
      this.theme = theme;
      localStorage.setItem('fh_theme', theme);
      this.applyTheme();
    },

    setAccent(hue) {
      this.accent = hue;
      localStorage.setItem('fh_accent', hue);
      this.applyTheme();
    },

    toggleSidebar() {
      this.sidebarCollapsed = !this.sidebarCollapsed;
      localStorage.setItem('fh_sidebar', this.sidebarCollapsed ? 'collapsed' : 'expanded');
      document.getElementById('sidebar').classList.toggle('collapsed', this.sidebarCollapsed);
    },

    login(user) {
      this.user = user;
      localStorage.setItem('fh_session', JSON.stringify(user));
    },

    logout() {
      this.user = null;
      localStorage.removeItem('fh_session');
    },

    isProfileComplete() {
      if (!this.user) return false;
      return this.user.profileComplete === true;
    }
  };

  // ==========================================
  // INDEXEDDB DATABASE LAYER
  // ==========================================
  const DB = {
    db: null,

    async init() {
      return new Promise((resolve, reject) => {
        const request = indexedDB.open(CONFIG.DB_NAME, CONFIG.DB_VERSION);

        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          this.db = request.result;
          resolve(this.db);
        };

        request.onupgradeneeded = (event) => {
          const db = event.target.result;
          const oldVersion = event.oldVersion;

          // Users store
          if (!db.objectStoreNames.contains(CONFIG.STORES.USERS)) {
            const usersStore = db.createObjectStore(CONFIG.STORES.USERS, { keyPath: 'id' });
            usersStore.createIndex('email', 'email', { unique: true });
            usersStore.createIndex('role', 'role', { unique: false });
          }

          // Profiles store
          if (!db.objectStoreNames.contains(CONFIG.STORES.PROFILES)) {
            db.createObjectStore(CONFIG.STORES.PROFILES, { keyPath: 'userId' });
          }

          // Projects store
          if (!db.objectStoreNames.contains(CONFIG.STORES.PROJECTS)) {
            const projStore = db.createObjectStore(CONFIG.STORES.PROJECTS, { keyPath: 'id' });
            projStore.createIndex('clientId', 'clientId', { unique: false });
            projStore.createIndex('status', 'status', { unique: false });
            projStore.createIndex('category', 'category', { unique: false });
          }

          // Proposals store
          if (!db.objectStoreNames.contains(CONFIG.STORES.PROPOSALS)) {
            const propStore = db.createObjectStore(CONFIG.STORES.PROPOSALS, { keyPath: 'id' });
            propStore.createIndex('projectId', 'projectId', { unique: false });
            propStore.createIndex('freelancerId', 'freelancerId', { unique: false });
          }

          // Messages store
          if (!db.objectStoreNames.contains(CONFIG.STORES.MESSAGES)) {
            const msgStore = db.createObjectStore(CONFIG.STORES.MESSAGES, { keyPath: 'id', autoIncrement: true });
            msgStore.createIndex('conversationId', 'conversationId', { unique: false });
            msgStore.createIndex('timestamp', 'timestamp', { unique: false });
          }

          // Reviews store
          if (!db.objectStoreNames.contains(CONFIG.STORES.REVIEWS)) {
            const revStore = db.createObjectStore(CONFIG.STORES.REVIEWS, { keyPath: 'id', autoIncrement: true });
            revStore.createIndex('revieweeId', 'revieweeId', { unique: false });
            revStore.createIndex('reviewerId', 'reviewerId', { unique: false });
            revStore.createIndex('projectId', 'projectId', { unique: false });
          }

          // Saved items store
          if (!db.objectStoreNames.contains(CONFIG.STORES.SAVED)) {
            const savedStore = db.createObjectStore(CONFIG.STORES.SAVED, { keyPath: 'id', autoIncrement: true });
            savedStore.createIndex('userId', 'userId', { unique: false });
            savedStore.createIndex('itemId', 'itemId', { unique: false });
          }

          // Notifications store
          if (!db.objectStoreNames.contains(CONFIG.STORES.NOTIFICATIONS)) {
            const notifStore = db.createObjectStore(CONFIG.STORES.NOTIFICATIONS, { keyPath: 'id', autoIncrement: true });
            notifStore.createIndex('userId', 'userId', { unique: false });
            notifStore.createIndex('read', 'read', { unique: false });
          }

          // Activities store
          if (!db.objectStoreNames.contains(CONFIG.STORES.ACTIVITIES)) {
            const actStore = db.createObjectStore(CONFIG.STORES.ACTIVITIES, { keyPath: 'id', autoIncrement: true });
            actStore.createIndex('userId', 'userId', { unique: false });
            actStore.createIndex('timestamp', 'timestamp', { unique: false });
          }

          // Contracts store (NEW v2)
          if (!db.objectStoreNames.contains(CONFIG.STORES.CONTRACTS)) {
            const contractStore = db.createObjectStore(CONFIG.STORES.CONTRACTS, { keyPath: 'id' });
            contractStore.createIndex('freelancerId', 'freelancerId', { unique: false });
            contractStore.createIndex('clientId', 'clientId', { unique: false });
            contractStore.createIndex('status', 'status', { unique: false });
            contractStore.createIndex('projectId', 'projectId', { unique: false });
          }

          // Milestones store (NEW v2)
          if (!db.objectStoreNames.contains(CONFIG.STORES.MILESTONES)) {
            const msStore = db.createObjectStore(CONFIG.STORES.MILESTONES, { keyPath: 'id', autoIncrement: true });
            msStore.createIndex('contractId', 'contractId', { unique: false });
            msStore.createIndex('status', 'status', { unique: false });
          }

          // Offers store (NEW v2)
          if (!db.objectStoreNames.contains(CONFIG.STORES.OFFERS)) {
            const offerStore = db.createObjectStore(CONFIG.STORES.OFFERS, { keyPath: 'id' });
            offerStore.createIndex('freelancerId', 'freelancerId', { unique: false });
            offerStore.createIndex('clientId', 'clientId', { unique: false });
            offerStore.createIndex('status', 'status', { unique: false });
          }

          // Connects store (NEW v2)
          if (!db.objectStoreNames.contains(CONFIG.STORES.CONNECTS)) {
            const connStore = db.createObjectStore(CONFIG.STORES.CONNECTS, { keyPath: 'userId' });
          }

          // Portfolio items store (NEW v2)
          if (!db.objectStoreNames.contains(CONFIG.STORES.PORTFOLIO_ITEMS)) {
            const portStore = db.createObjectStore(CONFIG.STORES.PORTFOLIO_ITEMS, { keyPath: 'id', autoIncrement: true });
            portStore.createIndex('userId', 'userId', { unique: false });
          }

          // Skill tests store (NEW v2)
          if (!db.objectStoreNames.contains(CONFIG.STORES.SKILL_TESTS)) {
            const testStore = db.createObjectStore(CONFIG.STORES.SKILL_TESTS, { keyPath: 'id', autoIncrement: true });
            testStore.createIndex('userId', 'userId', { unique: false });
          }
        };
      });
    },

    async add(storeName, data) {
      return new Promise((resolve, reject) => {
        const tx = this.db.transaction(storeName, 'readwrite');
        const store = tx.objectStore(storeName);
        const request = store.add(data);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    },

    async put(storeName, data) {
      return new Promise((resolve, reject) => {
        const tx = this.db.transaction(storeName, 'readwrite');
        const store = tx.objectStore(storeName);
        const request = store.put(data);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    },

    async get(storeName, key) {
      return new Promise((resolve, reject) => {
        const tx = this.db.transaction(storeName, 'readonly');
        const store = tx.objectStore(storeName);
        const request = store.get(key);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    },

    async getAll(storeName, indexName, query) {
      return new Promise((resolve, reject) => {
        const tx = this.db.transaction(storeName, 'readonly');
        const store = tx.objectStore(storeName);
        const source = indexName ? store.index(indexName) : store;
        const request = query ? source.getAll(query) : source.getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    },

    async delete(storeName, key) {
      return new Promise((resolve, reject) => {
        const tx = this.db.transaction(storeName, 'readwrite');
        const store = tx.objectStore(storeName);
        const request = store.delete(key);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });
    },

    async clear(storeName) {
      return new Promise((resolve, reject) => {
        const tx = this.db.transaction(storeName, 'readwrite');
        const store = tx.objectStore(storeName);
        const request = store.clear();
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });
    }
  };

  // ==========================================
  // DUMMY DATA GENERATOR
  // ==========================================
  const DummyData = {
    async seed() {
      if (localStorage.getItem('fh_data_seeded') === 'true') return;

      const userId = id => `user_${id}`;
      const projectId = id => `proj_${id}`;
      const contractId = id => `contract_${id}`;

      // Categories and skills
      const categories = ['Web Development', 'Mobile Apps', 'UI/UX Design', 'Graphic Design', 'Content Writing', 'Digital Marketing', 'Data Science', 'Video Editing'];
      const skillsPool = ['JavaScript', 'Python', 'React', 'Node.js', 'Figma', 'Photoshop', 'SEO', 'Copywriting', 'Flutter', 'Swift', 'SQL', 'Machine Learning', 'Illustrator', 'After Effects', 'WordPress', 'Shopify', 'AWS', 'Docker', 'TypeScript', 'Vue.js', 'Angular', 'MongoDB', 'PostgreSQL', 'Redis', 'GraphQL', 'REST API', 'CI/CD', 'Kubernetes', 'Terraform', 'Linux'];

      // Freelancers
      const freelancers = [
        { id: userId(1), name: 'Alex Chen', email: 'alex@demo.com', passwordHash: 'demo', role: 'freelancer', avatar: null, location: 'San Francisco, CA', joinedAt: '2023-01-15', isActive: true, profileComplete: true, verified: true, jss: 98 },
        { id: userId(2), name: 'Sarah Johnson', email: 'sarah@demo.com', passwordHash: 'demo', role: 'freelancer', avatar: null, location: 'London, UK', joinedAt: '2023-02-20', isActive: true, profileComplete: true, verified: true, jss: 95 },
        { id: userId(3), name: 'Marcus Rivera', email: 'marcus@demo.com', passwordHash: 'demo', role: 'freelancer', avatar: null, location: 'Madrid, Spain', joinedAt: '2023-03-10', isActive: true, profileComplete: true, verified: false, jss: 88 },
        { id: userId(4), name: 'Emma Wilson', email: 'emma@demo.com', passwordHash: 'demo', role: 'freelancer', avatar: null, location: 'Sydney, Australia', joinedAt: '2023-04-05', isActive: true, profileComplete: true, verified: true, jss: 92 },
        { id: userId(5), name: 'David Kim', email: 'david@demo.com', passwordHash: 'demo', role: 'freelancer', avatar: null, location: 'Seoul, South Korea', joinedAt: '2023-05-12', isActive: true, profileComplete: true, verified: true, jss: 97 },
        { id: userId(6), name: 'Priya Patel', email: 'priya@demo.com', passwordHash: 'demo', role: 'freelancer', avatar: null, location: 'Mumbai, India', joinedAt: '2023-06-18', isActive: true, profileComplete: true, verified: true, jss: 94 },
        { id: userId(7), name: 'James Anderson', email: 'james@demo.com', passwordHash: 'demo', role: 'freelancer', avatar: null, location: 'Toronto, Canada', joinedAt: '2023-07-22', isActive: true, profileComplete: true, verified: false, jss: 85 },
        { id: userId(8), name: 'Lisa Zhang', email: 'lisa@demo.com', passwordHash: 'demo', role: 'freelancer', avatar: null, location: 'Singapore', joinedAt: '2023-08-30', isActive: true, profileComplete: true, verified: true, jss: 91 }
      ];

      // Clients
      const clients = [
        { id: userId(101), name: 'TechCorp Inc.', email: 'client1@demo.com', passwordHash: 'demo', role: 'client', avatar: null, location: 'New York, NY', joinedAt: '2023-01-10', isActive: true, profileComplete: true, verified: true, companySize: '51-200', industry: 'Technology' },
        { id: userId(102), name: 'StartupXYZ', email: 'client2@demo.com', passwordHash: 'demo', role: 'client', avatar: null, location: 'Austin, TX', joinedAt: '2023-02-15', isActive: true, profileComplete: true, verified: true, companySize: '11-50', industry: 'Software' },
        { id: userId(103), name: 'Design Studio Pro', email: 'client3@demo.com', passwordHash: 'demo', role: 'client', avatar: null, location: 'Berlin, Germany', joinedAt: '2023-03-20', isActive: true, profileComplete: true, verified: false, companySize: '1-10', industry: 'Design' },
        { id: userId(104), name: 'Marketing Masters', email: 'client4@demo.com', passwordHash: 'demo', role: 'client', avatar: null, location: 'Paris, France', joinedAt: '2023-04-25', isActive: true, profileComplete: true, verified: true, companySize: '201-500', industry: 'Marketing' }
      ];

      const allUsers = [...freelancers, ...clients];

      // Profiles
      const profiles = [
        { userId: userId(1), title: 'Full Stack Developer', bio: 'Passionate developer with 5+ years experience building scalable web applications. Specialized in React, Node.js, and cloud architecture.', hourlyRate: 85, availability: 'full-time', skills: ['JavaScript', 'React', 'Node.js', 'Python', 'AWS', 'TypeScript', 'GraphQL'], portfolio: [{title: 'E-commerce Platform', url: '#', desc: 'Built a full-stack e-commerce solution'}, {title: 'SaaS Dashboard', url: '#', desc: 'Analytics dashboard for fintech startup'}, {title: 'Social Media API', url: '#', desc: 'RESTful API handling 1M+ requests/day'}], experience: [{company: 'Tech Giants', role: 'Senior Developer', period: '2020 - Present'}, {company: 'StartupHub', role: 'Full Stack Dev', period: '2018 - 2020'}], languages: ['English', 'Mandarin'], socials: {github: '#', linkedin: '#'}, education: [{degree: 'BS Computer Science', school: 'Stanford University', year: '2017'}], certifications: ['AWS Solutions Architect', 'Google Cloud Professional'] },
        { userId: userId(2), title: 'UI/UX Designer', bio: 'Creating intuitive digital experiences for global brands. Focused on user research, wireframing, and high-fidelity prototyping.', hourlyRate: 75, availability: 'full-time', skills: ['Figma', 'Photoshop', 'Illustrator', 'User Research', 'Prototyping', 'Adobe XD'], portfolio: [{title: 'Banking App Redesign', url: '#', desc: 'Complete UX overhaul for mobile banking'}, {title: 'Health Platform', url: '#', desc: 'Patient portal design system'}], experience: [{company: 'Creative Agency', role: 'Lead Designer', period: '2019 - Present'}, {company: 'Freelance', role: 'UI Designer', period: '2017 - 2019'}], languages: ['English', 'French'], socials: {dribbble: '#', linkedin: '#'}, education: [{degree: 'BFA Design', school: 'Rhode Island School of Design', year: '2016'}], certifications: ['Google UX Certificate'] },
        { userId: userId(3), title: 'Mobile App Developer', bio: 'Flutter & React Native specialist. Published 12+ apps to App Store and Play Store with 2M+ combined downloads.', hourlyRate: 70, availability: 'part-time', skills: ['Flutter', 'React Native', 'Swift', 'Firebase', 'Dart', 'iOS'], portfolio: [{title: 'Fitness Tracker', url: '#', desc: 'Cross-platform fitness application'}, {title: 'Food Delivery App', url: '#', desc: 'Real-time delivery tracking app'}], experience: [{company: 'AppWorks', role: 'Mobile Lead', period: '2021 - Present'}, {company: 'CodeLab', role: 'Mobile Dev', period: '2019 - 2021'}], languages: ['English', 'Spanish'], socials: {github: '#', twitter: '#'}, education: [{degree: 'BS Software Engineering', school: 'Universidad Politecnica', year: '2018'}], certifications: [] },
        { userId: userId(4), title: 'Content Strategist', bio: 'Award-winning content strategist helping brands tell their stories. SEO expert with proven track record of 300% traffic growth.', hourlyRate: 60, availability: 'full-time', skills: ['Copywriting', 'SEO', 'Content Strategy', 'WordPress', 'Analytics', 'Social Media'], portfolio: [{title: 'SaaS Blog Growth', url: '#', desc: 'Grew organic traffic from 10K to 150K monthly'}, {title: 'E-book Series', url: '#', desc: 'Authored 5 technical e-books for developer tools'}], experience: [{company: 'ContentKing', role: 'Head of Content', period: '2020 - Present'}, {company: 'MediaGroup', role: 'SEO Specialist', period: '2018 - 2020'}], languages: ['English'], socials: {linkedin: '#', website: '#'}, education: [{degree: 'BA English Literature', school: 'University of Sydney', year: '2015'}], certifications: ['HubSpot Content Marketing', 'Google Analytics'] },
        { userId: userId(5), title: 'Data Scientist', bio: 'Machine learning engineer with expertise in NLP and computer vision. PhD in Statistics from Seoul National University.', hourlyRate: 95, availability: 'contract', skills: ['Python', 'Machine Learning', 'SQL', 'TensorFlow', 'Data Visualization', 'PyTorch'], portfolio: [{title: 'Predictive Analytics', url: '#', desc: 'Sales forecasting model with 94% accuracy'}, {title: 'NLP Chatbot', url: '#', desc: 'Customer service automation using BERT'}], experience: [{company: 'AI Research Lab', role: 'Research Scientist', period: '2021 - Present'}, {company: 'DataCorp', role: 'Data Analyst', period: '2019 - 2021'}], languages: ['English', 'Korean'], socials: {github: '#', linkedin: '#'}, education: [{degree: 'PhD Statistics', school: 'Seoul National University', year: '2019'}], certifications: ['TensorFlow Developer'] },
        { userId: userId(6), title: 'Brand Designer', bio: 'Visual identity specialist crafting memorable brands. Worked with Fortune 500 companies and emerging startups alike.', hourlyRate: 80, availability: 'full-time', skills: ['Illustrator', 'Photoshop', 'Brand Strategy', 'Logo Design', 'Packaging', 'Motion Graphics'], portfolio: [{title: 'Fintech Rebrand', url: '#', desc: 'Complete brand identity for unicorn startup'}, {title: 'Restaurant Chain', url: '#', desc: 'Visual system for 50+ location chain'}], experience: [{company: 'Pentagram', role: 'Senior Designer', period: '2018 - Present'}, {company: 'Freelance', role: 'Brand Designer', period: '2015 - 2018'}], languages: ['English', 'Hindi'], socials: {behance: '#', instagram: '#'}, education: [{degree: 'BFA Graphic Design', school: 'National Institute of Design', year: '2014'}], certifications: ['Adobe Certified Expert'] },
        { userId: userId(7), title: 'DevOps Engineer', bio: 'Cloud infrastructure expert specializing in AWS, Kubernetes, and CI/CD pipelines. Reduced deployment time by 80% for previous clients.', hourlyRate: 90, availability: 'full-time', skills: ['AWS', 'Docker', 'Kubernetes', 'Terraform', 'CI/CD', 'Linux'], portfolio: [{title: 'Cloud Migration', url: '#', desc: 'Migrated 200+ services to AWS'}, {title: 'K8s Platform', url: '#', desc: 'Internal developer platform on Kubernetes'}], experience: [{company: 'CloudFirst', role: 'Principal Engineer', period: '2019 - Present'}, {company: 'SysAdmin Inc', role: 'Systems Engineer', period: '2016 - 2019'}], languages: ['English'], socials: {github: '#', linkedin: '#'}, education: [{degree: 'BS Computer Engineering', school: 'University of Toronto', year: '2015'}], certifications: ['AWS DevOps Engineer', 'CKA'] },
        { userId: userId(8), title: 'Video Producer', bio: 'Commercial video producer and motion graphics artist. Created content for global campaigns with 50M+ views.', hourlyRate: 65, availability: 'part-time', skills: ['After Effects', 'Premiere Pro', 'Cinema 4D', 'Color Grading', 'Storyboarding', 'DaVinci Resolve'], portfolio: [{title: 'Product Launch', url: '#', desc: 'Tech product launch video series'}, {title: 'Brand Documentary', url: '#', desc: '30-minute documentary for sustainability brand'}], experience: [{company: 'FilmStudio', role: 'Senior Editor', period: '2020 - Present'}, {company: 'AdAgency', role: 'Video Editor', period: '2017 - 2020'}], languages: ['English', 'Mandarin'], socials: {vimeo: '#', youtube: '#'}, education: [{degree: 'BA Film Production', school: 'Nanyang Technological University', year: '2016'}], certifications: ['Adobe Certified Professional'] }
      ];

      // Projects
      const projects = [
        { id: projectId(1), title: 'E-commerce Website Redesign', description: 'Looking for an experienced frontend developer to redesign our existing e-commerce platform. The site currently has 50K monthly visitors and we need a modern, responsive design with improved UX. Must include product filtering, cart functionality, and checkout flow optimization.', category: 'Web Development', skills: ['JavaScript', 'React', 'Node.js'], budgetMin: 3000, budgetMax: 5000, status: 'open', clientId: userId(101), createdAt: '2024-01-10', deadline: '2024-03-15', proposalsCount: 8, experienceLevel: 'intermediate', projectType: 'fixed' },
        { id: projectId(2), title: 'Mobile Fitness App', description: 'Need a Flutter developer to build a cross-platform fitness tracking application. Features include workout logging, progress charts, social sharing, and integration with Apple Health/Google Fit. Design files are ready in Figma.', category: 'Mobile Apps', skills: ['Flutter', 'Dart', 'Firebase'], budgetMin: 8000, budgetMax: 12000, status: 'open', clientId: userId(102), createdAt: '2024-01-12', deadline: '2024-04-30', proposalsCount: 5, experienceLevel: 'expert', projectType: 'fixed' },
        { id: projectId(3), title: 'Brand Identity for Fintech Startup', description: 'Seeking a brand designer to create a complete visual identity for our fintech startup targeting Gen Z investors. Need logo, color palette, typography, social media templates, and brand guidelines document.', category: 'Graphic Design', skills: ['Illustrator', 'Photoshop', 'Brand Strategy'], budgetMin: 2500, budgetMax: 4000, status: 'open', clientId: userId(103), createdAt: '2024-01-15', deadline: '2024-02-28', proposalsCount: 12, experienceLevel: 'intermediate', projectType: 'fixed' },
        { id: projectId(4), title: 'SEO Content Strategy', description: 'Looking for a content strategist to develop and execute an SEO plan for our B2B SaaS blog. Goal is to increase organic traffic by 200% in 6 months. Need keyword research, content calendar, and 20 articles per month.', category: 'Content Writing', skills: ['SEO', 'Copywriting', 'WordPress'], budgetMin: 2000, budgetMax: 3500, status: 'open', clientId: userId(104), createdAt: '2024-01-18', deadline: '2024-06-30', proposalsCount: 6, experienceLevel: 'entry', projectType: 'hourly' },
        { id: projectId(5), title: 'SaaS Dashboard UI Design', description: 'Need a UI/UX designer to redesign our analytics dashboard. Current design has usability issues and low engagement. Looking for someone with experience in data visualization and B2B SaaS products.', category: 'UI/UX Design', skills: ['Figma', 'User Research', 'Prototyping'], budgetMin: 4000, budgetMax: 7000, status: 'in-progress', clientId: userId(101), createdAt: '2024-01-05', deadline: '2024-03-01', proposalsCount: 10, experienceLevel: 'expert', projectType: 'fixed' },
        { id: projectId(6), title: 'Social Media Marketing Campaign', description: 'Need a digital marketer to manage our product launch campaign across Instagram, TikTok, and LinkedIn. Looking for creative concepts, influencer outreach, and performance analytics. Budget includes ad spend.', category: 'Digital Marketing', skills: ['Digital Marketing', 'SEO', 'Analytics'], budgetMin: 5000, budgetMax: 10000, status: 'open', clientId: userId(102), createdAt: '2024-01-20', deadline: '2024-05-15', proposalsCount: 4, experienceLevel: 'intermediate', projectType: 'hourly' },
        { id: projectId(7), title: 'Machine Learning Model', description: 'Looking for a data scientist to build a recommendation engine for our content platform. Dataset includes 1M+ user interactions. Need model training, API integration, and performance monitoring setup.', category: 'Data Science', skills: ['Python', 'Machine Learning', 'SQL'], budgetMin: 10000, budgetMax: 15000, status: 'open', clientId: userId(103), createdAt: '2024-01-22', deadline: '2024-05-01', proposalsCount: 3, experienceLevel: 'expert', projectType: 'fixed' },
        { id: projectId(8), title: 'Product Demo Video', description: 'Need a video producer to create a 2-minute product demo video for our new software tool. Script is ready. Need storyboarding, animation, voiceover coordination, and final editing. Target audience is enterprise decision makers.', category: 'Video Editing', skills: ['After Effects', 'Premiere Pro', 'Storyboarding'], budgetMin: 3500, budgetMax: 6000, status: 'open', clientId: userId(104), createdAt: '2024-01-25', deadline: '2024-03-30', proposalsCount: 7, experienceLevel: 'intermediate', projectType: 'fixed' },
        { id: projectId(9), title: 'Cloud Infrastructure Setup', description: 'Need a DevOps engineer to set up our AWS infrastructure for a new microservices architecture. Requirements include ECS clusters, RDS, S3, CloudFront, and CI/CD pipelines using GitHub Actions.', category: 'Web Development', skills: ['AWS', 'Docker', 'Kubernetes'], budgetMin: 6000, budgetMax: 9000, status: 'completed', clientId: userId(101), createdAt: '2023-12-01', deadline: '2024-01-15', proposalsCount: 6, experienceLevel: 'expert', projectType: 'fixed' },
        { id: projectId(10), title: 'iOS App Development', description: 'Looking for a Swift developer to build an iOS app for our restaurant reservation platform. Features include real-time availability, push notifications, and Apple Pay integration. Backend API is already built.', category: 'Mobile Apps', skills: ['Swift', 'iOS', 'Firebase'], budgetMin: 7000, budgetMax: 11000, status: 'open', clientId: userId(102), createdAt: '2024-01-28', deadline: '2024-04-15', proposalsCount: 4, experienceLevel: 'expert', projectType: 'fixed' }
      ];

      // Proposals
      const proposals = [
        { id: 'prop_1', projectId: projectId(1), freelancerId: userId(1), coverLetter: 'I have extensive experience with React e-commerce platforms. I recently completed a similar project for a fashion retailer that increased their conversion rate by 35%. I can deliver a pixel-perfect implementation of your design with optimized performance.', bidAmount: 4500, deliveryTime: 45, status: 'pending', createdAt: '2024-01-11' },
        { id: 'prop_2', projectId: projectId(1), freelancerId: userId(3), coverLetter: 'While my primary focus is mobile, I have strong React skills and can bring a mobile-first perspective to your responsive design. I also have experience with Node.js backend integration.', bidAmount: 3800, deliveryTime: 50, status: 'pending', createdAt: '2024-01-12' },
        { id: 'prop_3', projectId: projectId(2), freelancerId: userId(3), coverLetter: 'This project aligns perfectly with my expertise. I have built 3 fitness apps using Flutter with Firebase backend. I can integrate HealthKit and Google Fit APIs seamlessly. I also have experience with real-time data sync using Firestore.', bidAmount: 10000, deliveryTime: 60, status: 'pending', createdAt: '2024-01-13' },
        { id: 'prop_4', projectId: projectId(3), freelancerId: userId(6), coverLetter: 'I specialize in fintech branding and understand the trust signals needed for financial products. My portfolio includes 2 successful fintech rebrands. I can deliver a comprehensive brand system that appeals to Gen Z while maintaining professional credibility.', bidAmount: 3500, deliveryTime: 30, status: 'pending', createdAt: '2024-01-16' },
        { id: 'prop_5', projectId: projectId(4), freelancerId: userId(4), coverLetter: 'I have a proven track record of scaling B2B content. For my last client, I achieved 250% organic growth in 5 months through strategic content clustering and technical SEO. I can start with a comprehensive audit and content gap analysis.', bidAmount: 3000, deliveryTime: 90, status: 'accepted', createdAt: '2024-01-19' },
        { id: 'prop_6', projectId: projectId(5), freelancerId: userId(2), coverLetter: 'I have redesigned 5 analytics dashboards in the past year. My approach focuses on progressive disclosure of complex data and customizable widget layouts. I can also conduct user testing with your existing customer base.', bidAmount: 6500, deliveryTime: 40, status: 'accepted', createdAt: '2024-01-08' },
        { id: 'prop_7', projectId: projectId(9), freelancerId: userId(7), coverLetter: 'I have completed 15+ AWS infrastructure projects. For your microservices setup, I recommend using ECS Fargate to minimize operational overhead. I can also set up infrastructure as code using Terraform for reproducible environments.', bidAmount: 7500, deliveryTime: 30, status: 'accepted', createdAt: '2023-12-05' }
      ];

      // Contracts
      const contracts = [
        { id: contractId(1), projectId: projectId(5), freelancerId: userId(2), clientId: userId(101), title: 'SaaS Dashboard UI Design', status: 'active', startDate: '2024-01-15', endDate: '2024-03-01', totalAmount: 6500, paidAmount: 3250, type: 'fixed', description: 'Complete UI/UX redesign of analytics dashboard including user research, wireframes, and high-fidelity prototypes.' },
        { id: contractId(2), projectId: projectId(4), freelancerId: userId(4), clientId: userId(104), title: 'SEO Content Strategy', status: 'active', startDate: '2024-01-20', endDate: '2024-06-30', totalAmount: 3000, paidAmount: 500, type: 'hourly', hourlyRate: 60, weeklyLimit: 20, description: 'Monthly SEO content strategy and execution for B2B SaaS blog.' },
        { id: contractId(3), projectId: projectId(9), freelancerId: userId(7), clientId: userId(101), title: 'Cloud Infrastructure Setup', status: 'completed', startDate: '2023-12-05', endDate: '2024-01-15', totalAmount: 7500, paidAmount: 7500, type: 'fixed', description: 'AWS infrastructure setup for microservices architecture.' }
      ];

      // Milestones
      const milestones = [
        { contractId: contractId(1), name: 'User Research & Discovery', description: 'Conduct user interviews and competitive analysis', amount: 1500, status: 'completed', dueDate: '2024-01-30' },
        { contractId: contractId(1), name: 'Wireframes & Prototypes', description: 'Low and high-fidelity prototypes in Figma', amount: 2500, status: 'in-progress', dueDate: '2024-02-15' },
        { contractId: contractId(1), name: 'Final Design Delivery', description: 'Complete design system and handoff documentation', amount: 2500, status: 'pending', dueDate: '2024-03-01' },
        { contractId: contractId(2), name: 'Month 1 - Audit & Strategy', description: 'SEO audit and content calendar creation', amount: 500, status: 'completed', dueDate: '2024-02-20' },
        { contractId: contractId(2), name: 'Month 2 - Content Creation', description: '20 articles and on-page optimization', amount: 500, status: 'in-progress', dueDate: '2024-03-20' },
        { contractId: contractId(3), name: 'Architecture Design', description: 'Infrastructure architecture and cost estimation', amount: 2000, status: 'completed', dueDate: '2023-12-15' },
        { contractId: contractId(3), name: 'Implementation', description: 'Full infrastructure deployment', amount: 4000, status: 'completed', dueDate: '2024-01-05' },
        { contractId: contractId(3), name: 'Documentation & Handoff', description: 'Runbooks and team training', amount: 1500, status: 'completed', dueDate: '2024-01-15' }
      ];

      // Offers
      const offers = [
        { id: 'offer_1', freelancerId: userId(1), clientId: userId(101), projectId: projectId(1), title: 'E-commerce Website Redesign', description: 'We would like to offer you this project directly based on your impressive portfolio. The scope includes frontend redesign of our e-commerce platform.', amount: 4800, type: 'fixed', startDate: '2024-02-01', status: 'pending', createdAt: '2024-01-20' },
        { id: 'offer_2', freelancerId: userId(3), clientId: userId(102), projectId: projectId(2), title: 'Mobile Fitness App', description: 'Direct invitation to work on our fitness app. We are impressed by your Flutter experience and app store track record.', amount: 10500, type: 'fixed', startDate: '2024-02-15', status: 'pending', createdAt: '2024-01-21' }
      ];

      // Connects
      const connects = [
        { userId: userId(1), balance: 80, totalUsed: 20 },
        { userId: userId(2), balance: 65, totalUsed: 35 },
        { userId: userId(3), balance: 40, totalUsed: 60 },
        { userId: userId(4), balance: 90, totalUsed: 10 },
        { userId: userId(5), balance: 55, totalUsed: 45 },
        { userId: userId(6), balance: 70, totalUsed: 30 },
        { userId: userId(7), balance: 85, totalUsed: 15 },
        { userId: userId(8), balance: 50, totalUsed: 50 }
      ];

      // Reviews (two-way)
      const reviews = [
        { reviewerId: userId(101), revieweeId: userId(7), projectId: projectId(9), rating: 5, comment: 'Exceptional work on our AWS infrastructure. Everything was delivered on time and under budget. The documentation is outstanding.', createdAt: '2024-01-20', type: 'client_to_freelancer' },
        { reviewerId: userId(7), revieweeId: userId(101), projectId: projectId(9), rating: 5, comment: 'Great client to work with. Clear requirements, prompt payments, and excellent communication throughout the project.', createdAt: '2024-01-21', type: 'freelancer_to_client' },
        { reviewerId: userId(101), revieweeId: userId(2), projectId: projectId(5), rating: 5, comment: 'Sarah transformed our dashboard completely. User engagement increased 40% within the first month of launch.', createdAt: '2024-02-01', type: 'client_to_freelancer' },
        { reviewerId: userId(2), revieweeId: userId(101), projectId: projectId(5), rating: 5, comment: 'Professional client with clear vision. Provided all necessary assets and feedback promptly. Would love to work together again.', createdAt: '2024-02-02', type: 'freelancer_to_client' },
        { reviewerId: userId(102), revieweeId: userId(4), projectId: projectId(4), rating: 4, comment: 'Great content strategy and execution. Traffic is growing steadily. Would hire again for our other blogs.', createdAt: '2024-02-15', type: 'client_to_freelancer' },
        { reviewerId: userId(4), revieweeId: userId(102), projectId: projectId(4), rating: 5, comment: 'Excellent client! Very organized and provides detailed briefs. Payment is always on time. Highly recommended.', createdAt: '2024-02-16', type: 'freelancer_to_client' },
        { reviewerId: userId(103), revieweeId: userId(6), projectId: projectId(3), rating: 5, comment: 'The brand identity exceeded our expectations. Priya understood our vision perfectly and delivered a modern, trustworthy brand.', createdAt: '2024-02-20', type: 'client_to_freelancer' },
        { reviewerId: userId(6), revieweeId: userId(103), projectId: projectId(3), rating: 4, comment: 'Good client with interesting project. Would have appreciated more detailed feedback during the revision rounds.', createdAt: '2024-02-21', type: 'freelancer_to_client' },
        { reviewerId: userId(104), revieweeId: userId(1), projectId: projectId(1), rating: 5, comment: 'Alex is a top-tier developer. Clean code, great communication, and delivered ahead of schedule.', createdAt: '2024-03-01', type: 'client_to_freelancer' },
        { reviewerId: userId(1), revieweeId: userId(104), projectId: projectId(1), rating: 5, comment: 'Fantastic client! Clear requirements, fast responses, and fair compensation. One of the best clients I have worked with.', createdAt: '2024-03-02', type: 'freelancer_to_client' }
      ];

      // Messages
      const messages = [
        { conversationId: 'conv_1_101', senderId: userId(101), receiverId: userId(1), content: 'Hi Alex, thanks for your proposal on the e-commerce project. Can we schedule a call to discuss the technical approach?', timestamp: '2024-01-12T10:00:00Z', read: true },
        { conversationId: 'conv_1_101', senderId: userId(1), receiverId: userId(101), content: 'Absolutely! I am available tomorrow at 2 PM EST or Thursday morning. Which works better for you?', timestamp: '2024-01-12T14:30:00Z', read: true },
        { conversationId: 'conv_1_101', senderId: userId(101), receiverId: userId(1), content: 'Thursday morning works. I will send a calendar invite. Looking forward to it!', timestamp: '2024-01-12T16:00:00Z', read: false },
        { conversationId: 'conv_2_102', senderId: userId(102), receiverId: userId(3), content: 'Marcus, your Flutter experience is impressive. Have you worked with Firebase Cloud Messaging before?', timestamp: '2024-01-14T09:00:00Z', read: true },
        { conversationId: 'conv_2_102', senderId: userId(3), receiverId: userId(102), content: 'Yes, I have implemented FCM in 4 projects including push notifications and silent data messages. I can show you examples.', timestamp: '2024-01-14T11:00:00Z', read: false }
      ];

      // Notifications
      const notifications = [
        { userId: userId(1), type: 'proposal', message: 'Your proposal for "E-commerce Website Redesign" has been viewed by the client', link: '#/projects/proj_1', read: false, createdAt: '2024-01-13T10:00:00Z' },
        { userId: userId(1), type: 'message', message: 'New message from TechCorp Inc.', link: '#/messages', read: false, createdAt: '2024-01-12T16:00:00Z' },
        { userId: userId(1), type: 'offer', message: 'You have received a direct offer from TechCorp Inc.', link: '#/offers', read: false, createdAt: '2024-01-20T09:00:00Z' },
        { userId: userId(2), type: 'hire', message: 'You have been hired for "SaaS Dashboard UI Design"', link: '#/contracts', read: false, createdAt: '2024-01-10T09:00:00Z' },
        { userId: userId(3), type: 'proposal', message: 'New project matching your skills: "Mobile Fitness App"', link: '#/projects/proj_2', read: true, createdAt: '2024-01-13T08:00:00Z' },
        { userId: userId(3), type: 'offer', message: 'You have received a direct offer from StartupXYZ', link: '#/offers', read: false, createdAt: '2024-01-21T10:00:00Z' }
      ];

      // Activities
      const activities = [
        { userId: userId(1), action: 'submitted_proposal', details: 'Submitted proposal for E-commerce Website Redesign', timestamp: '2024-01-11T10:00:00Z' },
        { userId: userId(1), action: 'profile_update', details: 'Updated portfolio with new project', timestamp: '2024-01-10T15:00:00Z' },
        { userId: userId(1), action: 'received_offer', details: 'Received direct offer from TechCorp Inc.', timestamp: '2024-01-20T09:00:00Z' },
        { userId: userId(2), action: 'hired', details: 'Hired for SaaS Dashboard UI Design', timestamp: '2024-01-10T09:00:00Z' },
        { userId: userId(101), action: 'posted_project', details: 'Posted new project: E-commerce Website Redesign', timestamp: '2024-01-10T08:00:00Z' },
        { userId: userId(101), action: 'sent_offer', details: 'Sent direct offer to Alex Chen', timestamp: '2024-01-20T09:00:00Z' }
      ];

      // Seed all data
      for (const user of allUsers) await DB.add(CONFIG.STORES.USERS, user);
      for (const profile of profiles) await DB.add(CONFIG.STORES.PROFILES, profile);
      for (const project of projects) await DB.add(CONFIG.STORES.PROJECTS, project);
      for (const proposal of proposals) await DB.add(CONFIG.STORES.PROPOSALS, proposal);
      for (const message of messages) await DB.add(CONFIG.STORES.MESSAGES, message);
      for (const review of reviews) await DB.add(CONFIG.STORES.REVIEWS, review);
      for (const notif of notifications) await DB.add(CONFIG.STORES.NOTIFICATIONS, notif);
      for (const activity of activities) await DB.add(CONFIG.STORES.ACTIVITIES, activity);
      for (const contract of contracts) await DB.add(CONFIG.STORES.CONTRACTS, contract);
      for (const milestone of milestones) await DB.add(CONFIG.STORES.MILESTONES, milestone);
      for (const offer of offers) await DB.add(CONFIG.STORES.OFFERS, offer);
      for (const connect of connects) await DB.add(CONFIG.STORES.CONNECTS, connect);

      localStorage.setItem('fh_data_seeded', 'true');
    }
  };

  // ==========================================
  // UTILITY FUNCTIONS
  // ==========================================
  const Utils = {
    generateId() {
      return 'fh_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    },

    formatDate(dateStr, options = {}) {
      const d = new Date(dateStr);
      const defaults = { year: 'numeric', month: 'short', day: 'numeric' };
      return d.toLocaleDateString('en-US', { ...defaults, ...options });
    },

    formatCurrency(amount) {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(amount);
    },

    formatRelativeTime(dateStr) {
      const diff = Date.now() - new Date(dateStr).getTime();
      const minutes = Math.floor(diff / 60000);
      const hours = Math.floor(diff / 3600000);
      const days = Math.floor(diff / 86400000);

      if (minutes < 1) return 'Just now';
      if (minutes < 60) return `${minutes}m ago`;
      if (hours < 24) return `${hours}h ago`;
      if (days < 7) return `${days}d ago`;
      return this.formatDate(dateStr);
    },

    escapeHtml(str) {
      if (!str) return '';
      const div = document.createElement('div');
      div.textContent = str;
      return div.innerHTML;
    },

    getInitials(name) {
      return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    },

    debounce(fn, ms) {
      let timeout;
      return (...args) => {
        clearTimeout(timeout);
        timeout = setTimeout(() => fn(...args), ms);
      };
    },

    validateEmail(email) {
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    },

    calculateRating(reviews) {
      if (!reviews || !reviews.length) return 0;
      return (reviews.reduce((a, b) => a + b.rating, 0) / reviews.length).toFixed(1);
    },

    slugify(text) {
      return text.toLowerCase().replace(/[^\w ]+/g, '').replace(/ +/g, '-');
    },

    getFileIcon(filename) {
      const ext = filename.split('.').pop().toLowerCase();
      const icons = {
        pdf: 'fa-file-pdf', doc: 'fa-file-word', docx: 'fa-file-word',
        xls: 'fa-file-excel', xlsx: 'fa-file-excel', ppt: 'fa-file-powerpoint',
        jpg: 'fa-file-image', jpeg: 'fa-file-image', png: 'fa-file-image',
        gif: 'fa-file-image', svg: 'fa-file-image', zip: 'fa-file-archive',
        mp4: 'fa-file-video', mp3: 'fa-file-audio', txt: 'fa-file-alt'
      };
      return icons[ext] || 'fa-file';
    },

    truncate(str, len) {
      if (!str || str.length <= len) return str;
      return str.substring(0, len) + '...';
    }
  };

  // ==========================================
  // UI COMPONENTS
  // ==========================================
  const Components = {
    renderNavbar() {
      const isLoggedIn = !!State.user;
      const unreadCount = State.unreadCount;

      return `
        <div class="navbar-brand">
          <button class="nav-btn mobile-menu-btn" onclick="App.toggleMobileSidebar()" aria-label="Toggle menu">
            <i class="fas fa-bars"></i>
          </button>
          <a href="#/" style="display:flex;align-items:center;gap:var(--space-3);color:var(--primary-600);">
            <i class="fas fa-briefcase"></i>
            <span>FreelanceHub</span>
          </a>
        </div>

        <div class="navbar-search">
          <i class="fas fa-search"></i>
          <input type="text" placeholder="Search projects, freelancers, skills..." id="global-search" onkeydown="if(event.key==='Enter') App.handleGlobalSearch(this.value)">
        </div>

        <div class="navbar-actions">
          ${isLoggedIn ? `
            <button class="nav-btn" onclick="App.showNotifications()" aria-label="Notifications">
              <i class="fas fa-bell"></i>
              ${unreadCount > 0 ? `<span class="badge">${unreadCount}</span>` : ''}
            </button>
            <button class="nav-btn" onclick="App.navigate('/messages')" aria-label="Messages">
              <i class="fas fa-envelope"></i>
            </button>
            <div class="user-avatar" onclick="App.toggleUserMenu()" title="${State.user.name}">
              ${Utils.getInitials(State.user.name)}
            </div>
          ` : `
            <a href="#/login" class="btn btn-ghost">Log In</a>
            <a href="#/register" class="btn btn-primary">Sign Up</a>
          `}
        </div>
      `;
    },

    renderSidebar() {
      const isLoggedIn = !!State.user;
      const role = State.user?.role;

      const guestLinks = [
        { path: '/', icon: 'fa-home', label: 'Home' },
        { path: '/about', icon: 'fa-info-circle', label: 'About' },
        { path: '/services', icon: 'fa-cogs', label: 'Services' },
        { path: '/freelancers', icon: 'fa-users', label: 'Find Freelancers' },
        { path: '/projects', icon: 'fa-folder-open', label: 'Find Projects' }
      ];

      const freelancerLinks = [
        { path: '/dashboard', icon: 'fa-chart-line', label: 'Dashboard' },
        { path: '/projects', icon: 'fa-folder-open', label: 'Find Projects' },
        { path: '/proposals', icon: 'fa-file-alt', label: 'My Proposals' },
        { path: '/contracts', icon: 'fa-file-contract', label: 'My Jobs' },
        { path: '/offers', icon: 'fa-handshake', label: 'Offers' },
        { path: '/messages', icon: 'fa-comments', label: 'Messages' },
        { path: '/saved', icon: 'fa-bookmark', label: 'Saved Projects' }
      ];

      const clientLinks = [
        { path: '/dashboard', icon: 'fa-chart-line', label: 'Dashboard' },
        { path: '/projects/post', icon: 'fa-plus-circle', label: 'Post Project' },
        { path: '/projects/manage', icon: 'fa-tasks', label: 'My Projects' },
        { path: '/contracts', icon: 'fa-file-contract', label: 'Contracts' },
        { path: '/proposals', icon: 'fa-file-alt', label: 'Proposals' },
        { path: '/freelancers', icon: 'fa-users', label: 'Find Freelancers' },
        { path: '/messages', icon: 'fa-comments', label: 'Messages' },
        { path: '/favorites', icon: 'fa-heart', label: 'Favorites' }
      ];

      let links = guestLinks;
      if (role === 'freelancer') links = freelancerLinks;
      if (role === 'client') links = clientLinks;

      const currentPath = window.location.hash.slice(1) || '/';

      const navItems = links.map(link => {
        const isActive = currentPath === link.path || (link.path !== '/' && currentPath.startsWith(link.path));
        return `
          <a href="#${link.path}" class="nav-item ${isActive ? 'active' : ''}" onclick="App.navigate('${link.path}')">
            <i class="fas ${link.icon}"></i>
            <span>${link.label}</span>
          </a>
        `;
      }).join('');

      return `
        ${isLoggedIn ? `
          <div class="sidebar-header">
            <div class="sidebar-user">
              <div class="avatar">${Utils.getInitials(State.user.name)}</div>
              <div class="info">
                <div class="name">${Utils.escapeHtml(State.user.name)}</div>
                <div class="role">${role}</div>
              </div>
            </div>
          </div>
        ` : ''}

        <nav class="nav-section">
          ${!isLoggedIn ? '<div class="nav-section-title">Discover</div>' : '<div class="nav-section-title">Menu</div>'}
          ${navItems}
        </nav>

        <div class="sidebar-footer">
          <button class="theme-toggle" onclick="App.toggleTheme()">
            <i class="fas ${State.theme === 'dark' ? 'fa-sun' : 'fa-moon'}"></i>
            <span>${State.theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
          </button>
        </div>
      `;
    },

    renderMobileNav() {
      const isLoggedIn = !!State.user;
      const role = State.user?.role;
      const currentPath = window.location.hash.slice(1) || '/';

      const guestItems = [
        { path: '/', icon: 'fa-home', label: 'Home' },
        { path: '/projects', icon: 'fa-folder-open', label: 'Projects' },
        { path: '/freelancers', icon: 'fa-users', label: 'Talent' },
        { path: '/login', icon: 'fa-sign-in-alt', label: 'Login' }
      ];

      const freelancerItems = [
        { path: '/dashboard', icon: 'fa-chart-line', label: 'Dashboard' },
        { path: '/projects', icon: 'fa-search', label: 'Find' },
        { path: '/contracts', icon: 'fa-file-contract', label: 'Jobs' },
        { path: '/messages', icon: 'fa-comments', label: 'Messages' },
        { path: '/profile', icon: 'fa-user', label: 'Profile' }
      ];

      const clientItems = [
        { path: '/dashboard', icon: 'fa-chart-line', label: 'Dashboard' },
        { path: '/projects/post', icon: 'fa-plus', label: 'Post' },
        { path: '/contracts', icon: 'fa-file-contract', label: 'Contracts' },
        { path: '/messages', icon: 'fa-comments', label: 'Messages' },
        { path: '/profile', icon: 'fa-user', label: 'Profile' }
      ];

      let items = guestItems;
      if (role === 'freelancer') items = freelancerItems;
      if (role === 'client') items = clientItems;

      return items.map(item => {
        const isActive = currentPath === item.path || (item.path !== '/' && currentPath.startsWith(item.path));
        return `
          <a href="#${item.path}" class="mobile-nav-item ${isActive ? 'active' : ''}" onclick="App.navigate('${item.path}')">
            <i class="fas ${item.icon}"></i>
            <span>${item.label}</span>
          </a>
        `;
      }).join('');
    },

    renderStars(rating) {
      const full = Math.floor(rating);
      const half = rating % 1 >= 0.5;
      let html = '';
      for (let i = 0; i < 5; i++) {
        if (i < full) html += '<i class="fas fa-star"></i>';
        else if (i === full && half) html += '<i class="fas fa-star-half-alt"></i>';
        else html += '<i class="far fa-star empty"></i>';
      }
      return html;
    },

    renderSkillTags(skills, limit = 5) {
      if (!skills || !skills.length) return '';
      const display = skills.slice(0, limit);
      const remaining = skills.length - limit;
      return display.map(s => `<span class="badge badge-primary">${Utils.escapeHtml(s)}</span>`).join('') + 
        (remaining > 0 ? `<span class="badge badge-outline">+${remaining}</span>` : '');
    },

    renderEmptyState(icon, title, message) {
      return `
        <div class="empty-state">
          <i class="fas ${icon}"></i>
          <h3>${title}</h3>
          <p>${message}</p>
        </div>
      `;
    },

    toast(message, type = 'info', title = '') {
      const container = document.getElementById('toast-container');
      const id = 'toast_' + Date.now();
      const icons = { success: 'fa-check-circle', error: 'fa-times-circle', info: 'fa-info-circle', warning: 'fa-exclamation-triangle' };
      const titles = { success: 'Success', error: 'Error', info: 'Info', warning: 'Warning' };

      const toast = document.createElement('div');
      toast.className = 'toast';
      toast.id = id;
      toast.innerHTML = `
        <div class="toast-icon ${type}"><i class="fas ${icons[type]}"></i></div>
        <div class="toast-content">
          <div class="toast-title">${title || titles[type]}</div>
          <div class="toast-message">${message}</div>
        </div>
        <button class="btn btn-ghost btn-sm" onclick="App.dismissToast('${id}')" style="padding:0;width:24px;height:24px;"><i class="fas fa-times"></i></button>
      `;

      container.appendChild(toast);
      setTimeout(() => App.dismissToast(id), 4000);
    },

    modal(title, content, footer = '') {
      const overlay = document.getElementById('modal-overlay');
      overlay.innerHTML = `
        <div class="modal" role="dialog" aria-modal="true">
          <div class="modal-header">
            <h3>${title}</h3>
            <button class="modal-close" onclick="App.closeModal()"><i class="fas fa-times"></i></button>
          </div>
          <div class="modal-body">${content}</div>
          ${footer ? `<div class="modal-footer">${footer}</div>` : ''}
        </div>
      `;
      overlay.classList.add('active');
      overlay.setAttribute('aria-hidden', 'false');
    },

    renderChartBar(data, labels, title) {
      const max = Math.max(...data);
      const barWidth = 36;
      const gap = 16;
      const chartWidth = data.length * (barWidth + gap) + gap;
      const chartHeight = 220;
      const padding = 30;

      let bars = '';
      data.forEach((val, i) => {
        const height = max > 0 ? (val / max) * (chartHeight - padding * 2) : 0;
        const x = gap + i * (barWidth + gap);
        const y = chartHeight - padding - height;
        const hue = parseInt(State.accent || 239);
        const color = `hsl(${hue}, 70%, ${55 + (i % 3) * 8}%)`;
        bars += `<rect class="chart-bar" x="${x}" y="${y}" width="${barWidth}" height="${height}" rx="4" fill="${color}" data-value="${val}" data-label="${labels[i]}"/>`;
      });

      return `
        <div class="chart-container">
          <div class="chart-header">
            <div class="chart-title">${title}</div>
          </div>
          <svg class="chart-svg" viewBox="0 0 ${chartWidth} ${chartHeight}" style="height:220px;">
            ${bars}
          </svg>
        </div>
      `;
    },

    renderChartLine(data, labels, title) {
      const max = Math.max(...data);
      const min = Math.min(...data);
      const range = max - min || 1;
      const chartWidth = 600;
      const chartHeight = 220;
      const padding = 40;

      const points = data.map((val, i) => {
        const x = padding + (i / (data.length - 1)) * (chartWidth - padding * 2);
        const y = chartHeight - padding - ((val - min) / range) * (chartHeight - padding * 2);
        return `${x},${y}`;
      }).join(' ');

      const areaPoints = `${padding},${chartHeight - padding} ${points} ${chartWidth - padding},${chartHeight - padding}`;

      return `
        <div class="chart-container">
          <div class="chart-header">
            <div class="chart-title">${title}</div>
          </div>
          <svg class="chart-svg" viewBox="0 0 ${chartWidth} ${chartHeight}" style="height:220px;">
            <polygon class="chart-area" points="${areaPoints}" fill="var(--primary-500)"/>
            <polyline class="chart-line" points="${points}" stroke="var(--primary-600)"/>
            ${data.map((val, i) => {
              const x = padding + (i / (data.length - 1)) * (chartWidth - padding * 2);
              const y = chartHeight - padding - ((val - min) / range) * (chartHeight - padding * 2);
              return `<circle cx="${x}" cy="${y}" r="4" fill="var(--primary-600)" stroke="var(--bg-surface)" stroke-width="2"/>`;
            }).join('')}
          </svg>
        </div>
      `;
    },

    renderConnectsBadge() {
      if (!State.user || State.user.role !== 'freelancer') return '';
      return `<span class="connects-indicator"><i class="fas fa-bolt"></i> <span id="connects-count">--</span></span>`;
    },

    renderJSSBadge(jss) {
      if (!jss) return '';
      return `<span class="jss-badge"><i class="fas fa-trophy"></i> ${jss}% JSS</span>`;
    },

    renderVerifiedBadge() {
      return `<span class="verified-badge"><i class="fas fa-check-circle"></i> Verified</span>`;
    }
  };

  // ==========================================
  // PAGE RENDERERS
  // ==========================================
  const Pages = {
    async landing() {
      const users = await DB.getAll(CONFIG.STORES.USERS);
      const freelancers = users.filter(u => u.role === 'freelancer');
      const clients = users.filter(u => u.role === 'client');
      const projects = await DB.getAll(CONFIG.STORES.PROJECTS);
      const contracts = await DB.getAll(CONFIG.STORES.CONTRACTS);

      return `
        <div class="landing-hero">
          <h1>Find Top Freelancers for Your <span>Next Big Project</span></h1>
          <p>Connect with thousands of verified freelancers and clients. Post projects, submit proposals, and build your dream team — all in one powerful platform.</p>
          <div class="flex justify-center gap-3" style="flex-wrap:wrap;">
            <a href="#/projects" class="btn btn-primary btn-lg">Find Projects</a>
            <a href="#/freelancers" class="btn btn-secondary btn-lg">Find Freelancers</a>
          </div>
          <div class="hero-stats">
            <div class="hero-stat">
              <h3>${freelancers.length}+</h3>
              <p>Expert Freelancers</p>
            </div>
            <div class="hero-stat">
              <h3>${clients.length}+</h3>
              <p>Active Clients</p>
            </div>
            <div class="hero-stat">
              <h3>${projects.length}+</h3>
              <p>Projects Posted</p>
            </div>
            <div class="hero-stat">
              <h3>${contracts.length}+</h3>
              <p>Contracts Active</p>
            </div>
          </div>
        </div>

        <div style="padding:var(--space-16) var(--space-4);max-width:var(--max-content-width);margin:0 auto;">
          <div class="text-center mb-8">
            <h2 style="font-size:1.75rem;font-weight:800;margin-bottom:var(--space-4);">How It Works</h2>
            <p style="color:var(--text-secondary);max-width:600px;margin:0 auto;">Get started in minutes with our simple four-step process</p>
          </div>
          <div class="grid grid-cols-3 gap-6" style="margin-bottom:var(--space-16);">
            <div class="card text-center">
              <div class="stat-icon primary" style="margin:0 auto var(--space-4);width:56px;height:56px;font-size:1.25rem;"><i class="fas fa-user-plus"></i></div>
              <h3 style="font-size:1.125rem;font-weight:700;margin-bottom:var(--space-2);">Create Account</h3>
              <p style="color:var(--text-secondary);font-size:0.875rem;">Sign up as a freelancer or client in under 2 minutes. No credit card required.</p>
            </div>
            <div class="card text-center">
              <div class="stat-icon success" style="margin:0 auto var(--space-4);width:56px;height:56px;font-size:1.25rem;"><i class="fas fa-bullseye"></i></div>
              <h3 style="font-size:1.125rem;font-weight:700;margin-bottom:var(--space-2);">Post or Find</h3>
              <p style="color:var(--text-secondary);font-size:0.875rem;">Clients post projects with budgets. Freelancers search and submit winning proposals.</p>
            </div>
            <div class="card text-center">
              <div class="stat-icon warning" style="margin:0 auto var(--space-4);width:56px;height:56px;font-size:1.25rem;"><i class="fas fa-handshake"></i></div>
              <h3 style="font-size:1.125rem;font-weight:700;margin-bottom:var(--space-2);">Collaborate</h3>
              <p style="color:var(--text-secondary);font-size:0.875rem;">Use built-in messaging, file sharing, and milestone tracking to deliver excellence.</p>
            </div>
          </div>

          <div class="text-center mb-8">
            <h2 style="font-size:1.75rem;font-weight:800;margin-bottom:var(--space-4);">Featured Freelancers</h2>
            <p style="color:var(--text-secondary);max-width:600px;margin:0 auto;">Top-rated professionals ready for your next project</p>
          </div>
          <div class="freelancer-grid" style="margin-bottom:var(--space-16);">
            ${freelancers.slice(0, 4).map(f => `
              <div class="freelancer-card">
                <div class="header">
                  <div class="avatar avatar-lg">${Utils.getInitials(f.name)}</div>
                  <div class="info">
                    <h4>${Utils.escapeHtml(f.name)}</h4>
                    <p>${Utils.escapeHtml(f.location)}</p>
                    ${f.verified ? Components.renderVerifiedBadge() : ''}
                  </div>
                </div>
                <div class="skills mb-4">
                  ${Components.renderSkillTags(['JavaScript', 'React', 'Node.js'], 3)}
                </div>
                <div class="stats">
                  <span><i class="fas fa-star"></i> 4.9</span>
                  <span><i class="fas fa-check-circle"></i> 24 jobs</span>
                  <span><i class="fas fa-dollar-sign"></i> 85/hr</span>
                </div>
              </div>
            `).join('')}
          </div>

          <div class="card" style="background:linear-gradient(135deg,var(--primary-600),var(--primary-800));color:white;border:none;text-align:center;padding:var(--space-12);">
            <h2 style="font-size:1.75rem;font-weight:800;margin-bottom:var(--space-4);">Ready to Get Started?</h2>
            <p style="opacity:0.9;margin-bottom:var(--space-8);max-width:500px;margin-left:auto;margin-right:auto;">Join thousands of professionals already using FreelanceHub to grow their careers and businesses.</p>
            <a href="#/register" class="btn btn-lg" style="background:white;color:var(--primary-700);">Create Free Account</a>
          </div>
        </div>
      `;
    },

    async about() {
      return `
        <div style="max-width:800px;margin:0 auto;padding:var(--space-10) var(--space-4);">
          <div class="text-center mb-8">
            <h1 style="font-size:2rem;font-weight:800;margin-bottom:var(--space-4);">About FreelanceHub</h1>
            <p style="color:var(--text-secondary);font-size:1.0625rem;">Building the future of work, one project at a time.</p>
          </div>

          <div class="card mb-6">
            <h3 style="font-size:1.125rem;font-weight:700;margin-bottom:var(--space-4);">Our Mission</h3>
            <p style="color:var(--text-secondary);line-height:1.7;margin-bottom:var(--space-4);">
              FreelanceHub was created to democratize access to global talent. We believe geography should never limit opportunity. 
              Our platform connects skilled professionals with ambitious projects, fostering a community where excellence is rewarded 
              and collaboration knows no borders.
            </p>
            <p style="color:var(--text-secondary);line-height:1.7;">
              Whether you are a solo freelancer looking for your next challenge or a growing startup seeking specialized expertise, 
              FreelanceHub provides the tools, trust, and transparency needed to build successful working relationships.
            </p>
          </div>

          <div class="grid grid-cols-3 gap-4 mb-6">
            <div class="card text-center">
              <div style="font-size:2rem;font-weight:800;color:var(--primary-600);margin-bottom:var(--space-2);">2019</div>
              <p style="color:var(--text-secondary);font-size:0.875rem;">Founded</p>
            </div>
            <div class="card text-center">
              <div style="font-size:2rem;font-weight:800;color:var(--primary-600);margin-bottom:var(--space-2);">50K+</div>
              <p style="color:var(--text-secondary);font-size:0.875rem;">Projects Completed</p>
            </div>
            <div class="card text-center">
              <div style="font-size:2rem;font-weight:800;color:var(--primary-600);margin-bottom:var(--space-2);">98%</div>
              <p style="color:var(--text-secondary);font-size:0.875rem;">Satisfaction Rate</p>
            </div>
          </div>

          <div class="card">
            <h3 style="font-size:1.125rem;font-weight:700;margin-bottom:var(--space-4);">Core Values</h3>
            <div style="display:flex;flex-direction:column;gap:var(--space-4);">
              <div style="display:flex;gap:var(--space-4);align-items:flex-start;">
                <div class="stat-icon primary" style="width:44px;height:44px;font-size:1rem;"><i class="fas fa-shield-alt"></i></div>
                <div>
                  <h4 style="font-weight:700;margin-bottom:var(--space-1);font-size:0.9375rem;">Trust & Transparency</h4>
                  <p style="color:var(--text-secondary);font-size:0.875rem;">Verified profiles, clear pricing, and honest reviews create a marketplace built on integrity.</p>
                </div>
              </div>
              <div style="display:flex;gap:var(--space-4);align-items:flex-start;">
                <div class="stat-icon success" style="width:44px;height:44px;font-size:1rem;"><i class="fas fa-rocket"></i></div>
                <div>
                  <h4 style="font-weight:700;margin-bottom:var(--space-1);font-size:0.9375rem;">Excellence First</h4>
                  <p style="color:var(--text-secondary);font-size:0.875rem;">We celebrate quality over quantity, rewarding freelancers who consistently deliver outstanding work.</p>
                </div>
              </div>
              <div style="display:flex;gap:var(--space-4);align-items:flex-start;">
                <div class="stat-icon warning" style="width:44px;height:44px;font-size:1rem;"><i class="fas fa-globe"></i></div>
                <div>
                  <h4 style="font-weight:700;margin-bottom:var(--space-1);font-size:0.9375rem;">Global Community</h4>
                  <p style="color:var(--text-secondary);font-size:0.875rem;">Diverse perspectives drive innovation. Our community spans 120+ countries and every time zone.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
    },

    async services() {
      const categories = [
        { icon: 'fa-code', name: 'Web Development', desc: 'Full-stack developers, frontend specialists, and backend engineers for web applications.', count: 1240 },
        { icon: 'fa-mobile-alt', name: 'Mobile Apps', desc: 'iOS, Android, and cross-platform developers using Flutter, React Native, and Swift.', count: 856 },
        { icon: 'fa-paint-brush', name: 'UI/UX Design', desc: 'Interface designers, user researchers, and prototyping experts for digital products.', count: 932 },
        { icon: 'fa-palette', name: 'Graphic Design', desc: 'Brand identity, illustration, packaging, and marketing material designers.', count: 1105 },
        { icon: 'fa-pen-nib', name: 'Content Writing', desc: 'Copywriters, technical writers, bloggers, and content strategists.', count: 768 },
        { icon: 'fa-bullhorn', name: 'Digital Marketing', desc: 'SEO experts, social media managers, PPC specialists, and growth hackers.', count: 645 },
        { icon: 'fa-brain', name: 'Data Science', desc: 'Machine learning engineers, data analysts, and business intelligence experts.', count: 423 },
        { icon: 'fa-video', name: 'Video Editing', desc: 'Motion graphics artists, video editors, and commercial producers.', count: 534 }
      ];

      return `
        <div style="max-width:var(--max-content-width);margin:0 auto;padding:var(--space-6) var(--space-4);">
          <div class="page-header text-center">
            <h1>Our Services</h1>
            <p>Browse categories and find the perfect expertise for your project</p>
          </div>

          <div class="grid grid-cols-3 gap-4" style="margin-bottom:var(--space-10);">
            ${categories.map(cat => `
              <div class="card card-hover" style="cursor:pointer;" onclick="App.navigate('/projects?category=${encodeURIComponent(cat.name)}')">
                <div class="stat-icon primary" style="width:48px;height:48px;font-size:1.25rem;margin-bottom:var(--space-4);">
                  <i class="fas ${cat.icon}"></i>
                </div>
                <h3 style="font-size:1.0625rem;font-weight:700;margin-bottom:var(--space-2);">${cat.name}</h3>
                <p style="color:var(--text-secondary);font-size:0.875rem;margin-bottom:var(--space-4);line-height:1.6;">${cat.desc}</p>
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <span style="font-size:0.8125rem;color:var(--text-muted);">${cat.count} freelancers</span>
                  <i class="fas fa-arrow-right" style="color:var(--primary-600);"></i>
                </div>
              </div>
            `).join('')}
          </div>

          <div class="card" style="text-align:center;padding:var(--space-10);">
            <h2 style="font-size:1.375rem;font-weight:700;margin-bottom:var(--space-4);">Need Something Else?</h2>
            <p style="color:var(--text-secondary);max-width:500px;margin:0 auto var(--space-6);">Our community includes experts in over 100 specializations. Post your project and let talent come to you.</p>
            <a href="#/projects/post" class="btn btn-primary btn-lg">Post a Custom Project</a>
          </div>
        </div>
      `;
    },

    async freelancers(params = {}) {
      const allUsers = await DB.getAll(CONFIG.STORES.USERS);
      let freelancers = allUsers.filter(u => u.role === 'freelancer');
      const profiles = await DB.getAll(CONFIG.STORES.PROFILES);
      const reviews = await DB.getAll(CONFIG.STORES.REVIEWS);

      const search = (params.search || '').toLowerCase();
      const category = params.category || '';
      const minRate = parseInt(params.minRate) || 0;
      const maxRate = parseInt(params.maxRate) || 9999;
      const verifiedOnly = params.verified === 'true';

      if (search) {
        freelancers = freelancers.filter(f => {
          const profile = profiles.find(p => p.userId === f.id);
          return f.name.toLowerCase().includes(search) || 
                 (profile?.skills || []).some(s => s.toLowerCase().includes(search)) ||
                 (profile?.title || '').toLowerCase().includes(search);
        });
      }
      if (verifiedOnly) freelancers = freelancers.filter(f => f.verified);

      const categories = [...new Set(profiles.flatMap(p => p.skills || []))].slice(0, 20);

      return `
        <div style="max-width:var(--max-content-width);margin:0 auto;">
          <div class="page-header">
            <h1>Find Freelancers</h1>
            <p>Browse top-rated professionals across every skill category</p>
          </div>

          <div class="search-bar">
            <div class="search-input-wrapper">
              <i class="fas fa-search"></i>
              <input type="text" placeholder="Search by name, skill, or title..." value="${Utils.escapeHtml(search)}" 
                oninput="App.debouncedSearch(this.value, 'freelancers')">
            </div>
            <div class="filters">
              <select class="form-select" style="width:auto;" onchange="App.filterFreelancers('category', this.value)">
                <option value="">All Categories</option>
                ${categories.map(c => `<option value="${c}" ${category === c ? 'selected' : ''}>${c}</option>`).join('')}
              </select>
              <select class="form-select" style="width:auto;" onchange="App.filterFreelancers('rate', this.value)">
                <option value="">Any Rate</option>
                <option value="0-50" ${minRate === 0 && maxRate === 50 ? 'selected' : ''}>Under $50/hr</option>
                <option value="50-100" ${minRate === 50 ? 'selected' : ''}>$50 - $100/hr</option>
                <option value="100-9999" ${minRate === 100 ? 'selected' : ''}>$100+/hr</option>
              </select>
              <label style="display:flex;align-items:center;gap:var(--space-2);font-size:0.875rem;color:var(--text-secondary);white-space:nowrap;cursor:pointer;">
                <input type="checkbox" ${verifiedOnly ? 'checked' : ''} onchange="App.filterFreelancers('verified', this.checked ? 'true' : '')" style="width:18px;height:18px;"> Verified Only
              </label>
            </div>
          </div>

          <div class="freelancer-grid">
            ${freelancers.length === 0 ? Components.renderEmptyState('fa-users', 'No freelancers found', 'Try adjusting your search or filters') : ''}
            ${freelancers.map(f => {
              const profile = profiles.find(p => p.userId === f.id) || {};
              const userReviews = reviews.filter(r => r.revieweeId === f.id && r.type === 'client_to_freelancer');
              const rating = Utils.calculateRating(userReviews);
              const reviewCount = userReviews.length;

              return `
                <div class="freelancer-card">
                  <div class="header">
                    <div class="avatar avatar-lg">${Utils.getInitials(f.name)}</div>
                    <div class="info">
                      <h4>${Utils.escapeHtml(f.name)}</h4>
                      <p>${Utils.escapeHtml(profile.title || 'Freelancer')}</p>
                      <div class="stars" style="font-size:0.75rem;">${Components.renderStars(parseFloat(rating))} <span style="color:var(--text-muted);margin-left:var(--space-1);">(${reviewCount})</span></div>
                    </div>
                    <div class="rate">
                      <div class="amount">$${profile.hourlyRate || 0}</div>
                      <div class="period">per hour</div>
                    </div>
                  </div>
                  <div class="skills">
                    ${Components.renderSkillTags(profile.skills || [], 5)}
                  </div>
                  <p style="font-size:0.875rem;color:var(--text-secondary);line-height:1.6;margin-bottom:var(--space-4);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">
                    ${Utils.escapeHtml(profile.bio || '')}
                  </p>
                  <div style="display:flex;align-items:center;gap:var(--space-3);margin-bottom:var(--space-3);flex-wrap:wrap;">
                    ${f.verified ? Components.renderVerifiedBadge() : ''}
                    ${f.jss ? Components.renderJSSBadge(f.jss) : ''}
                  </div>
                  <div class="stats">
                    <span><i class="fas fa-map-marker-alt"></i> ${Utils.escapeHtml(f.location || 'Remote')}</span>
                    <span><i class="fas fa-check-circle"></i> ${profile.availability || 'Available'}</span>
                  </div>
                  <div style="margin-top:var(--space-4);display:flex;gap:var(--space-3);">
                    <a href="#/profile/${f.id}" class="btn btn-primary btn-sm btn-block">View Profile</a>
                    ${State.user?.role === 'client' ? `<button class="btn btn-secondary btn-sm" onclick="App.toggleSave('${f.id}', 'freelancer')"><i class="fas fa-heart"></i></button>` : ''}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    },

    async projects(params = {}) {
      const allProjects = await DB.getAll(CONFIG.STORES.PROJECTS);
      const allUsers = await DB.getAll(CONFIG.STORES.USERS);
      const proposals = await DB.getAll(CONFIG.STORES.PROPOSALS);

      let projects = allProjects;
      const search = (params.search || '').toLowerCase();
      const category = params.category || '';
      const status = params.status || '';
      const expLevel = params.experience || '';

      if (search) {
        projects = projects.filter(p => 
          p.title.toLowerCase().includes(search) || 
          p.description.toLowerCase().includes(search) ||
          p.skills.some(s => s.toLowerCase().includes(search))
        );
      }
      if (category) projects = projects.filter(p => p.category === category);
      if (status) projects = projects.filter(p => p.status === status);
      if (expLevel) projects = projects.filter(p => p.experienceLevel === expLevel);

      const categories = [...new Set(allProjects.map(p => p.category))];

      return `
        <div style="max-width:var(--max-content-width);margin:0 auto;">
          <div class="page-header">
            <h1>Find Projects</h1>
            <p>Discover opportunities that match your expertise and interests</p>
          </div>

          <div class="search-bar">
            <div class="search-input-wrapper">
              <i class="fas fa-search"></i>
              <input type="text" placeholder="Search projects by title, skill, or keyword..." value="${Utils.escapeHtml(search)}"
                oninput="App.debouncedSearch(this.value, 'projects')">
            </div>
            <div class="filters">
              <select class="form-select" style="width:auto;" onchange="App.filterProjects('category', this.value)">
                <option value="">All Categories</option>
                ${categories.map(c => `<option value="${c}" ${category === c ? 'selected' : ''}>${c}</option>`).join('')}
              </select>
              <select class="form-select" style="width:auto;" onchange="App.filterProjects('status', this.value)">
                <option value="">All Status</option>
                <option value="open" ${status === 'open' ? 'selected' : ''}>Open</option>
                <option value="in-progress" ${status === 'in-progress' ? 'selected' : ''}>In Progress</option>
                <option value="completed" ${status === 'completed' ? 'selected' : ''}>Completed</option>
              </select>
              <select class="form-select" style="width:auto;" onchange="App.filterProjects('experience', this.value)">
                <option value="">Any Level</option>
                <option value="entry" ${expLevel === 'entry' ? 'selected' : ''}>Entry</option>
                <option value="intermediate" ${expLevel === 'intermediate' ? 'selected' : ''}>Intermediate</option>
                <option value="expert" ${expLevel === 'expert' ? 'selected' : ''}>Expert</option>
              </select>
            </div>
          </div>

          <div class="project-list">
            ${projects.length === 0 ? Components.renderEmptyState('fa-folder-open', 'No projects found', 'Try adjusting your search or post a new project') : ''}
            ${projects.map(p => {
              const client = allUsers.find(u => u.id === p.clientId);
              const propCount = proposals.filter(prop => prop.projectId === p.id).length;
              const isSaved = false;

              return `
                <div class="project-card">
                  <div class="content">
                    <div class="meta">
                      <span class="badge badge-${p.status === 'open' ? 'success' : p.status === 'in-progress' ? 'warning' : 'primary'}">${p.status}</span>
                      <span><i class="fas fa-folder"></i> ${p.category}</span>
                      <span><i class="fas fa-clock"></i> ${Utils.formatDate(p.deadline)}</span>
                      <span><i class="fas fa-file-alt"></i> ${propCount} proposals</span>
                      <span class="badge badge-outline">${p.experienceLevel || 'Any'}</span>
                    </div>
                    <h3 onclick="App.navigate('/projects/${p.id}')">${Utils.escapeHtml(p.title)}</h3>
                    <p class="desc">${Utils.escapeHtml(p.description)}</p>
                    <div class="skills">
                      ${Components.renderSkillTags(p.skills, 6)}
                    </div>
                    <div class="footer">
                      <div class="budget">
                        ${Utils.formatCurrency(p.budgetMin)} - ${Utils.formatCurrency(p.budgetMax)}
                        <span>${p.projectType === 'hourly' ? 'Hourly' : 'Fixed Price'}</span>
                      </div>
                      <div class="actions">
                        ${State.user?.role === 'freelancer' && p.status === 'open' ? 
                          `<a href="#/projects/${p.id}" class="btn btn-primary btn-sm">Submit Proposal</a>` : ''}
                        ${State.user ? `<button class="btn btn-ghost btn-sm" onclick="App.toggleSave('${p.id}', 'project')"><i class="fas ${isSaved ? 'fa-bookmark' : 'fa-bookmark-o'}"></i></button>` : ''}
                      </div>
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    },

    async login() {
      if (State.user) { App.navigate('/dashboard'); return ''; }

      return `
        <div style="max-width:420px;margin:var(--space-16) auto;padding:0 var(--space-4);">
          <div class="text-center mb-8">
            <h1 style="font-size:1.625rem;font-weight:800;margin-bottom:var(--space-2);">Welcome Back</h1>
            <p style="color:var(--text-secondary);">Sign in to your FreelanceHub account</p>
          </div>

          <div class="card">
            <form onsubmit="App.handleLogin(event)" id="login-form">
              <div class="form-group">
                <label class="form-label">Email Address</label>
                <input type="email" class="form-input" id="login-email" placeholder="you@example.com" required>
                <div class="form-error" id="login-email-error">Please enter a valid email</div>
              </div>

              <div class="form-group">
                <label class="form-label">Password</label>
                <input type="password" class="form-input" id="login-password" placeholder="••••••••" required>
                <div class="form-error" id="login-password-error">Password is required</div>
              </div>

              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:var(--space-6);flex-wrap:wrap;gap:var(--space-2);">
                <label style="display:flex;align-items:center;gap:var(--space-2);font-size:0.875rem;color:var(--text-secondary);cursor:pointer;">
                  <input type="checkbox" style="width:16px;height:16px;accent-color:var(--primary-600);"> Remember me
                </label>
                <a href="#" style="font-size:0.875rem;color:var(--primary-600);font-weight:500;">Forgot password?</a>
              </div>

              <button type="submit" class="btn btn-primary btn-block btn-lg" style="margin-bottom:var(--space-4);">Sign In</button>

              <p style="text-align:center;font-size:0.875rem;color:var(--text-secondary);">
                Don't have an account? <a href="#/register" style="color:var(--primary-600);font-weight:600;">Sign up</a>
              </p>
            </form>

            <div style="margin-top:var(--space-6);padding-top:var(--space-6);border-top:1px solid var(--border-light);">
              <p style="text-align:center;font-size:0.75rem;color:var(--text-muted);margin-bottom:var(--space-3);">DEMO ACCOUNTS</p>
              <div style="display:flex;gap:var(--space-3);flex-wrap:wrap;">
                <button type="button" class="btn btn-secondary btn-sm btn-block" onclick="App.autoLogin('alex@demo.com')">Freelancer: alex@demo.com</button>
                <button type="button" class="btn btn-secondary btn-sm btn-block" onclick="App.autoLogin('client1@demo.com')">Client: client1@demo.com</button>
              </div>
            </div>
          </div>
        </div>
      `;
    },

    async register() {
      if (State.user) { App.navigate('/dashboard'); return ''; }

      return `
        <div style="max-width:420px;margin:var(--space-12) auto;padding:0 var(--space-4);">
          <div class="text-center mb-8">
            <h1 style="font-size:1.625rem;font-weight:800;margin-bottom:var(--space-2);">Create Account</h1>
            <p style="color:var(--text-secondary);">Join the leading freelancer marketplace</p>
          </div>

          <div class="card">
            <form onsubmit="App.handleRegister(event)" id="register-form">
              <div class="form-group">
                <label class="form-label">Full Name <span class="required">*</span></label>
                <input type="text" class="form-input" id="reg-name" placeholder="John Doe" required>
              </div>

              <div class="form-group">
                <label class="form-label">Email Address <span class="required">*</span></label>
                <input type="email" class="form-input" id="reg-email" placeholder="you@example.com" required>
                <div class="form-error" id="reg-email-error">Please enter a valid email</div>
              </div>

              <div class="form-group">
                <label class="form-label">Account Type <span class="required">*</span></label>
                <div style="display:flex;gap:var(--space-3);">
                  <label style="flex:1;padding:var(--space-4);border:2px solid var(--border-light);border-radius:var(--radius-lg);cursor:pointer;text-align:center;transition:all var(--transition-fast);" 
                    onmouseover="this.style.borderColor='var(--primary-300)'" onmouseout="this.style.borderColor='var(--border-light)'"
                    id="role-freelancer-label" onclick="App.selectRole('freelancer')">
                    <input type="radio" name="role" value="freelancer" style="display:none;">
                    <i class="fas fa-laptop-code" style="font-size:1.25rem;color:var(--primary-600);margin-bottom:var(--space-2);display:block;"></i>
                    <div style="font-weight:600;font-size:0.875rem;">Freelancer</div>
                    <div style="font-size:0.75rem;color:var(--text-muted);">Find work</div>
                  </label>
                  <label style="flex:1;padding:var(--space-4);border:2px solid var(--border-light);border-radius:var(--radius-lg);cursor:pointer;text-align:center;transition:all var(--transition-fast);"
                    onmouseover="this.style.borderColor='var(--primary-300)'" onmouseout="this.style.borderColor='var(--border-light)'"
                    id="role-client-label" onclick="App.selectRole('client')">
                    <input type="radio" name="role" value="client" style="display:none;">
                    <i class="fas fa-briefcase" style="font-size:1.25rem;color:var(--primary-600);margin-bottom:var(--space-2);display:block;"></i>
                    <div style="font-weight:600;font-size:0.875rem;">Client</div>
                    <div style="font-size:0.75rem;color:var(--text-muted);">Hire talent</div>
                  </label>
                </div>
                <div class="form-error" id="reg-role-error">Please select an account type</div>
              </div>

              <div class="form-group">
                <label class="form-label">Password <span class="required">*</span></label>
                <input type="password" class="form-input" id="reg-password" placeholder="Min 8 characters" minlength="8" required>
                <div class="form-hint">Must be at least 8 characters with letters and numbers</div>
              </div>

              <button type="submit" class="btn btn-primary btn-block btn-lg" style="margin-bottom:var(--space-4);">Create Account</button>

              <p style="text-align:center;font-size:0.875rem;color:var(--text-secondary);">
                Already have an account? <a href="#/login" style="color:var(--primary-600);font-weight:600;">Sign in</a>
              </p>
            </form>
          </div>
        </div>
      `;
    },

    async dashboard() {
      if (!State.user) { App.navigate('/login'); return ''; }

      const isFreelancer = State.user.role === 'freelancer';
      const proposals = await DB.getAll(CONFIG.STORES.PROPOSALS);
      const projects = await DB.getAll(CONFIG.STORES.PROJECTS);
      const contracts = await DB.getAll(CONFIG.STORES.CONTRACTS);
      const myProposals = proposals.filter(p => p.freelancerId === State.user.id);
      const myProjects = projects.filter(p => p.clientId === State.user.id);
      const myContracts = contracts.filter(c => 
        (isFreelancer && c.freelancerId === State.user.id) || 
        (!isFreelancer && c.clientId === State.user.id)
      );
      const activities = await DB.getAll(CONFIG.STORES.ACTIVITIES);
      const myActivities = activities.filter(a => a.userId === State.user.id).sort((a,b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, 6);

      // Stats
      const stats = isFreelancer ? [
        { icon: 'fa-file-alt', color: 'primary', label: 'Active Proposals', value: myProposals.filter(p => p.status === 'pending').length, trend: '+2 this week' },
        { icon: 'fa-file-contract', color: 'success', label: 'Active Contracts', value: myContracts.filter(c => c.status === 'active').length, trend: '2 ongoing' },
        { icon: 'fa-dollar-sign', color: 'warning', label: 'Total Earnings', value: '$12,450', trend: '+15% vs last month' },
        { icon: 'fa-star', color: 'danger', label: 'Rating', value: '4.9/5', trend: 'Top 5%' }
      ] : [
        { icon: 'fa-folder-open', color: 'primary', label: 'Active Projects', value: myProjects.filter(p => p.status === 'open' || p.status === 'in-progress').length, trend: '+1 this week' },
        { icon: 'fa-file-contract', color: 'success', label: 'Active Contracts', value: myContracts.filter(c => c.status === 'active').length, trend: '2 active' },
        { icon: 'fa-dollar-sign', color: 'warning', label: 'Total Spent', value: '$24,800', trend: 'On budget' },
        { icon: 'fa-clock', color: 'danger', label: 'Avg. Delivery', value: '12 days', trend: '-3 days vs avg' }
      ];

      // Chart data
      const earningsData = isFreelancer ? [1200, 1900, 1500, 2400, 2100, 3200, 2800] : [3000, 4500, 3200, 5100, 4800, 6200, 5500];
      const earningsLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'];

      return `
        <div style="max-width:var(--max-content-width);margin:0 auto;">
          <div class="page-header">
            <h1>Dashboard</h1>
            <p>Welcome back, ${Utils.escapeHtml(State.user.name)}. Here's what's happening.</p>
          </div>

          <div class="stats-grid">
            ${stats.map(s => `
              <div class="stat-card">
                <div class="stat-icon ${s.color}"><i class="fas ${s.icon}"></i></div>
                <div class="stat-info">
                  <h3>${s.value}</h3>
                  <p>${s.label}</p>
                  <div class="stat-trend up">${s.trend}</div>
                </div>
              </div>
            `).join('')}
          </div>

          <div class="grid grid-cols-2 gap-4" style="margin-bottom:var(--space-6);">
            ${Components.renderChartBar(earningsData, earningsLabels, isFreelancer ? 'Monthly Earnings' : 'Monthly Spend')}
            ${Components.renderChartLine([85, 78, 92, 88, 95, 90, 98], earningsLabels, 'Performance Score')}
          </div>

          <div class="grid grid-cols-3 gap-4">
            <div class="card" style="grid-column:span 2;">
              <div class="card-header">
                <div class="card-title">Recent Activity</div>
                <a href="#" class="btn btn-ghost btn-sm" onclick="App.navigate('/${isFreelancer ? 'proposals' : 'projects/manage'}')">View All</a>
              </div>
              <div class="timeline">
                ${myActivities.length === 0 ? '<p style="color:var(--text-muted);">No recent activity</p>' : ''}
                ${myActivities.map(a => `
                  <div class="timeline-item">
                    <div class="timeline-dot"></div>
                    <div class="timeline-content">
                      <div class="timeline-time">${Utils.formatRelativeTime(a.timestamp)}</div>
                      <div class="timeline-title">${Utils.escapeHtml(a.details)}</div>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>

            <div class="card">
              <div class="card-header">
                <div class="card-title">Quick Actions</div>
              </div>
              <div style="display:flex;flex-direction:column;gap:var(--space-3);">
                ${isFreelancer ? `
                  <a href="#/projects" class="btn btn-secondary btn-block" style="justify-content:flex-start;"><i class="fas fa-search"></i> Find Projects</a>
                  <a href="#/proposals" class="btn btn-secondary btn-block" style="justify-content:flex-start;"><i class="fas fa-file-alt"></i> My Proposals</a>
                  <a href="#/contracts" class="btn btn-secondary btn-block" style="justify-content:flex-start;"><i class="fas fa-file-contract"></i> My Jobs</a>
                  <a href="#/profile" class="btn btn-secondary btn-block" style="justify-content:flex-start;"><i class="fas fa-user"></i> Edit Profile</a>
                  <button class="btn btn-secondary btn-block" style="justify-content:flex-start;" onclick="App.exportProfile()"><i class="fas fa-file-pdf"></i> Export Profile</button>
                ` : `
                  <a href="#/projects/post" class="btn btn-secondary btn-block" style="justify-content:flex-start;"><i class="fas fa-plus"></i> Post Project</a>
                  <a href="#/projects/manage" class="btn btn-secondary btn-block" style="justify-content:flex-start;"><i class="fas fa-tasks"></i> Manage Projects</a>
                  <a href="#/freelancers" class="btn btn-secondary btn-block" style="justify-content:flex-start;"><i class="fas fa-search"></i> Find Freelancers</a>
                  <a href="#/messages" class="btn btn-secondary btn-block" style="justify-content:flex-start;"><i class="fas fa-envelope"></i> Messages</a>
                `}
              </div>
            </div>
          </div>
        </div>
      `;
    },

    async profileSetup() {
      if (!State.user) { App.navigate('/login'); return ''; }

      const profile = await DB.get(CONFIG.STORES.PROFILES, State.user.id) || {};
      const isFreelancer = State.user.role === 'freelancer';
      const categories = ['Web Development', 'Mobile Apps', 'UI/UX Design', 'Graphic Design', 'Content Writing', 'Digital Marketing', 'Data Science', 'Video Editing'];
      const allSkills = ['JavaScript', 'Python', 'React', 'Node.js', 'Figma', 'Photoshop', 'SEO', 'Copywriting', 'Flutter', 'Swift', 'SQL', 'Machine Learning', 'Illustrator', 'After Effects', 'WordPress', 'Shopify', 'AWS', 'Docker', 'TypeScript', 'Vue.js', 'Angular', 'MongoDB', 'PostgreSQL', 'Redis', 'GraphQL', 'REST API', 'CI/CD', 'Kubernetes', 'Terraform', 'Linux'];

      return `
        <div class="wizard-container">
          <div class="wizard-header">
            <h1>Complete Your Profile</h1>
            <p>Tell us about yourself to get the most out of FreelanceHub</p>
          </div>

          <div class="wizard-progress">
            <div class="wizard-step active">
              <div class="dot">1</div>
              <div class="label">Basic Info</div>
            </div>
            <div class="wizard-connector"></div>
            <div class="wizard-step">
              <div class="dot">2</div>
              <div class="label">${isFreelancer ? 'Skills' : 'Company'}</div>
            </div>
            <div class="wizard-connector"></div>
            <div class="wizard-step">
              <div class="dot">3</div>
              <div class="label">Portfolio</div>
            </div>
          </div>

          <div class="card wizard-body">
            <form onsubmit="App.handleProfileSetup(event)" id="profile-setup-form">
              <div class="form-group">
                <label class="form-label">Professional Title <span class="required">*</span></label>
                <input type="text" class="form-input" id="setup-title" placeholder="e.g., Full Stack Developer" value="${Utils.escapeHtml(profile.title || '')}" required>
                <div class="form-hint">This appears at the top of your profile</div>
              </div>

              <div class="form-group">
                <label class="form-label">Bio / Overview <span class="required">*</span></label>
                <textarea class="form-textarea" id="setup-bio" placeholder="Tell clients about your experience, skills, and what makes you unique..." required minlength="50">${Utils.escapeHtml(profile.bio || '')}</textarea>
                <div class="form-hint">Minimum 50 characters. Be specific about your expertise.</div>
              </div>

              <div class="form-group">
                <label class="form-label">Location <span class="required">*</span></label>
                <input type="text" class="form-input" id="setup-location" placeholder="City, Country" value="${Utils.escapeHtml(State.user.location || '')}" required>
              </div>

              ${isFreelancer ? `
                <div class="form-group">
                  <label class="form-label">Hourly Rate ($) <span class="required">*</span></label>
                  <input type="number" class="form-input" id="setup-rate" placeholder="e.g., 75" value="${profile.hourlyRate || ''}" min="1" required>
                </div>

                <div class="form-group">
                  <label class="form-label">Availability <span class="required">*</span></label>
                  <select class="form-select" id="setup-availability" required>
                    <option value="">Select availability</option>
                    <option value="full-time" ${profile.availability === 'full-time' ? 'selected' : ''}>Full-time (40+ hrs/week)</option>
                    <option value="part-time" ${profile.availability === 'part-time' ? 'selected' : ''}>Part-time (20-30 hrs/week)</option>
                    <option value="contract" ${profile.availability === 'contract' ? 'selected' : ''}>Contract / Project-based</option>
                  </select>
                </div>

                <div class="form-group">
                  <label class="form-label">Primary Category <span class="required">*</span></label>
                  <select class="form-select" id="setup-category" required>
                    <option value="">Select your primary category</option>
                    ${categories.map(c => `<option value="${c}">${c}</option>`).join('')}
                  </select>
                </div>

                <div class="form-group">
                  <label class="form-label">Skills <span class="required">*</span></label>
                  <div class="tags-input" id="setup-skill-tags">
                    ${(profile.skills || []).map(s => `<span class="tag">${Utils.escapeHtml(s)} <button type="button" onclick="this.parentElement.remove()"><i class="fas fa-times"></i></button></span>`).join('')}
                    <input type="text" placeholder="Add a skill and press Enter" onkeydown="App.handleSkillTag(event, this)">
                  </div>
                  <div class="form-hint">Add at least 3 skills. Press Enter after each skill.</div>
                </div>

                <div class="form-group">
                  <label class="form-label">Languages</label>
                  <div class="tags-input" id="setup-lang-tags">
                    ${(profile.languages || ['English']).map(l => `<span class="tag">${Utils.escapeHtml(l)} <button type="button" onclick="this.parentElement.remove()"><i class="fas fa-times"></i></button></span>`).join('')}
                    <input type="text" placeholder="Add a language and press Enter" onkeydown="App.handleSkillTag(event, this)">
                  </div>
                </div>

                <div class="form-group">
                  <label class="form-label">Education</label>
                  <div id="education-list">
                    ${(profile.education || []).map((edu, i) => `
                      <div class="card" style="margin-bottom:var(--space-3);padding:var(--space-4);">
                        <div class="grid grid-cols-2 gap-3">
                          <div class="form-group" style="margin-bottom:0;">
                            <input type="text" class="form-input edu-degree" placeholder="Degree" value="${Utils.escapeHtml(edu.degree)}">
                          </div>
                          <div class="form-group" style="margin-bottom:0;">
                            <input type="text" class="form-input edu-school" placeholder="School" value="${Utils.escapeHtml(edu.school)}">
                          </div>
                        </div>
                        <div class="form-group" style="margin-bottom:0;margin-top:var(--space-3);">
                          <input type="text" class="form-input edu-year" placeholder="Year" value="${Utils.escapeHtml(edu.year)}">
                        </div>
                      </div>
                    `).join('')}
                  </div>
                  <button type="button" class="btn btn-secondary btn-sm" onclick="App.addEducationField()">
                    <i class="fas fa-plus"></i> Add Education
                  </button>
                </div>

                <div class="form-group">
                  <label class="form-label">Work Experience</label>
                  <div id="experience-list">
                    ${(profile.experience || []).map((exp, i) => `
                      <div class="card" style="margin-bottom:var(--space-3);padding:var(--space-4);">
                        <div class="form-group" style="margin-bottom:var(--space-3);">
                          <input type="text" class="form-input exp-role" placeholder="Job Title" value="${Utils.escapeHtml(exp.role)}">
                        </div>
                        <div class="form-group" style="margin-bottom:var(--space-3);">
                          <input type="text" class="form-input exp-company" placeholder="Company" value="${Utils.escapeHtml(exp.company)}">
                        </div>
                        <div class="form-group" style="margin-bottom:0;">
                          <input type="text" class="form-input exp-period" placeholder="Period (e.g., 2020 - Present)" value="${Utils.escapeHtml(exp.period)}">
                        </div>
                      </div>
                    `).join('')}
                  </div>
                  <button type="button" class="btn btn-secondary btn-sm" onclick="App.addExperienceField()">
                    <i class="fas fa-plus"></i> Add Experience
                  </button>
                </div>
              ` : `
                <div class="form-group">
                  <label class="form-label">Company Size</label>
                  <select class="form-select" id="setup-company-size">
                    <option value="">Select company size</option>
                    <option value="1-10">1-10 employees</option>
                    <option value="11-50">11-50 employees</option>
                    <option value="51-200">51-200 employees</option>
                    <option value="201-500">201-500 employees</option>
                    <option value="500+">500+ employees</option>
                  </select>
                </div>

                <div class="form-group">
                  <label class="form-label">Industry</label>
                  <select class="form-select" id="setup-industry">
                    <option value="">Select industry</option>
                    <option value="Technology">Technology</option>
                    <option value="Software">Software</option>
                    <option value="Design">Design</option>
                    <option value="Marketing">Marketing</option>
                    <option value="Finance">Finance</option>
                    <option value="Healthcare">Healthcare</option>
                    <option value="Education">Education</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              `}

              <div class="wizard-footer">
                <button type="button" class="btn btn-secondary" onclick="App.navigate('/dashboard')">Skip for Now</button>
                <button type="submit" class="btn btn-primary">Save & Continue</button>
              </div>
            </form>
          </div>
        </div>
      `;
    },

    async profile(params = {}) {
      const userId = params.id || State.user?.id;
      if (!userId) { App.navigate('/login'); return ''; }

      const user = await DB.get(CONFIG.STORES.USERS, userId);
      const profile = await DB.get(CONFIG.STORES.PROFILES, userId);
      const reviews = await DB.getAll(CONFIG.STORES.REVIEWS);
      const allUsers = await DB.getAll(CONFIG.STORES.USERS);
      const isOwnProfile = State.user?.id === userId;
      const isFreelancer = user?.role === 'freelancer';

      if (!user) return Components.renderEmptyState('fa-user', 'Profile Not Found', 'The user you are looking for does not exist');

      const clientReviews = reviews.filter(r => r.revieweeId === userId && r.type === 'client_to_freelancer');
      const freelancerReviews = reviews.filter(r => r.revieweeId === userId && r.type === 'freelancer_to_client');
      const rating = Utils.calculateRating(clientReviews);

      return `
        <div style="max-width:900px;margin:0 auto;">
          <div class="card" style="margin-bottom:var(--space-4);position:relative;">
            ${isOwnProfile ? `<button class="btn btn-secondary btn-sm no-print" style="position:absolute;top:var(--space-4);right:var(--space-4);z-index:1;" onclick="App.editProfile()"><i class="fas fa-edit"></i> Edit</button>` : ''}

            <div style="display:flex;gap:var(--space-4);align-items:flex-start;flex-wrap:wrap;">
              <div class="avatar avatar-xl">${Utils.getInitials(user.name)}</div>
              <div style="flex:1;min-width:260px;">
                <div style="display:flex;align-items:center;gap:var(--space-2);flex-wrap:wrap;margin-bottom:var(--space-1);">
                  <h1 style="font-size:1.375rem;font-weight:800;">${Utils.escapeHtml(user.name)}</h1>
                  ${user.verified ? Components.renderVerifiedBadge() : ''}
                </div>
                <p style="color:var(--primary-600);font-weight:600;margin-bottom:var(--space-2);font-size:0.9375rem;">${Utils.escapeHtml(profile?.title || (isFreelancer ? 'Freelancer' : 'Client'))}</p>
                <div style="display:flex;gap:var(--space-4);flex-wrap:wrap;margin-bottom:var(--space-3);font-size:0.8125rem;color:var(--text-secondary);">
                  <span><i class="fas fa-map-marker-alt"></i> ${Utils.escapeHtml(user.location || 'Remote')}</span>
                  ${isFreelancer ? `<span><i class="fas fa-clock"></i> ${profile?.availability || 'Full-time'}</span>` : ''}
                  ${isFreelancer ? `<span><i class="fas fa-dollar-sign"></i> ${profile?.hourlyRate || 0}/hr</span>` : ''}
                  <span class="stars">${Components.renderStars(parseFloat(rating))} (${clientReviews.length})</span>
                </div>
                ${isFreelancer && user.jss ? Components.renderJSSBadge(user.jss) : ''}
                <p style="color:var(--text-secondary);line-height:1.7;margin-top:var(--space-3);font-size:0.9375rem;">${Utils.escapeHtml(profile?.bio || '')}</p>
              </div>
            </div>
          </div>

          ${isFreelancer ? `
            <div class="grid grid-cols-2 gap-4" style="margin-bottom:var(--space-4);">
              <div class="card">
                <div class="card-header">
                  <div class="card-title">Skills</div>
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:var(--space-2);">
                  ${(profile?.skills || []).map(s => `
                    <div style="display:flex;align-items:center;gap:var(--space-2);padding:var(--space-2) var(--space-3);background:var(--bg-hover);border-radius:var(--radius-md);font-size:0.875rem;">
                      <span>${Utils.escapeHtml(s)}</span>
                      <div class="progress-bar" style="width:50px;height:4px;">
                        <div class="fill" style="width:${70 + Math.random() * 30}%;"></div>
                      </div>
                    </div>
                  `).join('')}
                  ${(profile?.skills || []).length === 0 ? '<p style="color:var(--text-muted);">No skills listed yet</p>' : ''}
                </div>
              </div>

              <div class="card">
                <div class="card-header">
                  <div class="card-title">Languages</div>
                </div>
                <div style="display:flex;flex-direction:column;gap:var(--space-3);">
                  ${(profile?.languages || []).map(l => `
                    <div class="skill-match">
                      <span style="width:80px;font-size:0.875rem;">${Utils.escapeHtml(l)}</span>
                      <div class="bar"><div class="fill high" style="width:95%;"></div></div>
                      <span style="font-size:0.75rem;color:var(--text-muted);">Fluent</span>
                    </div>
                  `).join('')}
                  ${(profile?.languages || []).length === 0 ? '<p style="color:var(--text-muted);">No languages listed</p>' : ''}
                </div>
              </div>
            </div>

            <div class="card" style="margin-bottom:var(--space-4);">
              <div class="card-header">
                <div class="card-title">Portfolio</div>
              </div>
              <div class="grid grid-cols-2 gap-4">
                ${(profile?.portfolio || []).map(item => `
                  <div style="padding:var(--space-4);border:1px solid var(--border-light);border-radius:var(--radius-lg);transition:all var(--transition-fast);cursor:pointer;" onmouseover="this.style.borderColor='var(--primary-300)'" onmouseout="this.style.borderColor='var(--border-light)'">
                    <div style="width:100%;height:100px;background:linear-gradient(135deg,var(--primary-100),var(--primary-200));border-radius:var(--radius-md);margin-bottom:var(--space-3);display:flex;align-items:center;justify-content:center;">
                      <i class="fas fa-image" style="font-size:1.75rem;color:var(--primary-400);"></i>
                    </div>
                    <h4 style="font-weight:600;margin-bottom:var(--space-1);font-size:0.9375rem;">${Utils.escapeHtml(item.title)}</h4>
                    <p style="font-size:0.8125rem;color:var(--text-secondary);">${Utils.escapeHtml(item.desc)}</p>
                  </div>
                `).join('')}
                ${(profile?.portfolio || []).length === 0 ? '<p style="color:var(--text-muted);">No portfolio items yet</p>' : ''}
              </div>
            </div>

            <div class="card" style="margin-bottom:var(--space-4);">
              <div class="card-header">
                <div class="card-title">Education</div>
              </div>
              <div class="timeline">
                ${(profile?.education || []).map(edu => `
                  <div class="timeline-item">
                    <div class="timeline-dot"></div>
                    <div class="timeline-content">
                      <div class="timeline-title">${Utils.escapeHtml(edu.degree)}</div>
                      <div style="font-weight:600;color:var(--primary-600);font-size:0.875rem;margin-bottom:var(--space-1);">${Utils.escapeHtml(edu.school)}</div>
                      <div class="timeline-time">${edu.year}</div>
                    </div>
                  </div>
                `).join('')}
                ${(profile?.education || []).length === 0 ? '<p style="color:var(--text-muted);">No education listed yet</p>' : ''}
              </div>
            </div>

            <div class="card" style="margin-bottom:var(--space-4);">
              <div class="card-header">
                <div class="card-title">Work Experience</div>
              </div>
              <div class="timeline">
                ${(profile?.experience || []).map(exp => `
                  <div class="timeline-item">
                    <div class="timeline-dot"></div>
                    <div class="timeline-content">
                      <div class="timeline-title">${Utils.escapeHtml(exp.role)}</div>
                      <div style="font-weight:600;color:var(--primary-600);font-size:0.875rem;margin-bottom:var(--space-1);">${Utils.escapeHtml(exp.company)}</div>
                      <div class="timeline-time">${exp.period}</div>
                    </div>
                  </div>
                `).join('')}
                ${(profile?.experience || []).length === 0 ? '<p style="color:var(--text-muted);">No experience listed yet</p>' : ''}
              </div>
            </div>

            <div class="card" style="margin-bottom:var(--space-4);">
              <div class="card-header">
                <div class="card-title">Certifications</div>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:var(--space-2);">
                ${(profile?.certifications || []).map(cert => `
                  <span class="badge badge-primary"><i class="fas fa-certificate" style="margin-right:var(--space-1);"></i>${Utils.escapeHtml(cert)}</span>
                `).join('')}
                ${(profile?.certifications || []).length === 0 ? '<p style="color:var(--text-muted);">No certifications listed yet</p>' : ''}
              </div>
            </div>
          ` : `
            <div class="card" style="margin-bottom:var(--space-4);">
              <div class="card-header">
                <div class="card-title">Company Information</div>
              </div>
              <div style="display:flex;flex-direction:column;gap:var(--space-4);">
                <div style="display:flex;justify-content:space-between;align-items:center;padding:var(--space-3) 0;border-bottom:1px solid var(--border-light);">
                  <span style="color:var(--text-muted);font-size:0.875rem;">Company Size</span>
                  <span style="font-weight:600;">${user.companySize || 'Not specified'}</span>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;padding:var(--space-3) 0;border-bottom:1px solid var(--border-light);">
                  <span style="color:var(--text-muted);font-size:0.875rem;">Industry</span>
                  <span style="font-weight:600;">${user.industry || 'Not specified'}</span>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;padding:var(--space-3) 0;">
                  <span style="color:var(--text-muted);font-size:0.875rem;">Member Since</span>
                  <span style="font-weight:600;">${Utils.formatDate(user.joinedAt)}</span>
                </div>
              </div>
            </div>
          `}

          <div class="card">
            <div class="card-header">
              <div class="card-title">Reviews (${clientReviews.length + freelancerReviews.length})</div>
            </div>
            <div style="display:flex;flex-direction:column;gap:var(--space-4);">
              ${clientReviews.length > 0 ? `<div style="font-size:0.8125rem;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.05em;margin-bottom:var(--space-2);">From Clients</div>` : ''}
              ${clientReviews.map(r => {
                const reviewer = allUsers.find(u => u.id === r.reviewerId);
                return `
                  <div style="padding:var(--space-4);border:1px solid var(--border-light);border-radius:var(--radius-lg);">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:var(--space-3);flex-wrap:wrap;gap:var(--space-2);">
                      <div style="display:flex;align-items:center;gap:var(--space-3);">
                        <div class="avatar avatar-sm">${reviewer ? Utils.getInitials(reviewer.name) : '?'}</div>
                        <div>
                          <div style="font-weight:600;font-size:0.875rem;">${reviewer ? Utils.escapeHtml(reviewer.name) : 'Anonymous'}</div>
                          <div style="font-size:0.75rem;color:var(--text-muted);">${Utils.formatDate(r.createdAt)}</div>
                        </div>
                      </div>
                      <div class="stars">${Components.renderStars(r.rating)}</div>
                    </div>
                    <p style="font-size:0.875rem;color:var(--text-secondary);line-height:1.6;">${Utils.escapeHtml(r.comment)}</p>
                  </div>
                `;
              }).join('')}

              ${freelancerReviews.length > 0 ? `<div style="font-size:0.8125rem;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.05em;margin-bottom:var(--space-2);margin-top:var(--space-2);">From Freelancers</div>` : ''}
              ${freelancerReviews.map(r => {
                const reviewer = allUsers.find(u => u.id === r.reviewerId);
                return `
                  <div style="padding:var(--space-4);border:1px solid var(--border-light);border-radius:var(--radius-lg);">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:var(--space-3);flex-wrap:wrap;gap:var(--space-2);">
                      <div style="display:flex;align-items:center;gap:var(--space-3);">
                        <div class="avatar avatar-sm">${reviewer ? Utils.getInitials(reviewer.name) : '?'}</div>
                        <div>
                          <div style="font-weight:600;font-size:0.875rem;">${reviewer ? Utils.escapeHtml(reviewer.name) : 'Anonymous'}</div>
                          <div style="font-size:0.75rem;color:var(--text-muted);">${Utils.formatDate(r.createdAt)}</div>
                        </div>
                      </div>
                      <div class="stars">${Components.renderStars(r.rating)}</div>
                    </div>
                    <p style="font-size:0.875rem;color:var(--text-secondary);line-height:1.6;">${Utils.escapeHtml(r.comment)}</p>
                  </div>
                `;
              }).join('')}

              ${clientReviews.length === 0 && freelancerReviews.length === 0 ? '<p style="color:var(--text-muted);">No reviews yet</p>' : ''}
            </div>
          </div>
        </div>
      `;
    },

    async postProject() {
      if (!State.user || State.user.role !== 'client') { App.navigate('/dashboard'); return ''; }

      const categories = ['Web Development', 'Mobile Apps', 'UI/UX Design', 'Graphic Design', 'Content Writing', 'Digital Marketing', 'Data Science', 'Video Editing'];

      return `
        <div style="max-width:700px;margin:0 auto;">
          <div class="page-header">
            <h1>Post a New Project</h1>
            <p>Describe your project and attract top freelancers</p>
          </div>

          <div class="card">
            <form onsubmit="App.handlePostProject(event)" id="post-project-form">
              <div class="form-group">
                <label class="form-label">Project Title <span class="required">*</span></label>
                <input type="text" class="form-input" id="proj-title" placeholder="e.g., E-commerce Website Redesign" required maxlength="100">
                <div class="form-hint">Be specific and concise (max 100 characters)</div>
              </div>

              <div class="grid grid-cols-2 gap-4">
                <div class="form-group">
                  <label class="form-label">Category <span class="required">*</span></label>
                  <select class="form-select" id="proj-category" required>
                    <option value="">Select a category</option>
                    ${categories.map(c => `<option value="${c}">${c}</option>`).join('')}
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Project Type <span class="required">*</span></label>
                  <select class="form-select" id="proj-type" required>
                    <option value="fixed">Fixed Price</option>
                    <option value="hourly">Hourly Rate</option>
                  </select>
                </div>
              </div>

              <div class="form-group">
                <label class="form-label">Description <span class="required">*</span></label>
                <textarea class="form-textarea" id="proj-desc" placeholder="Describe your project requirements, goals, and deliverables..." required minlength="50"></textarea>
                <div class="form-hint">Minimum 50 characters. Include scope, timeline, and expected deliverables.</div>
              </div>

              <div class="grid grid-cols-2 gap-4">
                <div class="form-group">
                  <label class="form-label">Budget Min ($) <span class="required">*</span></label>
                  <input type="number" class="form-input" id="proj-budget-min" placeholder="1000" min="1" required>
                </div>
                <div class="form-group">
                  <label class="form-label">Budget Max ($) <span class="required">*</span></label>
                  <input type="number" class="form-input" id="proj-budget-max" placeholder="5000" min="1" required>
                </div>
              </div>

              <div class="form-group">
                <label class="form-label">Experience Level <span class="required">*</span></label>
                <select class="form-select" id="proj-experience" required>
                  <option value="">Select level</option>
                  <option value="entry">Entry Level</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="expert">Expert</option>
                </select>
              </div>

              <div class="form-group">
                <label class="form-label">Required Skills</label>
                <div class="tags-input" id="skill-tags">
                  <input type="text" placeholder="Add a skill and press Enter" onkeydown="App.handleSkillTag(event, this)">
                </div>
                <div class="form-hint">Press Enter to add skills like JavaScript, Figma, SEO</div>
              </div>

              <div class="form-group">
                <label class="form-label">Deadline <span class="required">*</span></label>
                <input type="date" class="form-input" id="proj-deadline" required>
              </div>

              <div style="display:flex;gap:var(--space-3);justify-content:flex-end;margin-top:var(--space-6);flex-wrap:wrap;">
                <button type="button" class="btn btn-secondary" onclick="App.navigate('/dashboard')">Cancel</button>
                <button type="submit" class="btn btn-primary">Post Project</button>
              </div>
            </form>
          </div>
        </div>
      `;
    },

    async manageProjects() {
      if (!State.user || State.user.role !== 'client') { App.navigate('/dashboard'); return ''; }

      const projects = await DB.getAll(CONFIG.STORES.PROJECTS);
      const myProjects = projects.filter(p => p.clientId === State.user.id).sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));

      return `
        <div style="max-width:var(--max-content-width);margin:0 auto;">
          <div class="page-header" style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:var(--space-4);">
            <div>
              <h1>My Projects</h1>
              <p>Manage your posted projects and track progress</p>
            </div>
            <a href="#/projects/post" class="btn btn-primary"><i class="fas fa-plus"></i> Post New</a>
          </div>

          <div class="card">
            <div class="table-container">
              <table class="table table-mobile-cards">
                <thead>
                  <tr>
                    <th>Project</th>
                    <th>Status</th>
                    <th>Budget</th>
                    <th>Proposals</th>
                    <th>Deadline</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${myProjects.map(p => `
                    <tr>
                      <td data-label="Project">
                        <div class="cell-user">
                          <div>
                            <div class="name">${Utils.escapeHtml(p.title)}</div>
                            <div class="meta">${p.category}</div>
                          </div>
                        </div>
                      </td>
                      <td data-label="Status"><span class="badge badge-${p.status === 'open' ? 'success' : p.status === 'in-progress' ? 'warning' : 'primary'}">${p.status}</span></td>
                      <td data-label="Budget">${Utils.formatCurrency(p.budgetMin)} - ${Utils.formatCurrency(p.budgetMax)}</td>
                      <td data-label="Proposals">${p.proposalsCount}</td>
                      <td data-label="Deadline">${Utils.formatDate(p.deadline)}</td>
                      <td data-label="Actions">
                        <div style="display:flex;gap:var(--space-2);">
                          <a href="#/projects/${p.id}" class="btn btn-ghost btn-sm"><i class="fas fa-eye"></i></a>
                          ${p.status === 'open' ? `<button class="btn btn-ghost btn-sm" onclick="App.closeProject('${p.id}')"><i class="fas fa-times"></i></button>` : ''}
                        </div>
                      </td>
                    </tr>
                  `).join('')}
                  ${myProjects.length === 0 ? `<tr><td colspan="6" style="text-align:center;padding:var(--space-8);color:var(--text-muted);">No projects posted yet. <a href="#/projects/post" style="color:var(--primary-600);">Post your first project</a></td></tr>` : ''}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;
    },

    async projectDetail(params) {
      const project = await DB.get(CONFIG.STORES.PROJECTS, params.id);
      if (!project) return Components.renderEmptyState('fa-folder', 'Project Not Found', 'This project may have been removed or does not exist');

      const client = await DB.get(CONFIG.STORES.USERS, project.clientId);
      const proposals = await DB.getAll(CONFIG.STORES.PROPOSALS);
      const projectProposals = proposals.filter(p => p.projectId === project.id);
      const isClient = State.user?.id === project.clientId;
      const isFreelancer = State.user?.role === 'freelancer';
      const hasProposal = projectProposals.some(p => p.freelancerId === State.user?.id);
      const connects = isFreelancer ? await DB.get(CONFIG.STORES.CONNECTS, State.user.id) : null;

      return `
        <div style="max-width:900px;margin:0 auto;">
          <div class="page-header">
            <div class="meta" style="margin-bottom:var(--space-3);display:flex;gap:var(--space-2);flex-wrap:wrap;">
              <span class="badge badge-${project.status === 'open' ? 'success' : project.status === 'in-progress' ? 'warning' : 'primary'}">${project.status}</span>
              <span style="color:var(--text-muted);font-size:0.8125rem;"><i class="fas fa-folder"></i> ${project.category}</span>
              <span style="color:var(--text-muted);font-size:0.8125rem;"><i class="fas fa-clock"></i> Posted ${Utils.formatDate(project.createdAt)}</span>
              <span class="badge badge-outline">${project.experienceLevel || 'Any'}</span>
            </div>
            <h1>${Utils.escapeHtml(project.title)}</h1>
            <p style="color:var(--text-secondary);margin-top:var(--space-2);font-size:0.9375rem;">Posted by ${client ? Utils.escapeHtml(client.name) : 'Unknown'}</p>
          </div>

          <div class="grid grid-cols-3 gap-4">
            <div style="grid-column:span 2;">
              <div class="card" style="margin-bottom:var(--space-4);">
                <h3 style="font-size:1.0625rem;font-weight:700;margin-bottom:var(--space-4);">Project Description</h3>
                <p style="color:var(--text-secondary);line-height:1.8;white-space:pre-wrap;font-size:0.9375rem;">${Utils.escapeHtml(project.description)}</p>

                <div style="margin-top:var(--space-6);">
                  <h4 style="font-weight:600;margin-bottom:var(--space-3);font-size:0.8125rem;text-transform:uppercase;letter-spacing:0.05em;color:var(--text-muted);">Required Skills</h4>
                  <div style="display:flex;flex-wrap:wrap;gap:var(--space-2);">
                    ${Components.renderSkillTags(project.skills, 10)}
                  </div>
                </div>
              </div>

              ${isClient ? `
                <div class="card">
                  <div class="card-header">
                    <div class="card-title">Proposals (${projectProposals.length})</div>
                  </div>
                  ${projectProposals.length === 0 ? '<p style="color:var(--text-muted);">No proposals yet</p>' : ''}
                  ${projectProposals.map(prop => `
                    <div style="padding:var(--space-4);border:1px solid var(--border-light);border-radius:var(--radius-lg);margin-bottom:var(--space-4);">
                      <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:var(--space-3);flex-wrap:wrap;gap:var(--space-2);">
                        <div style="font-weight:700;font-size:1.0625rem;">${Utils.formatCurrency(prop.bidAmount)}</div>
                        <span class="badge badge-${prop.status === 'pending' ? 'warning' : prop.status === 'accepted' ? 'success' : 'danger'}">${prop.status}</span>
                      </div>
                      <p style="font-size:0.875rem;color:var(--text-secondary);line-height:1.6;margin-bottom:var(--space-3);">${Utils.escapeHtml(prop.coverLetter)}</p>
                      <div style="display:flex;gap:var(--space-3);font-size:0.875rem;color:var(--text-muted);margin-bottom:var(--space-3);">
                        <span><i class="fas fa-clock"></i> ${prop.deliveryTime} days delivery</span>
                      </div>
                      ${prop.status === 'pending' ? `
                        <div style="display:flex;gap:var(--space-3);flex-wrap:wrap;">
                          <button class="btn btn-primary btn-sm" onclick="App.acceptProposal('${prop.id}')">Hire Freelancer</button>
                          <button class="btn btn-ghost btn-sm" onclick="App.rejectProposal('${prop.id}')">Decline</button>
                        </div>
                      ` : ''}
                    </div>
                  `).join('')}
                </div>
              ` : ''}

              ${isFreelancer && project.status === 'open' && !hasProposal ? `
                <div class="card">
                  <div class="card-header">
                    <div class="card-title">Submit Proposal</div>
                    ${connects ? `<div>${Components.renderConnectsBadge()}</div>` : ''}
                  </div>
                  <form onsubmit="App.handleProposal(event, '${project.id}')">
                    <div class="form-group">
                      <label class="form-label">Cover Letter</label>
                      <textarea class="form-textarea" id="prop-cover" placeholder="Explain why you're the best fit for this project..." required minlength="50"></textarea>
                      <div class="form-hint">Highlight relevant experience and your approach to this project</div>
                    </div>
                    <div class="grid grid-cols-2 gap-4">
                      <div class="form-group">
                        <label class="form-label">Bid Amount ($)</label>
                        <input type="number" class="form-input" id="prop-bid" required min="1">
                      </div>
                      <div class="form-group">
                        <label class="form-label">Delivery Time (days)</label>
                        <input type="number" class="form-input" id="prop-delivery" required min="1">
                      </div>
                    </div>
                    <div style="display:flex;gap:var(--space-3);align-items:center;flex-wrap:wrap;">
                      <button type="submit" class="btn btn-primary btn-block">Submit Proposal</button>
                      <span style="font-size:0.8125rem;color:var(--text-muted);"><i class="fas fa-bolt"></i> Costs 2 connects</span>
                    </div>
                  </form>
                </div>
              ` : ''}

              ${hasProposal ? `
                <div class="card" style="background:var(--success-light);border-color:var(--success);">
                  <div style="display:flex;align-items:center;gap:var(--space-3);color:var(--success);">
                    <i class="fas fa-check-circle" style="font-size:1.5rem;"></i>
                    <div>
                      <div style="font-weight:700;">Proposal Submitted</div>
                      <div style="font-size:0.875rem;">You have already submitted a proposal for this project</div>
                    </div>
                  </div>
                </div>
              ` : ''}
            </div>

            <div>
              <div class="card" style="margin-bottom:var(--space-4);">
                <div class="card-header">
                  <div class="card-title">Project Details</div>
                </div>
                <div style="display:flex;flex-direction:column;gap:var(--space-4);">
                  <div>
                    <div style="font-size:0.75rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.05em;margin-bottom:var(--space-1);">Budget</div>
                    <div style="font-size:1.125rem;font-weight:700;">${Utils.formatCurrency(project.budgetMin)} - ${Utils.formatCurrency(project.budgetMax)}</div>
                    <div style="font-size:0.8125rem;color:var(--text-muted);">${project.projectType === 'hourly' ? 'Hourly Rate' : 'Fixed Price'}</div>
                  </div>
                  <div>
                    <div style="font-size:0.75rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.05em;margin-bottom:var(--space-1);">Deadline</div>
                    <div style="font-weight:600;">${Utils.formatDate(project.deadline)}</div>
                  </div>
                  <div>
                    <div style="font-size:0.75rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.05em;margin-bottom:var(--space-1);">Proposals</div>
                    <div style="font-weight:600;">${project.proposalsCount} received</div>
                  </div>
                  <div>
                    <div style="font-size:0.75rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.05em;margin-bottom:var(--space-1);">Experience</div>
                    <div style="font-weight:600;text-transform:capitalize;">${project.experienceLevel || 'Any'}</div>
                  </div>
                </div>
              </div>

              ${client ? `
                <div class="card">
                  <div class="card-header">
                    <div class="card-title">About Client</div>
                  </div>
                  <div style="display:flex;align-items:center;gap:var(--space-3);margin-bottom:var(--space-4);">
                    <div class="avatar">${Utils.getInitials(client.name)}</div>
                    <div>
                      <div style="font-weight:600;">${Utils.escapeHtml(client.name)}</div>
                      <div style="font-size:0.75rem;color:var(--text-muted);">${Utils.escapeHtml(client.location || '')}</div>
                    </div>
                  </div>
                  <a href="#/profile/${client.id}" class="btn btn-secondary btn-block btn-sm">View Profile</a>
                </div>
              ` : ''}
            </div>
          </div>
        </div>
      `;
    },

    async proposals() {
      if (!State.user) { App.navigate('/login'); return ''; }

      const proposals = await DB.getAll(CONFIG.STORES.PROPOSALS);
      const projects = await DB.getAll(CONFIG.STORES.PROJECTS);
      const users = await DB.getAll(CONFIG.STORES.USERS);

      let myProposals;
      if (State.user.role === 'freelancer') {
        myProposals = proposals.filter(p => p.freelancerId === State.user.id);
      } else {
        const myProjectIds = projects.filter(p => p.clientId === State.user.id).map(p => p.id);
        myProposals = proposals.filter(p => myProjectIds.includes(p.projectId));
      }

      myProposals.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));

      return `
        <div style="max-width:var(--max-content-width);margin:0 auto;">
          <div class="page-header">
            <h1>${State.user.role === 'freelancer' ? 'My Proposals' : 'Received Proposals'}</h1>
            <p>Track and manage your project proposals</p>
          </div>

          <div class="card">
            <div class="table-container">
              <table class="table table-mobile-cards">
                <thead>
                  <tr>
                    <th>Project</th>
                    ${State.user.role === 'client' ? '<th>Freelancer</th>' : ''}
                    <th>Bid</th>
                    <th>Delivery</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${myProposals.map(prop => {
                    const project = projects.find(p => p.id === prop.projectId);
                    const freelancer = users.find(u => u.id === prop.freelancerId);
                    return `
                      <tr>
                        <td data-label="Project">
                          <div class="cell-user">
                            <div>
                              <div class="name">${project ? Utils.escapeHtml(project.title) : 'Unknown'}</div>
                              <div class="meta">${project ? project.category : ''}</div>
                            </div>
                          </div>
                        </td>
                        ${State.user.role === 'client' ? `<td data-label="Freelancer">${freelancer ? Utils.escapeHtml(freelancer.name) : 'Unknown'}</td>` : ''}
                        <td data-label="Bid">${Utils.formatCurrency(prop.bidAmount)}</td>
                        <td data-label="Delivery">${prop.deliveryTime} days</td>
                        <td data-label="Status"><span class="badge badge-${prop.status === 'pending' ? 'warning' : prop.status === 'accepted' ? 'success' : 'danger'}">${prop.status}</span></td>
                        <td data-label="Date">${Utils.formatDate(prop.createdAt)}</td>
                        <td data-label="Actions">
                          <a href="#/projects/${prop.projectId}" class="btn btn-ghost btn-sm"><i class="fas fa-eye"></i></a>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                  ${myProposals.length === 0 ? `<tr><td colspan="${State.user.role === 'client' ? 7 : 6}" style="text-align:center;padding:var(--space-8);color:var(--text-muted);">No proposals yet</td></tr>` : ''}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;
    },

    async messages() {
      if (!State.user) { App.navigate('/login'); return ''; }

      const allMessages = await DB.getAll(CONFIG.STORES.MESSAGES);
      const users = await DB.getAll(CONFIG.STORES.USERS);

      // Get unique conversations
      const convMap = new Map();
      allMessages.forEach(m => {
        if (m.senderId !== State.user.id && m.receiverId !== State.user.id) return;
        const otherId = m.senderId === State.user.id ? m.receiverId : m.senderId;
        if (!convMap.has(otherId)) convMap.set(otherId, []);
        convMap.get(otherId).push(m);
      });

      const conversations = Array.from(convMap.entries()).map(([userId, msgs]) => {
        const other = users.find(u => u.id === userId);
        const lastMsg = msgs.sort((a,b) => new Date(b.timestamp) - new Date(a.timestamp))[0];
        const unread = msgs.filter(m => m.receiverId === State.user.id && !m.read).length;
        return { userId, other, lastMsg, unread };
      }).sort((a,b) => new Date(b.lastMsg.timestamp) - new Date(a.lastMsg.timestamp));

      return `
        <div style="max-width:var(--max-content-width);margin:0 auto;">
          <div class="page-header">
            <h1>Messages</h1>
            <p>Communicate with clients and freelancers</p>
          </div>

          <div class="messaging-layout">
            <div class="conversation-list">
              ${conversations.length === 0 ? '<div style="padding:var(--space-8);text-align:center;color:var(--text-muted);">No conversations yet</div>' : ''}
              ${conversations.map(c => `
                <div class="conversation-item" onclick="App.openConversation('${c.userId}')">
                  <div class="avatar avatar-sm">${c.other ? Utils.getInitials(c.other.name) : '?'}</div>
                  <div class="preview">
                    <div class="name">${c.other ? Utils.escapeHtml(c.other.name) : 'Unknown'}</div>
                    <div class="snippet">${Utils.escapeHtml(c.lastMsg.content)}</div>
                  </div>
                  <div style="text-align:right;">
                    <div class="time">${Utils.formatRelativeTime(c.lastMsg.timestamp)}</div>
                    ${c.unread > 0 ? `<div class="badge badge-danger" style="margin-top:var(--space-1);">${c.unread}</div>` : ''}
                  </div>
                </div>
              `).join('')}
            </div>
            <div class="chat-area" id="chat-area">
              <div style="display:flex;align-items:center;justify-content:center;height:100%;color:var(--text-muted);">
                <div style="text-align:center;">
                  <i class="fas fa-comments" style="font-size:2.5rem;margin-bottom:var(--space-4);opacity:0.3;"></i>
                  <p>Select a conversation to start messaging</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
    },

    async saved() {
      if (!State.user) { App.navigate('/login'); return ''; }

      const saved = await DB.getAll(CONFIG.STORES.SAVED);
      const mySaved = saved.filter(s => s.userId === State.user.id && s.type === 'project');
      const projects = await DB.getAll(CONFIG.STORES.PROJECTS);
      const savedProjects = mySaved.map(s => projects.find(p => p.id === s.itemId)).filter(Boolean);

      return `
        <div style="max-width:var(--max-content-width);margin:0 auto;">
          <div class="page-header">
            <h1>Saved Projects</h1>
            <p>Projects you've bookmarked for later</p>
          </div>

          <div class="project-list">
            ${savedProjects.length === 0 ? Components.renderEmptyState('fa-bookmark', 'No Saved Projects', 'Bookmark projects you are interested in to view them here') : ''}
            ${savedProjects.map(p => `
              <div class="project-card">
                <div class="content">
                  <div class="meta">
                    <span class="badge badge-success">${p.status}</span>
                    <span><i class="fas fa-folder"></i> ${p.category}</span>
                  </div>
                  <h3 onclick="App.navigate('/projects/${p.id}')">${Utils.escapeHtml(p.title)}</h3>
                  <p class="desc">${Utils.escapeHtml(p.description)}</p>
                  <div class="footer">
                    <div class="budget">${Utils.formatCurrency(p.budgetMin)} - ${Utils.formatCurrency(p.budgetMax)}</div>
                    <button class="btn btn-danger btn-sm" onclick="App.toggleSave('${p.id}', 'project')">Remove</button>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    },

    async favorites() {
      if (!State.user) { App.navigate('/login'); return ''; }

      const saved = await DB.getAll(CONFIG.STORES.SAVED);
      const myFav = saved.filter(s => s.userId === State.user.id && s.type === 'freelancer');
      const users = await DB.getAll(CONFIG.STORES.USERS);
      const profiles = await DB.getAll(CONFIG.STORES.PROFILES);
      const favFreelancers = myFav.map(s => users.find(u => u.id === s.itemId)).filter(Boolean);

      return `
        <div style="max-width:var(--max-content-width);margin:0 auto;">
          <div class="page-header">
            <h1>Favorite Freelancers</h1>
            <p>Freelancers you've saved for future projects</p>
          </div>

          <div class="freelancer-grid">
            ${favFreelancers.length === 0 ? Components.renderEmptyState('fa-heart', 'No Favorites', 'Save freelancers you like to quickly find them later') : ''}
            ${favFreelancers.map(f => {
              const profile = profiles.find(p => p.userId === f.id) || {};
              return `
                <div class="freelancer-card">
                  <div class="header">
                    <div class="avatar avatar-lg">${Utils.getInitials(f.name)}</div>
                    <div class="info">
                      <h4>${Utils.escapeHtml(f.name)}</h4>
                      <p>${Utils.escapeHtml(profile.title || 'Freelancer')}</p>
                    </div>
                  </div>
                  <div class="skills">
                    ${Components.renderSkillTags(profile.skills || [], 4)}
                  </div>
                  <div style="display:flex;gap:var(--space-3);margin-top:var(--space-4);">
                    <a href="#/profile/${f.id}" class="btn btn-primary btn-sm btn-block">View Profile</a>
                    <button class="btn btn-danger btn-sm" onclick="App.toggleSave('${f.id}', 'freelancer')"><i class="fas fa-trash"></i></button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    },

    async contracts() {
      if (!State.user) { App.navigate('/login'); return ''; }

      const contracts = await DB.getAll(CONFIG.STORES.CONTRACTS);
      const projects = await DB.getAll(CONFIG.STORES.PROJECTS);
      const users = await DB.getAll(CONFIG.STORES.USERS);
      const milestones = await DB.getAll(CONFIG.STORES.MILESTONES);

      const isFreelancer = State.user.role === 'freelancer';
      const myContracts = contracts.filter(c => 
        (isFreelancer && c.freelancerId === State.user.id) || 
        (!isFreelancer && c.clientId === State.user.id)
      ).sort((a,b) => new Date(b.startDate) - new Date(a.startDate));

      return `
        <div style="max-width:var(--max-content-width);margin:0 auto;">
          <div class="page-header">
            <h1>${isFreelancer ? 'My Jobs' : 'Contracts'}</h1>
            <p>Manage your active and completed contracts</p>
          </div>

          <div class="tabs">
            <button class="tab-btn active" onclick="App.filterContracts('all')">All</button>
            <button class="tab-btn" onclick="App.filterContracts('active')">Active</button>
            <button class="tab-btn" onclick="App.filterContracts('completed')">Completed</button>
          </div>

          <div class="project-list">
            ${myContracts.length === 0 ? Components.renderEmptyState('fa-file-contract', 'No Contracts Yet', isFreelancer ? 'Submit proposals to get hired' : 'Hire freelancers to create contracts') : ''}
            ${myContracts.map(c => {
              const otherUser = users.find(u => u.id === (isFreelancer ? c.clientId : c.freelancerId));
              const project = projects.find(p => p.id === c.projectId);
              const contractMilestones = milestones.filter(m => m.contractId === c.id);
              const completedMs = contractMilestones.filter(m => m.status === 'completed').length;
              const progress = contractMilestones.length > 0 ? Math.round((completedMs / contractMilestones.length) * 100) : 0;

              return `
                <div class="card" style="margin-bottom:var(--space-4);">
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:var(--space-4);flex-wrap:wrap;gap:var(--space-2);">
                    <div>
                      <h3 style="font-size:1.0625rem;font-weight:700;margin-bottom:var(--space-1);">${Utils.escapeHtml(c.title)}</h3>
                      <div style="display:flex;gap:var(--space-3);align-items:center;flex-wrap:wrap;">
                        <span class="badge badge-${c.status === 'active' ? 'success' : 'primary'}">${c.status}</span>
                        <span style="font-size:0.8125rem;color:var(--text-muted);"><i class="fas fa-user"></i> ${otherUser ? Utils.escapeHtml(otherUser.name) : 'Unknown'}</span>
                        <span style="font-size:0.8125rem;color:var(--text-muted);"><i class="fas fa-calendar"></i> ${Utils.formatDate(c.startDate)} - ${Utils.formatDate(c.endDate)}</span>
                      </div>
                    </div>
                    <div style="text-align:right;">
                      <div style="font-size:1.25rem;font-weight:700;color:var(--primary-600);">${Utils.formatCurrency(c.totalAmount)}</div>
                      <div style="font-size:0.75rem;color:var(--text-muted);">${c.type === 'hourly' ? `$${c.hourlyRate}/hr` : 'Fixed Price'}</div>
                    </div>
                  </div>

                  <p style="color:var(--text-secondary);font-size:0.875rem;line-height:1.6;margin-bottom:var(--space-4);">${Utils.escapeHtml(c.description)}</p>

                  <div style="margin-bottom:var(--space-4);">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:var(--space-2);">
                      <span style="font-size:0.8125rem;font-weight:600;">Progress</span>
                      <span style="font-size:0.8125rem;color:var(--text-muted);">${completedMs}/${contractMilestones.length} milestones</span>
                    </div>
                    <div class="progress-bar">
                      <div class="fill" style="width:${progress}%;"></div>
                    </div>
                  </div>

                  <div style="display:flex;gap:var(--space-3);flex-wrap:wrap;">
                    <a href="#/work-room/${c.id}" class="btn btn-primary btn-sm"><i class="fas fa-door-open"></i> Work Room</a>
                    <a href="#/messages" class="btn btn-secondary btn-sm"><i class="fas fa-comment"></i> Message</a>
                    ${c.status === 'active' && !isFreelancer ? `<button class="btn btn-success btn-sm" onclick="App.completeContract('${c.id}')"><i class="fas fa-check"></i> Mark Complete</button>` : ''}
                    ${c.status === 'completed' ? `<a href="#/reviews" class="btn btn-secondary btn-sm"><i class="fas fa-star"></i> Leave Review</a>` : ''}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    },

    async contractDetail(params) {
      const contract = await DB.get(CONFIG.STORES.CONTRACTS, params.id);
      if (!contract) return Components.renderEmptyState('fa-file-contract', 'Contract Not Found', 'This contract does not exist');

      const isFreelancer = State.user?.role === 'freelancer';
      const otherUser = await DB.get(CONFIG.STORES.USERS, isFreelancer ? contract.clientId : contract.freelancerId);
      const milestones = await DB.getAll(CONFIG.STORES.MILESTONES);
      const contractMilestones = milestones.filter(m => m.contractId === contract.id);

      return `
        <div style="max-width:900px;margin:0 auto;">
          <div class="page-header">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:var(--space-3);">
              <div>
                <h1>${Utils.escapeHtml(contract.title)}</h1>
                <p style="color:var(--text-secondary);">Contract with ${otherUser ? Utils.escapeHtml(otherUser.name) : 'Unknown'}</p>
              </div>
              <span class="badge badge-${contract.status === 'active' ? 'success' : 'primary'}">${contract.status}</span>
            </div>
          </div>

          <div class="work-room">
            <div>
              <div class="card" style="margin-bottom:var(--space-4);">
                <div class="card-header">
                  <div class="card-title">Milestones</div>
                </div>
                <div class="milestone-list">
                  ${contractMilestones.map(m => `
                    <div class="milestone-item ${m.status === 'completed' ? 'completed' : ''}">
                      <div class="milestone-check" onclick="App.toggleMilestone('${m.id}')">
                        ${m.status === 'completed' ? '<i class="fas fa-check" style="font-size:0.75rem;"></i>' : ''}
                      </div>
                      <div class="milestone-info">
                        <div class="milestone-name">${Utils.escapeHtml(m.name)}</div>
                        <div class="milestone-amount">${Utils.formatCurrency(m.amount)} &middot; Due ${Utils.formatDate(m.dueDate)}</div>
                      </div>
                      ${m.status === 'completed' ? '<span class="badge badge-success">Paid</span>' : '<span class="badge badge-warning">Pending</span>'}
                    </div>
                  `).join('')}
                  ${contractMilestones.length === 0 ? '<p style="color:var(--text-muted);">No milestones defined</p>' : ''}
                </div>
              </div>

              <div class="card">
                <div class="card-header">
                  <div class="card-title">Contract Details</div>
                </div>
                <div style="display:flex;flex-direction:column;gap:var(--space-4);">
                  <div style="display:flex;justify-content:space-between;padding:var(--space-3) 0;border-bottom:1px solid var(--border-light);">
                    <span style="color:var(--text-muted);font-size:0.875rem;">Contract Type</span>
                    <span style="font-weight:600;text-transform:capitalize;">${contract.type}</span>
                  </div>
                  <div style="display:flex;justify-content:space-between;padding:var(--space-3) 0;border-bottom:1px solid var(--border-light);">
                    <span style="color:var(--text-muted);font-size:0.875rem;">Total Amount</span>
                    <span style="font-weight:600;">${Utils.formatCurrency(contract.totalAmount)}</span>
                  </div>
                  <div style="display:flex;justify-content:space-between;padding:var(--space-3) 0;border-bottom:1px solid var(--border-light);">
                    <span style="color:var(--text-muted);font-size:0.875rem;">Paid Amount</span>
                    <span style="font-weight:600;color:var(--success);">${Utils.formatCurrency(contract.paidAmount)}</span>
                  </div>
                  <div style="display:flex;justify-content:space-between;padding:var(--space-3) 0;border-bottom:1px solid var(--border-light);">
                    <span style="color:var(--text-muted);font-size:0.875rem;">Start Date</span>
                    <span style="font-weight:600;">${Utils.formatDate(contract.startDate)}</span>
                  </div>
                  <div style="display:flex;justify-content:space-between;padding:var(--space-3) 0;">
                    <span style="color:var(--text-muted);font-size:0.875rem;">End Date</span>
                    <span style="font-weight:600;">${Utils.formatDate(contract.endDate)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div class="contract-sidebar">
              <div class="contract-card">
                <div class="contract-header">
                  <div class="avatar">${otherUser ? Utils.getInitials(otherUser.name) : '?'}</div>
                  <div>
                    <div class="contract-title">${otherUser ? Utils.escapeHtml(otherUser.name) : 'Unknown'}</div>
                    <div class="contract-meta">${isFreelancer ? 'Client' : 'Freelancer'}</div>
                  </div>
                </div>
                <a href="#/messages" class="btn btn-primary btn-block btn-sm"><i class="fas fa-comment"></i> Send Message</a>
              </div>

              <div class="contract-card">
                <div class="card-header" style="margin-bottom:var(--space-3);">
                  <div class="card-title">Actions</div>
                </div>
                <div style="display:flex;flex-direction:column;gap:var(--space-3);">
                  ${contract.status === 'active' && !isFreelancer ? `
                    <button class="btn btn-success btn-block btn-sm" onclick="App.completeContract('${contract.id}')"><i class="fas fa-check"></i> Mark Complete</button>
                    <button class="btn btn-secondary btn-block btn-sm" onclick="App.addMilestone('${contract.id}')"><i class="fas fa-plus"></i> Add Milestone</button>
                  ` : ''}
                  ${contract.status === 'completed' ? `
                    <a href="#/reviews" class="btn btn-primary btn-block btn-sm"><i class="fas fa-star"></i> Leave Review</a>
                  ` : ''}
                  <button class="btn btn-ghost btn-block btn-sm" onclick="App.exportContract('${contract.id}')"><i class="fas fa-file-pdf"></i> Export Contract</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
    },

    async offers() {
      if (!State.user || State.user.role !== 'freelancer') { App.navigate('/dashboard'); return ''; }

      const offers = await DB.getAll(CONFIG.STORES.OFFERS);
      const myOffers = offers.filter(o => o.freelancerId === State.user.id).sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
      const users = await DB.getAll(CONFIG.STORES.USERS);
      const projects = await DB.getAll(CONFIG.STORES.PROJECTS);

      return `
        <div style="max-width:var(--max-content-width);margin:0 auto;">
          <div class="page-header">
            <h1>Direct Offers</h1>
            <p>Clients have invited you to work on these projects</p>
          </div>

          ${myOffers.length === 0 ? Components.renderEmptyState('fa-handshake', 'No Offers Yet', 'When clients invite you directly, offers will appear here') : ''}
          ${myOffers.map(o => {
            const client = users.find(u => u.id === o.clientId);
            const project = projects.find(p => p.id === o.projectId);
            return `
              <div class="offer-card">
                <div class="offer-header">
                  <div>
                    <div class="offer-title">${Utils.escapeHtml(o.title)}</div>
                    <div style="font-size:0.8125rem;color:var(--text-muted);margin-top:var(--space-1);">
                      <i class="fas fa-building"></i> ${client ? Utils.escapeHtml(client.name) : 'Unknown'} &middot; 
                      <i class="fas fa-calendar"></i> ${Utils.formatDate(o.createdAt)}
                    </div>
                  </div>
                  <span class="badge badge-${o.status === 'pending' ? 'warning' : o.status === 'accepted' ? 'success' : 'danger'}">${o.status}</span>
                </div>

                <p style="color:var(--text-secondary);font-size:0.875rem;line-height:1.6;margin-bottom:var(--space-4);">${Utils.escapeHtml(o.description)}</p>

                <div class="offer-details">
                  <div class="offer-detail">
                    <div class="value">${Utils.formatCurrency(o.amount)}</div>
                    <div class="label">${o.type === 'hourly' ? 'Hourly Rate' : 'Fixed Price'}</div>
                  </div>
                  <div class="offer-detail">
                    <div class="value">${Utils.formatDate(o.startDate)}</div>
                    <div class="label">Start Date</div>
                  </div>
                  <div class="offer-detail">
                    <div class="value">${project ? project.category : 'N/A'}</div>
                    <div class="label">Category</div>
                  </div>
                </div>

                ${o.status === 'pending' ? `
                  <div style="display:flex;gap:var(--space-3);flex-wrap:wrap;">
                    <button class="btn btn-success btn-sm" onclick="App.acceptOffer('${o.id}')"><i class="fas fa-check"></i> Accept Offer</button>
                    <button class="btn btn-danger btn-sm" onclick="App.declineOffer('${o.id}')"><i class="fas fa-times"></i> Decline</button>
                    <button class="btn btn-secondary btn-sm" onclick="App.navigate('/messages')"><i class="fas fa-comment"></i> Message Client</button>
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
      `;
    },

    async workRoom(params) {
      const contract = await DB.get(CONFIG.STORES.CONTRACTS, params.id);
      if (!contract) return Components.renderEmptyState('fa-door-open', 'Work Room Not Found', 'This work room does not exist');

      const isFreelancer = State.user?.role === 'freelancer';
      const otherUser = await DB.get(CONFIG.STORES.USERS, isFreelancer ? contract.clientId : contract.freelancerId);
      const milestones = await DB.getAll(CONFIG.STORES.MILESTONES);
      const contractMilestones = milestones.filter(m => m.contractId === contract.id);
      const allMessages = await DB.getAll(CONFIG.STORES.MESSAGES);
      const conversationId = [contract.freelancerId, contract.clientId].sort().join('_');
      const messages = allMessages.filter(m => m.conversationId === conversationId).sort((a,b) => new Date(a.timestamp) - new Date(b.timestamp));

      return `
        <div style="max-width:900px;margin:0 auto;">
          <div class="page-header">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:var(--space-3);">
              <div>
                <h1>Work Room</h1>
                <p style="color:var(--text-secondary);">${Utils.escapeHtml(contract.title)}</p>
              </div>
              <span class="badge badge-${contract.status === 'active' ? 'success' : 'primary'}">${contract.status}</span>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-4" style="margin-bottom:var(--space-4);">
            <div class="card">
              <div class="card-header">
                <div class="card-title">Milestones</div>
              </div>
              <div class="milestone-list">
                ${contractMilestones.map(m => `
                  <div class="milestone-item ${m.status === 'completed' ? 'completed' : ''}">
                    <div class="milestone-check" onclick="App.toggleMilestone('${m.id}')">
                      ${m.status === 'completed' ? '<i class="fas fa-check" style="font-size:0.75rem;"></i>' : ''}
                    </div>
                    <div class="milestone-info">
                      <div class="milestone-name">${Utils.escapeHtml(m.name)}</div>
                      <div class="milestone-amount">${Utils.formatCurrency(m.amount)}</div>
                    </div>
                    ${m.status === 'completed' ? '<span class="badge badge-success">Paid</span>' : '<span class="badge badge-warning">Pending</span>'}
                  </div>
                `).join('')}
              </div>
            </div>

            <div class="card" style="display:flex;flex-direction:column;max-height:500px;">
              <div class="card-header">
                <div class="card-title">Messages</div>
              </div>
              <div style="flex:1;overflow-y:auto;padding:var(--space-3);display:flex;flex-direction:column;gap:var(--space-3);margin-bottom:var(--space-3);min-height:200px;">
                ${messages.length === 0 ? '<p style="color:var(--text-muted);text-align:center;">No messages yet</p>' : ''}
                ${messages.map(m => `
                  <div class="message-bubble ${m.senderId === State.user.id ? 'sent' : 'received'}" style="max-width:85%;">
                    ${Utils.escapeHtml(m.content)}
                    <div class="message-time">${Utils.formatRelativeTime(m.timestamp)}</div>
                  </div>
                `).join('')}
              </div>
              <div style="display:flex;gap:var(--space-2);padding-top:var(--space-3);border-top:1px solid var(--border-light);">
                <input type="text" class="form-input" id="workroom-msg" placeholder="Type a message..." style="flex:1;" onkeydown="if(event.key==='Enter') App.sendWorkRoomMessage('${otherUser.id}')">
                <button class="btn btn-primary btn-sm" onclick="App.sendWorkRoomMessage('${otherUser.id}')"><i class="fas fa-paper-plane"></i></button>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <div class="card-title">Time Log</div>
            </div>
            <div class="table-container">
              <table class="table table-mobile-cards">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Description</th>
                    <th>Hours</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td data-label="Date">${Utils.formatDate(new Date().toISOString())}</td>
                    <td data-label="Description">Initial project setup and requirements review</td>
                    <td data-label="Hours">4.5</td>
                    <td data-label="Amount">${contract.type === 'hourly' ? Utils.formatCurrency(4.5 * (contract.hourlyRate || 0)) : Utils.formatCurrency(0)}</td>
                  </tr>
                  <tr>
                    <td data-label="Date">${Utils.formatDate(new Date(Date.now() - 86400000).toISOString())}</td>
                    <td data-label="Description">Design mockups and wireframes</td>
                    <td data-label="Hours">6.0</td>
                    <td data-label="Amount">${contract.type === 'hourly' ? Utils.formatCurrency(6 * (contract.hourlyRate || 0)) : Utils.formatCurrency(0)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;
    },

    async reviews() {
      if (!State.user) { App.navigate('/login'); return ''; }

      const allReviews = await DB.getAll(CONFIG.STORES.REVIEWS);
      const users = await DB.getAll(CONFIG.STORES.USERS);
      const contracts = await DB.getAll(CONFIG.STORES.CONTRACTS);

      const isFreelancer = State.user.role === 'freelancer';

      // Reviews received
      const receivedReviews = allReviews.filter(r => r.revieweeId === State.user.id);

      // Reviews given
      const givenReviews = allReviews.filter(r => r.reviewerId === State.user.id);

      // Pending reviews (completed contracts without review)
      const myContracts = contracts.filter(c => 
        c.status === 'completed' && 
        ((isFreelancer && c.freelancerId === State.user.id) || (!isFreelancer && c.clientId === State.user.id))
      );
      const pendingReviews = myContracts.filter(c => {
        const reviewExists = allReviews.some(r => r.projectId === c.projectId && r.reviewerId === State.user.id);
        return !reviewExists;
      });

      return `
        <div style="max-width:var(--max-content-width);margin:0 auto;">
          <div class="page-header">
            <h1>Reviews</h1>
            <p>Manage your feedback and ratings</p>
          </div>

          ${pendingReviews.length > 0 ? `
            <div class="card" style="margin-bottom:var(--space-6);background:var(--warning-light);border-color:var(--warning);">
              <div class="card-header">
                <div class="card-title"><i class="fas fa-clock" style="margin-right:var(--space-2);"></i> Pending Reviews (${pendingReviews.length})</div>
              </div>
              <p style="font-size:0.875rem;color:var(--text-secondary);margin-bottom:var(--space-4);">You have completed contracts waiting for your review. Leaving reviews helps build trust in the community.</p>
              <div style="display:flex;flex-direction:column;gap:var(--space-3);">
                ${pendingReviews.map(c => {
                  const otherUser = users.find(u => u.id === (isFreelancer ? c.clientId : c.freelancerId));
                  return `
                    <div style="display:flex;justify-content:space-between;align-items:center;padding:var(--space-3);background:var(--bg-surface);border-radius:var(--radius-lg);flex-wrap:wrap;gap:var(--space-2);">
                      <div>
                        <div style="font-weight:600;">${Utils.escapeHtml(c.title)}</div>
                        <div style="font-size:0.8125rem;color:var(--text-muted);">with ${otherUser ? Utils.escapeHtml(otherUser.name) : 'Unknown'}</div>
                      </div>
                      <button class="btn btn-primary btn-sm" onclick="App.showReviewModal('${c.projectId}', '${otherUser.id}')">Leave Review</button>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          ` : ''}

          <div class="tabs">
            <button class="tab-btn active" onclick="App.switchReviewTab('received')">Received (${receivedReviews.length})</button>
            <button class="tab-btn" onclick="App.switchReviewTab('given')">Given (${givenReviews.length})</button>
          </div>

          <div id="reviews-received">
            ${receivedReviews.length === 0 ? Components.renderEmptyState('fa-star', 'No Reviews Yet', 'Complete projects to start receiving reviews') : ''}
            ${receivedReviews.map(r => {
              const reviewer = users.find(u => u.id === r.reviewerId);
              return `
                <div class="card" style="margin-bottom:var(--space-4);">
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:var(--space-3);flex-wrap:wrap;gap:var(--space-2);">
                    <div style="display:flex;align-items:center;gap:var(--space-3);">
                      <div class="avatar avatar-sm">${reviewer ? Utils.getInitials(reviewer.name) : '?'}</div>
                      <div>
                        <div style="font-weight:600;font-size:0.875rem;">${reviewer ? Utils.escapeHtml(reviewer.name) : 'Anonymous'}</div>
                        <div style="font-size:0.75rem;color:var(--text-muted);">${r.type === 'client_to_freelancer' ? 'Client' : 'Freelancer'}</div>
                      </div>
                    </div>
                    <div class="stars">${Components.renderStars(r.rating)}</div>
                  </div>
                  <p style="font-size:0.875rem;color:var(--text-secondary);line-height:1.6;">${Utils.escapeHtml(r.comment)}</p>
                  <div style="font-size:0.75rem;color:var(--text-muted);margin-top:var(--space-3);">${Utils.formatDate(r.createdAt)}</div>
                </div>
              `;
            }).join('')}
          </div>

          <div id="reviews-given" style="display:none;">
            ${givenReviews.length === 0 ? Components.renderEmptyState('fa-star', 'No Reviews Given', 'You have not left any reviews yet') : ''}
            ${givenReviews.map(r => {
              const reviewee = users.find(u => u.id === r.revieweeId);
              return `
                <div class="card" style="margin-bottom:var(--space-4);">
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:var(--space-3);flex-wrap:wrap;gap:var(--space-2);">
                    <div style="display:flex;align-items:center;gap:var(--space-3);">
                      <div class="avatar avatar-sm">${reviewee ? Utils.getInitials(reviewee.name) : '?'}</div>
                      <div>
                        <div style="font-weight:600;font-size:0.875rem;">${reviewee ? Utils.escapeHtml(reviewee.name) : 'Anonymous'}</div>
                        <div style="font-size:0.75rem;color:var(--text-muted);">${r.type === 'client_to_freelancer' ? 'Freelancer' : 'Client'}</div>
                      </div>
                    </div>
                    <div class="stars">${Components.renderStars(r.rating)}</div>
                  </div>
                  <p style="font-size:0.875rem;color:var(--text-secondary);line-height:1.6;">${Utils.escapeHtml(r.comment)}</p>
                  <div style="font-size:0.75rem;color:var(--text-muted);margin-top:var(--space-3);">${Utils.formatDate(r.createdAt)}</div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    },

    async settings() {
      return `
        <div style="max-width:700px;margin:0 auto;">
          <div class="page-header">
            <h1>Settings</h1>
            <p>Customize your FreelanceHub experience</p>
          </div>

          <div class="card" style="margin-bottom:var(--space-4);">
            <div class="card-header">
              <div class="card-title">Appearance</div>
            </div>
            <div style="display:flex;flex-direction:column;gap:var(--space-4);">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <div>
                  <div style="font-weight:600;">Dark Mode</div>
                  <div style="font-size:0.875rem;color:var(--text-secondary);">Switch between light and dark themes</div>
                </div>
                <div class="toggle ${State.theme === 'dark' ? 'active' : ''}" onclick="App.toggleTheme()"></div>
              </div>

              <div style="display:flex;justify-content:space-between;align-items:center;">
                <div>
                  <div style="font-weight:600;">Accent Color</div>
                  <div style="font-size:0.875rem;color:var(--text-secondary);">Choose your primary brand color</div>
                </div>
                <div style="display:flex;gap:var(--space-2);">
                  ${[239, 200, 150, 340, 25, 120].map(hue => `
                    <button style="width:28px;height:28px;border-radius:50%;background:hsl(${hue},70%,55%);border:3px solid ${State.accent == hue ? 'var(--text-primary)' : 'transparent'};cursor:pointer;" 
                      onclick="App.setAccent('${hue}')"></button>
                  `).join('')}
                </div>
              </div>
            </div>
          </div>

          <div class="card" style="margin-bottom:var(--space-4);">
            <div class="card-header">
              <div class="card-title">Account</div>
            </div>
            <div style="display:flex;flex-direction:column;gap:var(--space-3);">
              <a href="#/profile-setup" class="btn btn-secondary btn-block" style="justify-content:flex-start;">
                <i class="fas fa-user-edit"></i> Edit Profile
              </a>
              <button class="btn btn-secondary btn-block" style="justify-content:flex-start;" onclick="App.exportProfile()">
                <i class="fas fa-file-pdf"></i> Export Profile as PDF
              </button>
              <button class="btn btn-danger btn-block" style="justify-content:flex-start;" onclick="App.logout()">
                <i class="fas fa-sign-out-alt"></i> Log Out
              </button>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <div class="card-title" style="color:var(--danger);">Danger Zone</div>
            </div>
            <p style="color:var(--text-secondary);font-size:0.875rem;margin-bottom:var(--space-4);">Clear all local data and reset the application to default state.</p>
            <button class="btn btn-danger" onclick="App.resetData()">Reset All Data</button>
          </div>
        </div>
      `;
    },

    notFound() {
      return `
        <div style="text-align:center;padding:var(--space-16) var(--space-4);">
          <i class="fas fa-compass" style="font-size:3rem;color:var(--text-muted);margin-bottom:var(--space-6);"></i>
          <h1 style="font-size:1.75rem;font-weight:800;margin-bottom:var(--space-4);">Page Not Found</h1>
          <p style="color:var(--text-secondary);margin-bottom:var(--space-8);">The page you are looking for does not exist or has been moved.</p>
          <a href="#/" class="btn btn-primary btn-lg">Go Home</a>
        </div>
      `;
    }
  };

  // ==========================================
  // ROUTER
  // ==========================================
  const Router = {
    routes: {
      '/': Pages.landing,
      '/about': Pages.about,
      '/services': Pages.services,
      '/freelancers': Pages.freelancers,
      '/projects': Pages.projects,
      '/login': Pages.login,
      '/register': Pages.register,
      '/dashboard': Pages.dashboard,
      '/profile': Pages.profile,
      '/profile/:id': Pages.profile,
      '/profile-setup': Pages.profileSetup,
      '/projects/post': Pages.postProject,
      '/projects/manage': Pages.manageProjects,
      '/projects/:id': Pages.projectDetail,
      '/proposals': Pages.proposals,
      '/messages': Pages.messages,
      '/saved': Pages.saved,
      '/favorites': Pages.favorites,
      '/settings': Pages.settings,
      '/contracts': Pages.contracts,
      '/contracts/:id': Pages.contractDetail,
      '/offers': Pages.offers,
      '/work-room/:id': Pages.workRoom,
      '/reviews': Pages.reviews
    },

    async navigate(path) {
      window.location.hash = path;
      await this.render();
    },

    async render() {
      const hash = window.location.hash.slice(1) || '/';
      const [path, queryString] = hash.split('?');
      const params = new URLSearchParams(queryString || '');
      const queryParams = Object.fromEntries(params.entries());

      // Extract route params
      let routeHandler = null;
      let routeParams = {};

      for (const [route, handler] of Object.entries(this.routes)) {
        if (route.includes(':')) {
          const routeParts = route.split('/');
          const pathParts = path.split('/');
          if (routeParts.length === pathParts.length) {
            let match = true;
            const extracted = {};
            for (let i = 0; i < routeParts.length; i++) {
              if (routeParts[i].startsWith(':')) {
                extracted[routeParts[i].slice(1)] = pathParts[i];
              } else if (routeParts[i] !== pathParts[i]) {
                match = false;
                break;
              }
            }
            if (match) {
              routeHandler = handler;
              routeParams = extracted;
              break;
            }
          }
        } else if (route === path) {
          routeHandler = handler;
          break;
        }
      }

      const mainContent = document.getElementById('main-content');
      mainContent.innerHTML = '<div style="display:flex;justify-content:center;padding:var(--space-16);"><div class="spinner"></div></div>';

      try {
        const html = await (routeHandler || Pages.notFound)({ ...queryParams, ...routeParams });
        mainContent.innerHTML = html;
        window.scrollTo(0, 0);
      } catch (err) {
        console.error('Route error:', err);
        mainContent.innerHTML = Pages.notFound();
      }

      // Update sidebar and mobile nav active state
      this.updateNavigation();
    },

    updateNavigation() {
      const sidebar = document.getElementById('sidebar');
      if (sidebar) {
        const currentPath = window.location.hash.slice(1) || '/';
        sidebar.querySelectorAll('.nav-item').forEach(item => {
          const href = item.getAttribute('href')?.slice(1) || '';
          const isActive = currentPath === href || (href !== '/' && currentPath.startsWith(href));
          item.classList.toggle('active', isActive);
        });
      }

      const mobileNav = document.getElementById('mobile-nav');
      if (mobileNav) {
        const currentPath = window.location.hash.slice(1) || '/';
        mobileNav.querySelectorAll('.mobile-nav-item').forEach(item => {
          const href = item.getAttribute('href')?.slice(1) || '';
          const isActive = currentPath === href || (href !== '/' && currentPath.startsWith(href));
          item.classList.toggle('active', isActive);
        });
      }
    }
  };

  // ==========================================
  // APP CONTROLLER
  // ==========================================
  const App = {
    async init() {
      State.init();
      await DB.init();
      await DummyData.seed();

      this.renderShell();
      await Router.render();

      window.addEventListener('hashchange', () => Router.render());

      // Close modal on overlay click
      document.getElementById('modal-overlay').addEventListener('click', (e) => {
        if (e.target.id === 'modal-overlay') this.closeModal();
      });

      // Keyboard shortcuts
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') this.closeModal();
      });

      // Close mobile sidebar on outside click
      document.addEventListener('click', (e) => {
        const sidebar = document.getElementById('sidebar');
        const menuBtn = document.querySelector('.mobile-menu-btn');
        if (sidebar && sidebar.classList.contains('mobile-open') && 
            !sidebar.contains(e.target) && !menuBtn?.contains(e.target)) {
          sidebar.classList.remove('mobile-open');
        }
      });
    },

    renderShell() {
      document.getElementById('navbar').innerHTML = Components.renderNavbar();
      const sidebar = document.getElementById('sidebar');
      sidebar.innerHTML = Components.renderSidebar();
      sidebar.classList.toggle('collapsed', State.sidebarCollapsed);

      const mobileNav = document.getElementById('mobile-nav');
      if (mobileNav) mobileNav.innerHTML = Components.renderMobileNav();
    },

    // Navigation
    navigate(path) {
      Router.navigate(path);
    },

    // Theme
    toggleTheme() {
      const newTheme = State.theme === 'light' ? 'dark' : 'light';
      State.setTheme(newTheme);
      this.renderShell();
    },

    setAccent(hue) {
      State.setAccent(hue);
      this.renderShell();
      Router.render();
    },

    // Sidebar
    toggleMobileSidebar() {
      document.getElementById('sidebar').classList.toggle('mobile-open');
    },

    // Auth
    async handleLogin(e) {
      e.preventDefault();
      const email = document.getElementById('login-email').value.trim();
      const password = document.getElementById('login-password').value;

      if (!Utils.validateEmail(email)) {
        document.getElementById('login-email').classList.add('error');
        document.getElementById('login-email-error').classList.add('visible');
        return;
      }

      const users = await DB.getAll(CONFIG.STORES.USERS);
      const user = users.find(u => u.email === email);

      if (!user || user.passwordHash !== password) {
        Components.toast('Invalid email or password', 'error');
        return;
      }

      State.login(user);
      Components.toast(`Welcome back, ${user.name}!`, 'success');
      this.renderShell();

      // Redirect to profile setup if incomplete
      if (!State.isProfileComplete() && user.role === 'freelancer') {
        this.navigate('/profile-setup');
      } else {
        this.navigate('/dashboard');
      }
    },

    async autoLogin(email) {
      document.getElementById('login-email').value = email;
      document.getElementById('login-password').value = 'demo';
      await this.handleLogin({ preventDefault: () => {} });
    },

    async handleRegister(e) {
      e.preventDefault();
      const name = document.getElementById('reg-name').value.trim();
      const email = document.getElementById('reg-email').value.trim();
      const role = document.querySelector('input[name="role"]:checked')?.value;
      const password = document.getElementById('reg-password').value;

      let hasError = false;
      if (!Utils.validateEmail(email)) {
        document.getElementById('reg-email').classList.add('error');
        document.getElementById('reg-email-error').classList.add('visible');
        hasError = true;
      }
      if (!role) {
        document.getElementById('reg-role-error').classList.add('visible');
        hasError = true;
      }
      if (password.length < 8) {
        hasError = true;
      }

      if (hasError) {
        Components.toast('Please fix the errors in the form', 'error');
        return;
      }

      const users = await DB.getAll(CONFIG.STORES.USERS);
      if (users.some(u => u.email === email)) {
        Components.toast('An account with this email already exists', 'error');
        return;
      }

      const newUser = {
        id: Utils.generateId(),
        name,
        email,
        passwordHash: password,
        role,
        avatar: null,
        location: '',
        joinedAt: new Date().toISOString(),
        isActive: true,
        profileComplete: false,
        verified: false,
        jss: 0
      };

      await DB.add(CONFIG.STORES.USERS, newUser);
      await DB.add(CONFIG.STORES.PROFILES, {
        userId: newUser.id,
        title: role === 'freelancer' ? 'Freelancer' : 'Client',
        bio: '',
        hourlyRate: 0,
        availability: 'full-time',
        skills: [],
        portfolio: [],
        experience: [],
        languages: ['English'],
        socials: {},
        education: [],
        certifications: []
      });

      // Give new freelancers 80 connects
      if (role === 'freelancer') {
        await DB.add(CONFIG.STORES.CONNECTS, { userId: newUser.id, balance: 80, totalUsed: 0 });
      }

      State.login(newUser);
      Components.toast('Account created successfully!', 'success');
      this.renderShell();

      if (role === 'freelancer') {
        this.navigate('/profile-setup');
      } else {
        this.navigate('/dashboard');
      }
    },

    selectRole(role) {
      document.querySelectorAll('[id^="role-"]').forEach(el => {
        el.style.borderColor = 'var(--border-light)';
        el.style.background = 'transparent';
      });
      const label = document.getElementById(`role-${role}-label`);
      label.style.borderColor = 'var(--primary-500)';
      label.style.background = 'var(--bg-active)';
      label.querySelector('input').checked = true;
    },

    logout() {
      State.logout();
      this.renderShell();
      this.navigate('/');
      Components.toast('You have been logged out', 'info');
    },

    // Profile Setup
    async handleProfileSetup(e) {
      e.preventDefault();
      const isFreelancer = State.user.role === 'freelancer';

      const title = document.getElementById('setup-title').value.trim();
      const bio = document.getElementById('setup-bio').value.trim();
      const location = document.getElementById('setup-location').value.trim();

      const profile = await DB.get(CONFIG.STORES.PROFILES, State.user.id) || { userId: State.user.id };
      profile.title = title;
      profile.bio = bio;

      const user = await DB.get(CONFIG.STORES.USERS, State.user.id);
      user.location = location;
      user.profileComplete = true;

      if (isFreelancer) {
        const hourlyRate = parseInt(document.getElementById('setup-rate').value) || 0;
        const availability = document.getElementById('setup-availability').value;
        const category = document.getElementById('setup-category').value;

        const skillTags = Array.from(document.querySelectorAll('#setup-skill-tags .tag')).map(t => t.textContent.trim().replace(' ×', ''));
        const langTags = Array.from(document.querySelectorAll('#setup-lang-tags .tag')).map(t => t.textContent.trim().replace(' ×', ''));

        profile.hourlyRate = hourlyRate;
        profile.availability = availability;
        profile.skills = skillTags;
        profile.languages = langTags;

        // Education
        const eduElements = document.querySelectorAll('#education-list .card');
        profile.education = Array.from(eduElements).map(el => ({
          degree: el.querySelector('.edu-degree').value.trim(),
          school: el.querySelector('.edu-school').value.trim(),
          year: el.querySelector('.edu-year').value.trim()
        })).filter(e => e.degree && e.school);

        // Experience
        const expElements = document.querySelectorAll('#experience-list .card');
        profile.experience = Array.from(expElements).map(el => ({
          role: el.querySelector('.exp-role').value.trim(),
          company: el.querySelector('.exp-company').value.trim(),
          period: el.querySelector('.exp-period').value.trim()
        })).filter(e => e.role && e.company);
      } else {
        const companySize = document.getElementById('setup-company-size').value;
        const industry = document.getElementById('setup-industry').value;
        user.companySize = companySize;
        user.industry = industry;
      }

      await DB.put(CONFIG.STORES.PROFILES, profile);
      await DB.put(CONFIG.STORES.USERS, user);

      State.user = user;
      localStorage.setItem('fh_session', JSON.stringify(user));

      Components.toast('Profile completed successfully!', 'success');
      this.renderShell();
      this.navigate('/dashboard');
    },

    addEducationField() {
      const container = document.getElementById('education-list');
      const div = document.createElement('div');
      div.className = 'card';
      div.style.cssText = 'margin-bottom:var(--space-3);padding:var(--space-4);';
      div.innerHTML = `
        <div class="grid grid-cols-2 gap-3">
          <div class="form-group" style="margin-bottom:0;">
            <input type="text" class="form-input edu-degree" placeholder="Degree">
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <input type="text" class="form-input edu-school" placeholder="School">
          </div>
        </div>
        <div class="form-group" style="margin-bottom:0;margin-top:var(--space-3);">
          <input type="text" class="form-input edu-year" placeholder="Year">
        </div>
      `;
      container.appendChild(div);
    },

    addExperienceField() {
      const container = document.getElementById('experience-list');
      const div = document.createElement('div');
      div.className = 'card';
      div.style.cssText = 'margin-bottom:var(--space-3);padding:var(--space-4);';
      div.innerHTML = `
        <div class="form-group" style="margin-bottom:var(--space-3);">
          <input type="text" class="form-input exp-role" placeholder="Job Title">
        </div>
        <div class="form-group" style="margin-bottom:var(--space-3);">
          <input type="text" class="form-input exp-company" placeholder="Company">
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <input type="text" class="form-input exp-period" placeholder="Period (e.g., 2020 - Present)">
        </div>
      `;
      container.appendChild(div);
    },

    // Forms
    async handlePostProject(e) {
      e.preventDefault();
      const title = document.getElementById('proj-title').value.trim();
      const category = document.getElementById('proj-category').value;
      const projectType = document.getElementById('proj-type').value;
      const description = document.getElementById('proj-desc').value.trim();
      const budgetMin = parseInt(document.getElementById('proj-budget-min').value);
      const budgetMax = parseInt(document.getElementById('proj-budget-max').value);
      const experienceLevel = document.getElementById('proj-experience').value;
      const deadline = document.getElementById('proj-deadline').value;

      const skillTags = Array.from(document.querySelectorAll('#skill-tags .tag')).map(t => t.textContent.trim().replace(' ×', ''));

      if (budgetMin >= budgetMax) {
        Components.toast('Minimum budget must be less than maximum budget', 'error');
        return;
      }

      const project = {
        id: Utils.generateId(),
        title,
        description,
        category,
        skills: skillTags,
        budgetMin,
        budgetMax,
        status: 'open',
        clientId: State.user.id,
        createdAt: new Date().toISOString(),
        deadline,
        proposalsCount: 0,
        experienceLevel,
        projectType
      };

      await DB.add(CONFIG.STORES.PROJECTS, project);
      await this.addActivity(State.user.id, 'posted_project', `Posted new project: ${title}`);

      Components.toast('Project posted successfully!', 'success');
      this.navigate('/projects/manage');
    },

    async handleProposal(e, projectId) {
      e.preventDefault();
      const coverLetter = document.getElementById('prop-cover').value.trim();
      const bidAmount = parseInt(document.getElementById('prop-bid').value);
      const deliveryTime = parseInt(document.getElementById('prop-delivery').value);

      // Check connects
      const connects = await DB.get(CONFIG.STORES.CONNECTS, State.user.id);
      if (!connects || connects.balance < 2) {
        Components.toast('Not enough connects. You need 2 connects to submit a proposal.', 'error');
        return;
      }

      const proposal = {
        id: Utils.generateId(),
        projectId,
        freelancerId: State.user.id,
        coverLetter,
        bidAmount,
        deliveryTime,
        status: 'pending',
        createdAt: new Date().toISOString()
      };

      await DB.add(CONFIG.STORES.PROPOSALS, proposal);

      // Deduct connects
      connects.balance -= 2;
      connects.totalUsed += 2;
      await DB.put(CONFIG.STORES.CONNECTS, connects);

      // Update project proposal count
      const project = await DB.get(CONFIG.STORES.PROJECTS, projectId);
      if (project) {
        project.proposalsCount = (project.proposalsCount || 0) + 1;
        await DB.put(CONFIG.STORES.PROJECTS, project);
      }

      await this.addActivity(State.user.id, 'submitted_proposal', `Submitted proposal for ${project.title}`);
      Components.toast('Proposal submitted successfully! 2 connects used.', 'success');
      this.navigate('/proposals');
    },

    // Skills
    handleSkillTag(e, input) {
      if (e.key === 'Enter') {
        e.preventDefault();
        const value = input.value.trim();
        if (value) {
          const tag = document.createElement('span');
          tag.className = 'tag';
          tag.innerHTML = `${Utils.escapeHtml(value)} <button type="button" onclick="this.parentElement.remove()"><i class="fas fa-times"></i></button>`;
          input.parentElement.insertBefore(tag, input);
          input.value = '';
        }
      }
    },

    // Proposals
    async acceptProposal(proposalId) {
      const proposal = await DB.get(CONFIG.STORES.PROPOSALS, proposalId);
      if (!proposal) return;

      proposal.status = 'accepted';
      await DB.put(CONFIG.STORES.PROPOSALS, proposal);

      // Update project
      const project = await DB.get(CONFIG.STORES.PROJECTS, proposal.projectId);
      if (project) {
        project.status = 'in-progress';
        await DB.put(CONFIG.STORES.PROJECTS, project);
      }

      // Reject other proposals
      const allProposals = await DB.getAll(CONFIG.STORES.PROPOSALS);
      const otherProposals = allProposals.filter(p => p.projectId === proposal.projectId && p.id !== proposalId);
      for (const p of otherProposals) {
        p.status = 'rejected';
        await DB.put(CONFIG.STORES.PROPOSALS, p);
      }

      // Create contract
      const freelancer = await DB.get(CONFIG.STORES.USERS, proposal.freelancerId);
      const contract = {
        id: Utils.generateId(),
        projectId: proposal.projectId,
        freelancerId: proposal.freelancerId,
        clientId: State.user.id,
        title: project.title,
        status: 'active',
        startDate: new Date().toISOString(),
        endDate: project.deadline,
        totalAmount: proposal.bidAmount,
        paidAmount: 0,
        type: project.projectType || 'fixed',
        hourlyRate: project.projectType === 'hourly' ? proposal.bidAmount : 0,
        description: project.description
      };
      await DB.add(CONFIG.STORES.CONTRACTS, contract);

      // Create initial milestone for fixed contracts
      if (contract.type === 'fixed') {
        await DB.add(CONFIG.STORES.MILESTONES, {
          contractId: contract.id,
          name: 'Project Completion',
          description: 'Final deliverables and project handoff',
          amount: proposal.bidAmount,
          status: 'pending',
          dueDate: project.deadline
        });
      }

      Components.toast('Freelancer hired successfully! Contract created.', 'success');
      Router.render();
    },

    async rejectProposal(proposalId) {
      const proposal = await DB.get(CONFIG.STORES.PROPOSALS, proposalId);
      if (!proposal) return;
      proposal.status = 'rejected';
      await DB.put(CONFIG.STORES.PROPOSALS, proposal);
      Components.toast('Proposal declined', 'info');
      Router.render();
    },

    async closeProject(projectId) {
      const project = await DB.get(CONFIG.STORES.PROJECTS, projectId);
      if (!project) return;
      project.status = 'completed';
      await DB.put(CONFIG.STORES.PROJECTS, project);
      Components.toast('Project marked as completed', 'success');
      Router.render();
    },

    // Contracts
    async completeContract(contractId) {
      const contract = await DB.get(CONFIG.STORES.CONTRACTS, contractId);
      if (!contract) return;
      contract.status = 'completed';
      contract.paidAmount = contract.totalAmount;
      await DB.put(CONFIG.STORES.CONTRACTS, contract);

      // Mark all milestones as completed
      const milestones = await DB.getAll(CONFIG.STORES.MILESTONES);
      const contractMilestones = milestones.filter(m => m.contractId === contractId);
      for (const m of contractMilestones) {
        m.status = 'completed';
        await DB.put(CONFIG.STORES.MILESTONES, m);
      }

      Components.toast('Contract marked as completed', 'success');
      this.navigate('/reviews');
    },

    async toggleMilestone(milestoneId) {
      const milestone = await DB.get(CONFIG.STORES.MILESTONES, milestoneId);
      if (!milestone) return;
      milestone.status = milestone.status === 'completed' ? 'pending' : 'completed';
      await DB.put(CONFIG.STORES.MILESTONES, milestone);
      Components.toast(`Milestone ${milestone.status === 'completed' ? 'completed' : 'reopened'}`, 'success');
      Router.render();
    },

    async addMilestone(contractId) {
      const name = prompt('Milestone name:');
      if (!name) return;
      const amount = parseFloat(prompt('Amount ($):'));
      if (!amount) return;
      const dueDate = prompt('Due date (YYYY-MM-DD):');
      if (!dueDate) return;

      await DB.add(CONFIG.STORES.MILESTONES, {
        contractId,
        name,
        description: '',
        amount,
        status: 'pending',
        dueDate
      });
      Components.toast('Milestone added', 'success');
      Router.render();
    },

    async filterContracts(status) {
      // Update active tab
      document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
      event.target.classList.add('active');

      const contracts = await DB.getAll(CONFIG.STORES.CONTRACTS);
      const isFreelancer = State.user.role === 'freelancer';
      let myContracts = contracts.filter(c => 
        (isFreelancer && c.freelancerId === State.user.id) || 
        (!isFreelancer && c.clientId === State.user.id)
      );

      if (status !== 'all') {
        myContracts = myContracts.filter(c => c.status === status);
      }

      // Re-render the contracts list
      Router.render();
    },

    // Offers
    async acceptOffer(offerId) {
      const offer = await DB.get(CONFIG.STORES.OFFERS, offerId);
      if (!offer) return;
      offer.status = 'accepted';
      await DB.put(CONFIG.STORES.OFFERS, offer);

      // Create contract
      const contract = {
        id: Utils.generateId(),
        projectId: offer.projectId,
        freelancerId: offer.freelancerId,
        clientId: offer.clientId,
        title: offer.title,
        status: 'active',
        startDate: new Date().toISOString(),
        endDate: offer.startDate,
        totalAmount: offer.amount,
        paidAmount: 0,
        type: offer.type,
        hourlyRate: offer.type === 'hourly' ? offer.amount : 0,
        description: offer.description
      };
      await DB.add(CONFIG.STORES.CONTRACTS, contract);

      Components.toast('Offer accepted! Contract created.', 'success');
      this.navigate('/contracts');
    },

    async declineOffer(offerId) {
      const offer = await DB.get(CONFIG.STORES.OFFERS, offerId);
      if (!offer) return;
      offer.status = 'declined';
      await DB.put(CONFIG.STORES.OFFERS, offer);
      Components.toast('Offer declined', 'info');
      Router.render();
    },

    // Saved / Favorites
    async toggleSave(itemId, type) {
      if (!State.user) {
        Components.toast('Please log in to save items', 'warning');
        return;
      }

      const saved = await DB.getAll(CONFIG.STORES.SAVED);
      const existing = saved.find(s => s.userId === State.user.id && s.itemId === itemId && s.type === type);

      if (existing) {
        await DB.delete(CONFIG.STORES.SAVED, existing.id);
        Components.toast(type === 'project' ? 'Removed from saved' : 'Removed from favorites', 'info');
      } else {
        await DB.add(CONFIG.STORES.SAVED, {
          userId: State.user.id,
          itemId,
          type,
          createdAt: new Date().toISOString()
        });
        Components.toast(type === 'project' ? 'Project saved' : 'Added to favorites', 'success');
      }

      Router.render();
    },

    // Search
    debouncedSearch: Utils.debounce((value, type) => {
      const params = new URLSearchParams(window.location.hash.split('?')[1] || '');
      if (value) params.set('search', value);
      else params.delete('search');
      App.navigate(`/${type}?${params.toString()}`);
    }, 300),

    filterProjects(key, value) {
      const params = new URLSearchParams(window.location.hash.split('?')[1] || '');
      if (value) params.set(key, value);
      else params.delete(key);
      this.navigate(`/projects?${params.toString()}`);
    },

    filterFreelancers(key, value) {
      const params = new URLSearchParams(window.location.hash.split('?')[1] || '');
      if (value) params.set(key, value);
      else params.delete(key);
      this.navigate(`/freelancers?${params.toString()}`);
    },

    // Messaging
    async openConversation(otherId) {
      const users = await DB.getAll(CONFIG.STORES.USERS);
      const other = users.find(u => u.id === otherId);
      const allMessages = await DB.getAll(CONFIG.STORES.MESSAGES);
      const conversationId = [State.user.id, otherId].sort().join('_');
      const messages = allMessages.filter(m => m.conversationId === conversationId).sort((a,b) => new Date(a.timestamp) - new Date(b.timestamp));

      const chatArea = document.getElementById('chat-area');
      chatArea.innerHTML = `
        <div class="chat-header">
          <div class="avatar avatar-sm">${other ? Utils.getInitials(other.name) : '?'}</div>
          <div>
            <div style="font-weight:600;">${other ? Utils.escapeHtml(other.name) : 'Unknown'}</div>
            <div style="font-size:0.75rem;color:var(--text-muted);">Online</div>
          </div>
        </div>
        <div class="chat-messages" id="chat-messages">
          ${messages.length === 0 ? '<div style="text-align:center;color:var(--text-muted);padding:var(--space-8);">Start a conversation</div>' : ''}
          ${messages.map(m => `
            <div class="message-bubble ${m.senderId === State.user.id ? 'sent' : 'received'}">
              ${Utils.escapeHtml(m.content)}
              <div class="message-time">${Utils.formatRelativeTime(m.timestamp)}</div>
            </div>
          `).join('')}
        </div>
        <div class="chat-input-area">
          <button class="attach-btn" onclick="App.attachFile()"><i class="fas fa-paperclip"></i></button>
          <input type="text" class="form-input" id="chat-input" placeholder="Type a message..." onkeydown="if(event.key==='Enter') App.sendMessage('${otherId}')">
          <button class="btn btn-primary" onclick="App.sendMessage('${otherId}')"><i class="fas fa-paper-plane"></i></button>
        </div>
      `;

      const msgs = document.getElementById('chat-messages');
      if (msgs) msgs.scrollTop = msgs.scrollHeight;
    },

    async sendMessage(otherId) {
      const input = document.getElementById('chat-input');
      const content = input.value.trim();
      if (!content) return;

      const conversationId = [State.user.id, otherId].sort().join('_');
      const message = {
        conversationId,
        senderId: State.user.id,
        receiverId: otherId,
        content,
        timestamp: new Date().toISOString(),
        read: false
      };

      await DB.add(CONFIG.STORES.MESSAGES, message);
      input.value = '';
      this.openConversation(otherId);
    },

    async sendWorkRoomMessage(otherId) {
      const input = document.getElementById('workroom-msg');
      const content = input.value.trim();
      if (!content) return;

      const conversationId = [State.user.id, otherId].sort().join('_');
      const message = {
        conversationId,
        senderId: State.user.id,
        receiverId: otherId,
        content,
        timestamp: new Date().toISOString(),
        read: false
      };

      await DB.add(CONFIG.STORES.MESSAGES, message);
      input.value = '';
      Router.render();
    },

    attachFile() {
      Components.toast('File attachment simulation: File uploaded successfully', 'info');
    },

    // Notifications
    async showNotifications() {
      const notifications = await DB.getAll(CONFIG.STORES.NOTIFICATIONS);
      const myNotifs = notifications.filter(n => n.userId === State.user?.id).sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 10);

      const content = myNotifs.length === 0 ? '<p style="color:var(--text-muted);text-align:center;padding:var(--space-8);">No notifications</p>' : 
        myNotifs.map(n => `
          <div style="padding:var(--space-4);border-bottom:1px solid var(--border-light);${n.read ? '' : 'background:var(--bg-active);'}cursor:pointer;" onclick="App.navigateFromNotif('${n.link}')">
            <div style="font-size:0.875rem;margin-bottom:var(--space-1);">${n.message}</div>
            <div style="font-size:0.75rem;color:var(--text-muted);">${Utils.formatRelativeTime(n.createdAt)}</div>
          </div>
        `).join('');

      Components.modal('Notifications', content);

      for (const n of myNotifs.filter(n => !n.read)) {
        n.read = true;
        await DB.put(CONFIG.STORES.NOTIFICATIONS, n);
      }
      State.unreadCount = 0;
      this.renderShell();
    },

    navigateFromNotif(link) {
      this.closeModal();
      if (link) this.navigate(link.replace('#', ''));
    },

    // Activity
    async addActivity(userId, action, details) {
      await DB.add(CONFIG.STORES.ACTIVITIES, {
        userId,
        action,
        details,
        timestamp: new Date().toISOString()
      });
    },

    // Profile
    async editProfile() {
      this.navigate('/profile-setup');
    },

    async handleProfileUpdate(e) {
      e.preventDefault();
      const title = document.getElementById('edit-title').value.trim();
      const bio = document.getElementById('edit-bio').value.trim();
      const hourlyRate = parseInt(document.getElementById('edit-rate').value) || 0;
      const location = document.getElementById('edit-location').value.trim();

      const profile = await DB.get(CONFIG.STORES.PROFILES, State.user.id) || { userId: State.user.id };
      profile.title = title;
      profile.bio = bio;
      profile.hourlyRate = hourlyRate;

      const user = await DB.get(CONFIG.STORES.USERS, State.user.id);
      user.location = location;

      await DB.put(CONFIG.STORES.PROFILES, profile);
      await DB.put(CONFIG.STORES.USERS, user);

      State.user = user;
      localStorage.setItem('fh_session', JSON.stringify(user));

      this.closeModal();
      Components.toast('Profile updated successfully', 'success');
      this.renderShell();
      Router.render();
    },

    exportProfile() {
      window.print();
    },

    exportContract(contractId) {
      window.print();
    },

    // Global search
    handleGlobalSearch(value) {
      if (!value.trim()) return;
      if (value.length > 2) {
        this.navigate(`/projects?search=${encodeURIComponent(value)}`);
      }
    },

    // Reviews
    switchReviewTab(tab) {
      document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
      event.target.classList.add('active');

      document.getElementById('reviews-received').style.display = tab === 'received' ? 'block' : 'none';
      document.getElementById('reviews-given').style.display = tab === 'given' ? 'block' : 'none';
    },

    async showReviewModal(projectId, revieweeId) {
      const content = `
        <form id="review-form">
          <div class="form-group">
            <label class="form-label">Rating</label>
            <div style="display:flex;gap:var(--space-2);font-size:1.5rem;color:var(--warning);" id="star-rating">
              ${[1,2,3,4,5].map(i => `<i class="far fa-star" style="cursor:pointer;" onclick="App.setReviewRating(${i})" data-rating="${i}"></i>`).join('')}
            </div>
            <input type="hidden" id="review-rating" value="5">
          </div>
          <div class="form-group">
            <label class="form-label">Your Review</label>
            <textarea class="form-textarea" id="review-comment" placeholder="Share your experience working together..." required></textarea>
          </div>
        </form>
      `;

      const footer = `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="App.submitReview('${projectId}', '${revieweeId}')">Submit Review</button>
      `;

      Components.modal('Leave a Review', content, footer);
    },

    setReviewRating(rating) {
      document.getElementById('review-rating').value = rating;
      document.querySelectorAll('#star-rating i').forEach((star, i) => {
        star.className = i < rating ? 'fas fa-star' : 'far fa-star';
      });
    },

    async submitReview(projectId, revieweeId) {
      const rating = parseInt(document.getElementById('review-rating').value);
      const comment = document.getElementById('review-comment').value.trim();

      if (!comment) {
        Components.toast('Please write a review comment', 'error');
        return;
      }

      const isFreelancer = State.user.role === 'freelancer';

      await DB.add(CONFIG.STORES.REVIEWS, {
        reviewerId: State.user.id,
        revieweeId,
        projectId,
        rating,
        comment,
        createdAt: new Date().toISOString(),
        type: isFreelancer ? 'freelancer_to_client' : 'client_to_freelancer'
      });

      this.closeModal();
      Components.toast('Review submitted successfully!', 'success');
      Router.render();
    },

    // Modal & Toast
    closeModal() {
      const overlay = document.getElementById('modal-overlay');
      overlay.classList.remove('active');
      overlay.setAttribute('aria-hidden', 'true');
      setTimeout(() => overlay.innerHTML = '', 300);
    },

    dismissToast(id) {
      const toast = document.getElementById(id);
      if (toast) {
        toast.classList.add('hiding');
        setTimeout(() => toast.remove(), 300);
      }
    },

    // Data reset
    async resetData() {
      if (!confirm('This will delete all data and reset the app. Are you sure?')) return;

      for (const store of Object.values(CONFIG.STORES)) {
        await DB.clear(store);
      }
      localStorage.removeItem('fh_data_seeded');
      localStorage.removeItem('fh_session');
      State.logout();
      Components.toast('All data has been reset', 'info');
      this.renderShell();
      this.navigate('/');
      setTimeout(() => location.reload(), 500);
    },

    // User menu
    toggleUserMenu() {
      this.navigate('/settings');
    }
  };

  // Expose App to window for inline event handlers
  window.App = App;

  // Initialize
  document.addEventListener('DOMContentLoaded', () => App.init());
})();