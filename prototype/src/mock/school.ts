/** Mock School data. Class ids match the class agents' ids in config. */
export const classIds = ['calculus', 'physics', 'programming', 'writing', 'statistics'] as const;

/** [classId, title, days from today] — due at 23:59 local. */
export const mockTodos: [string, string, number][] = [
  ['physics', 'Problem set 5', -1],
  ['calculus', 'Problem set 4', 0],
  ['statistics', 'Quiz 5', 1],
  ['physics', 'Lab 3 report', 2],
  ['writing', 'Essay draft', 5],
  ['calculus', 'Midterm review sheet', 6],
  ['programming', 'Project 2: linked lists', 10],
  ['writing', 'Peer review', 12],
  ['statistics', 'Final project proposal', 20],
];

export const mockAgentNotes: Record<string, string> = {
  calculus: 'Chapter 6: integration by parts.\n- Choose u with LIATE.\n- Watch for repeated parts (e^x sin x).',
  physics: 'Unit 3: rotational motion.\n- τ = Iα\n- Lab 3 moved to Thursday.',
  programming: 'Project 2 spec: singly linked list with iterator.\n- Starter code in the course repo.',
  writing: 'Essay: 1500 words, 5 sources, MLA.\n- Thesis due with the draft.',
  statistics: 'Confidence intervals: x̄ ± z*·σ/√n.\n- Quiz 5 covers sections 7.1–7.3.',
};

export const mockMaterials: Record<string, string[]> = {
  calculus: ['syllabus.pdf', 'lecture-12-slides.pdf', 'problem-set-4.pdf'],
  physics: ['syllabus.pdf', 'lab-3-handout.pdf', 'unit-3-notes.pdf'],
  programming: ['syllabus.pdf', 'project-2-spec.md', 'starter-code.zip'],
  writing: ['syllabus.pdf', 'essay-rubric.pdf', 'mla-guide.pdf'],
  statistics: ['syllabus.pdf', 'chapter-7-slides.pdf', 'z-table.pdf'],
};
