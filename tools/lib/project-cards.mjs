/** The project cards of the home page, drawn by the page's own code (src/home/js/project-card.js). */
export const projectCards = (catalogue, card) => new Function(`${catalogue}\n;${card}\n;return PROJECT_CATALOG.map(projectCard).join('');`)();
