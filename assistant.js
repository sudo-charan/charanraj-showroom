// Train a small multinomial Naive Bayes intent classifier from local examples.
// Answer text always comes from published fields, never from visitor messages.
const examples = {
  about: [
    "who is charanraj tell me about yourself introduction background",
    "introduce charan profile summary about bio developer interests hello hi hey",
  ],
  projects: [
    "what projects has he built portfolio showcase apps work project",
    "show me examples of his work websites software applications side projects made demo github repositories",
  ],
  experience: [
    "where has he worked work experience internship internships",
    "companies employer best intern performer awards achievements recognition roles responsibilities work history",
  ],
  skills: [
    "what languages technologies tools tech stack frameworks does he know",
    "skills programming frontend backend development expertise code react java python technical skills databases",
  ],
  education: [
    "which college university degree graduation graduate year education",
    "engineering study studies student institute nitte nmamit academic studying btech course",
  ],
  availability: [
    "is he available for hire open opportunities jobs job",
    "looking for internship availability full time joining hiring location based india work roles",
  ],
  contact: [
    "how do i contact reach message connect email phone linkedin",
    "get in touch social links talk send mail",
  ],
  resume: ["can i download resume cv pdf", "get his curriculum vitae resume recruiter"],
};
const stop = new Set(
  "how what when where who does did is the of me i he can which you his a to for do are in and it tell has my please with".split(
    " ",
  ),
);
function words(text) {
  return (
    text
      .normalize("NFKD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .match(/[a-z0-9]+/g) || []
  ).filter((w) => !stop.has(w));
}
export function train(data) {
  const { projects, skills, profile, experience } = data;
  const samples = {
    ...examples,
    skills: [...examples.skills, ...skills.map((s) => s.items)],
    experience: [...examples.experience, ...experience.map((e) => e.company)],
  };
  const vocab = new Set();
  const model = Object.entries(samples).map(([intent, phrases]) => {
    const counts = new Map(),
      tokens = words(phrases.join(" "));
    for (const word of tokens) {
      vocab.add(word);
      counts.set(word, (counts.get(word) || 0) + 1);
    }
    return { intent, counts, total: tokens.length };
  });
  let lastProject;
  return function answer(question) {
    const tokens = words(question);
    const matches = projects.find(
      (p) => words(p.name).every((w) => tokens.includes(w)) && words(p.name).length,
    );
    const subject = matches || (/\b(it|its|that project)\b/i.test(question) ? lastProject : null);
    if (subject) {
      lastProject = subject;
      return {
        text:
          subject.description + " " + subject.solution + "\n\n" + subject.tech + " · " + subject.status,
        link: "Open " + subject.name,
        project: projects.indexOf(subject),
      };
    }
    const known = tokens.filter((t) => vocab.has(t));
    if (known.length) {
      const ranked = model
        .map(({ intent, counts, total }) => ({
          intent,
          score: known.reduce(
            (sum, t) => sum + Math.log(((counts.get(t) || 0) + 0.18) / (total + 0.18 * vocab.size)),
            0,
          ),
        }))
        .sort((a, b) => b.score - a.score);
      const replies = {
        about: {
          text: profile.name + " · " + profile.role + "\n\n" + profile.bio,
          link: "About",
          url: "#about",
        },
        projects: {
          text:
            projects.map((p) => p.name + " — " + p.category).join("\n") +
            "\n\nAsk about any project by name.",
          link: "Browse projects",
          url: "#work",
        },
        skills: { text: skills.map((s) => s.group + " — " + s.items).join("\n") || profile.bio },
        education: { text: profile.education },
        experience: {
          text:
            experience
              .map((i) => [i.company, i.role, i.detail].filter(Boolean).join(" · "))
              .join("\n\n") || "See the latest résumé for experience.",
        },
        contact: {
          text: "You can send a message from the contact section or connect on LinkedIn.",
          url: "#contact",
          link: "Get in touch",
        },
        availability: {
          text: profile.availability + ". " + profile.role,
          url: "#contact",
          link: "Get in touch",
        },
        resume: {
          text: "Here is the current résumé for " + profile.name + ".",
          url: profile.resume,
          link: "View résumé",
        },
      };
      if (!/\b(salary|password|age|married|home address)\b/i.test(question))
        return replies[ranked[0].intent];
    }
    const fact = profile.assistant.split("\n").find((s) => words(s).some((w) => tokens.includes(w)));
    return {
      text:
        fact ||
        "I don’t have that detail. Try asking about a project, internship, technical skill or education.",
      link: "Contact Charanraj",
      url: "#contact",
    };
  };
}
