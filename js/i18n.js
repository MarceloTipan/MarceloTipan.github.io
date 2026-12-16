// Page texts in English (default) and Spanish. The chosen language is
// remembered in this browser; project texts live in projects.json.

const STRINGS = {
    es: {
    "skip": "Ir a los proyectos",
    "nav.projects": "Proyectos",
    "nav.about": "Sobre mí",
    "nav.contact": "Contacto",
    "hero.lede": "Ingeniero en Computación Gráfica y desarrollador backend. Me apasionan la programación, la escritura, la música, los videojuegos y todo el universo que se puede crear con ellos.",
    "hero.hint": "Prueba a mover el cursor (o el dedo) sobre la malla de puntos.",
    "projects.title": "Proyectos",
    "projects.loading": "Cargando proyectos…",
    "projects.error": "La lista de proyectos no cargó. Recarga la página para intentarlo de nuevo.",
    "about.title": "Sobre mí",
    "about.p1": "Trabajo como desarrollador de software desde Quito, Ecuador, de forma totalmente remota. En el día a día construyo y mantengo servicios backend para una empresa de logística, sobre todo con C# y .NET. Con los años he trabajado con varios lenguajes y herramientas, y me adapto rápido a los que cada proyecto necesite.",
    "about.p2": "Estudié Ingeniería en Computación Gráfica en la Universidad Central del Ecuador. En 2022 publiqué un artículo en la Revista Odigos, donde propuse usar visión por computadora para controlar una aplicación de realidad virtual. En 2024 terminé mi tesis sobre superficies de Bézier para generar modelos 3D a partir de información espacial. Últimamente me he propuesto mejorar mis proyectos y crear otros nuevos que me parezcan interesantes; de ahí nace esta página, donde cualquiera puede ver esos proyectos e ideas.",
    "about.backend": "Backend",
    "about.graphics": "Gráficos y visión por computadora",
    "about.ai": "Herramientas de IA",
    "about.delivery": "DevOps y pruebas",
    "about.methods": "Metodología",
    "contact.title": "Contacto",
    "contact.text": "Disponible para trabajo remoto y proyectos de desarrollo backend o gráficos. Puedes escribirme a:",
    "footer": "Hecho con three.js.",
    "link.play": "Probar",
    "link.code": "Código fuente",
    "link.itch": "Página en itch.io",
    "link.download": "Descargar para Windows",
    "link.paper": "Leer el artículo",
    "stack": "Hecho con",
    "lang.button": "EN",
    "lang.label": "View in English",
  },
    en: {
    "skip": "Skip to projects",
    "nav.projects": "Projects",
    "nav.about": "About",
    "nav.contact": "Contact",
    "hero.lede": "Computer graphics engineer and backend developer. I love programming, writing, music, video games and the whole universe you can create with them.",
    "hero.hint": "Try moving your cursor (or your finger) over the dot grid.",
    "projects.title": "Projects",
    "projects.loading": "Loading projects…",
    "projects.error": "The project list didn't load. Reload the page to try again.",
    "about.title": "About",
    "about.p1": "I work as a software developer from Quito, Ecuador, fully remote. Day to day I build and maintain backend services for a logistics company, mostly in C# and .NET. Over the years I've worked with many languages and tools, and I pick up whatever a project needs quickly.",
    "about.p2": "I studied Computer Graphics Engineering at Universidad Central del Ecuador. In 2022 I published a paper in Revista Odigos proposing computer vision to control a virtual reality application. In 2024 I completed my thesis on using Bézier surfaces to generate 3D models from spatial data. Lately I've set out to polish my projects and build new ones I find interesting; that's how this page came to be, a place where anyone can explore those projects and ideas.",
    "about.backend": "Backend",
    "about.graphics": "Graphics and computer vision",
    "about.ai": "AI tools",
    "about.delivery": "DevOps and testing",
    "about.methods": "Methodology",
    "contact.title": "Contact",
    "contact.text": "Open to remote roles and projects in backend development or graphics. You can reach me at:",
    "footer": "Built with three.js.",
    "link.play": "Try it",
    "link.code": "Source code",
    "link.itch": "itch.io page",
    "link.download": "Download for Windows",
    "link.paper": "Read the paper",
    "stack": "Built with",
    "lang.button": "ES",
    "lang.label": "Ver en español",
  },
};

const STORAGE_KEY = "portfolio-lang";
const listeners = [];

function readSaved() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved in STRINGS ? saved : null;
  } catch {
    return null;
  }
}

let current = readSaved() || "en";

export function lang() {
  return current;
}

export function t(key) {
  return STRINGS[current][key] ?? STRINGS.en[key] ?? key;
}

/** Pick the current language's value from a {en, es} object (projects.json). */
export function pick(value) {
  if (value == null || typeof value === "string") return value;
  return value[current] ?? value.en;
}

export function onChange(callback) {
  listeners.push(callback);
}

export function apply() {
  document.documentElement.lang = current;
  for (const el of document.querySelectorAll("[data-i18n]")) {
    el.textContent = t(el.dataset.i18n);
  }
  const toggle = document.getElementById("lang-toggle");
  if (toggle) {
    toggle.textContent = t("lang.button");
    toggle.setAttribute("aria-label", t("lang.label"));
  }
}

export function setLang(next) {
  if (!(next in STRINGS) || next === current) return;
  current = next;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Private mode or blocked storage: the choice just won't be remembered.
  }
  apply();
  listeners.forEach((callback) => callback(current));
}

export function toggle() {
  setLang(current === "en" ? "es" : "en");
}
