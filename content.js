const projects = [
  {
    id: "vibin",
    name: "VIBIN",
    category: "Mobile app",
    repo: "VIBIN-Production",
    description:
      "Find a free group activity nearby, join the chat and help pick a time. I built VIBIN around the small decisions that turn a plan into a meetup. The app is in preview for adults in India.",
    tech: "React Native · Expo · Supabase",
  },
  {
    id: "guard",
    name: "GuardGPT",
    category: "AI security",
    repo: "GuardGPT_Main",
    description:
      "GuardGPT checks prompts before they reach a local language model and reviews answers before returning them. A shared trace ID lets developers follow a request through the checks and see where a decision was made.",
    tech: "Python · LangGraph · MCP · Ollama",
  },
  {
    id: "studio",
    name: "Amra’s Studio",
    category: "Storefront",
    repo: "AmrasStudio",
    description:
      "A storefront for a handmade flower studio in Goa. Customers can browse arrangements, build a custom bouquet and send their choices to the studio in a single WhatsApp message.",
    tech: "React · TypeScript · Vite",
  },
  {
    id: "search",
    name: "Image Search",
    category: "Web app",
    repo: "image_search_engine",
    description:
      "A photo search tool built around the Unsplash API. Browse by keyword or category, open a photo to inspect its details and track your download as it runs.",
    tech: "JavaScript · HTML · CSS · Unsplash API",
  },
  {
    id: "study",
    name: "StudyHub",
    category: "Education",
    repo: "StudyHub-LMS_Web",
    description:
      "A school learning management system that brings teachers, students and administrators into one web app. Firebase keeps classroom information up to date across their views.",
    tech: "React · TypeScript · Firebase",
  },
];

const details = [
  [
    "In preview",
    "Coordinating a group activity often takes several separate chats.",
    "Hosts create free events, and members can join a group chat, vote in polls and set reminders.",
    "",
    "",
  ],
  [
    "Local application",
    "A final response alone does not explain where a safety check changed an AI request.",
    "The service follows a request across two MCP servers and records the guard decisions under one trace ID.",
    "",
    "",
  ],
  [
    "Live",
    "Custom bouquets need details that a standard shopping cart cannot capture.",
    "A bouquet builder turns a customer’s selections into a formatted WhatsApp order.",
    "https://amrasstudio.vercel.app/",
    "/assets/studio-screen.webp",
  ],
  [
    "Live",
    "People need a quick way to compare and save photos from a search.",
    "The interface loads additional Unsplash results on demand and shows download progress.",
    "https://image-search-engine-tawny-zeta.vercel.app/",
    "/assets/search-screen.webp",
  ],
  [
    "Source available",
    "Teachers, administrators and students need different views of the same classroom information.",
    "The React app uses Firebase for shared records and separate views for each role.",
    "",
    "",
  ],
];
export const defaults = {
  profile: {
    name: "Charanraj M",
    role: "Full-stack developer based in India.",
    bio: "I build web and mobile apps with React, TypeScript and Python. I’m also interested in how software handles untrusted input. That curiosity led me to build GuardGPT, a local tool that checks AI prompts and responses.",
    education:
      "B.Tech in Information Science and Engineering, NMAM Institute of Technology, Nitte · Class of 2027",
    availability: "Open to internships and entry-level software roles",
    resume: "/assets/charanraj-m.pdf",
    portrait: "",
    assistant: "",
  },
  experience: [
    {
      company: "Experimind Labs Pvt. Ltd.",
      role: "Software Developer Intern",
      detail: "June – July 2026 · Nitte",
    },
    {
      company: "Zephyr Technologies and Solutions",
      role: "Full Stack Web Development Intern",
      detail: "Four months · Best Intern",
    },
    { company: "Elevate Labs", role: "Java Developer Intern", detail: "Best Performer" },
  ],
  skills: [
    { group: "Web & mobile", items: "React, React Native, TypeScript, JavaScript, HTML, CSS" },
    { group: "Backend & data", items: "Python, Java, REST APIs, Firebase, Supabase, MongoDB, MySQL" },
    { group: "Tools", items: "Git, GitHub, Linux, Docker, Postman, Figma" },
  ],
  certificates: [],
  projects: projects.map((project, i) => {
    const [status, problem, solution, demo, screenshot] = details[i];
    return {
      ...project,
      status,
      problem,
      solution,
      demo,
      screenshot,
      cover: "/assets/" + project.id + ".webp",
    };
  }),
};
