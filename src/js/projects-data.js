/**
 * THE PROJECTS, in plain words. Used by the popup on the first page (interactions.js) and by the
 * page of each project, /work/<slug>/, which vite.config.js makes from this list.
 * link: put the address of the real website here and a "Visit the website" button appears on both.
 */
export const PROJECTS = [
  {
    id: 'udaan',
    slug: 'udaan',
    title: 'UDAAN',
    kind: 'Event platform',
    line: 'One place to run an event, from the first registration to the last guest at the door.',
    problem: 'Registrations, payment checks and guest lists lived in different spreadsheets. Every small question cost the team time.',
    built: ['People register online', 'Every payment is checked and shown next to the name', 'The team manages everyone from one screen'],
    why: 'On the day of an event nobody has time to search. So the two big questions, who is registered and who has paid, must have an answer at once.',
    status: 'Built',
    stack: ['React', 'Vite', 'JavaScript', 'Python', 'Flask', 'MySQL'],
    link: '',
  },
  {
    id: 'kaviq',
    slug: 'kaviq',
    title: 'KAVIQ',
    kind: 'My creative studio',
    line: 'Branding, design, 3D websites and software under one roof.',
    problem: 'Many businesses get the logo from one person and the website from another. In the end the two do not look like the same company.',
    built: ['Logos and brand identity', 'Posters, posts and motion graphics', 'Websites and software in the same style'],
    why: 'KAVIQ does both sides, the drawing and the code. When the same hands do both, nothing gets lost between them.',
    status: 'Open for projects',
    stack: ['Branding', 'Graphic design', 'UI/UX', 'React', 'Three.js', 'GSAP'],
    link: '',
  },
  {
    id: 'dcode-institute',
    slug: 'dcode-institute',
    title: 'Dcode Institute',
    kind: 'Institute website and brand',
    line: 'A website where students find a course, check a certificate and ask a question.',
    problem: 'A new student wants three answers: what can I learn, who teaches it, and can I trust this place? A paper brochure does not answer back.',
    built: ['Courses and mentors, easy to find', 'A page where anyone can check if a certificate is real', 'An AI chat assistant for the common questions'],
    why: 'The certificate check is a small page, but it helps a student long after the course is over.',
    status: 'Online, and still growing',
    stack: ['HTML', 'CSS', 'JavaScript', 'React', 'AI assistant', 'Branding'],
    link: '',
  },
  {
    id: 'kaviq-clinic',
    slug: 'kaviq-clinic',
    title: 'Kaviq Clinic',
    kind: 'AI assistant, concept',
    line: 'An assistant that books appointments on WhatsApp and on the clinic website.',
    problem: 'The front desk of a clinic answers the same questions all day. Meanwhile the patient who really needs help has to wait.',
    built: ['Patients book by chat, at any hour', 'Simple questions get an answer at once', 'Harder questions go to the receptionist'],
    why: 'An assistant in a clinic must know when to stop. So the most important rule here is the handover: if it is not sure, a person takes over.',
    status: 'Concept, not used by a clinic yet',
    stack: ['AI agents', 'Prompt engineering', 'Workflow automation', 'WhatsApp'],
    link: '',
  },
  {
    id: 'personal-knowledge-ai',
    slug: 'knowledge-assistant',
    title: 'Knowledge Assistant',
    kind: 'College project',
    line: 'Ask a question in normal words and get the answer from your own notes.',
    problem: 'Before an exam the notes are everywhere, and searching for one exact word rarely finds the right page.',
    built: ['Save notes and sort them by topic', 'Ask a question in normal words', 'See the answer, and look up old questions later'],
    why: 'The answer comes from your own material, not from somewhere on the internet. That is what makes it useful the night before an exam.',
    status: 'College project, presented with a classmate',
    stack: ['Python', 'Flask', 'JavaScript', 'AI integration'],
    link: '',
  },
];

export const WHATSAPP = '919104314103';
/** A WhatsApp chat with the first words already written. */
export const whatsapp = (text) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
