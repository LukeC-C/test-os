/** Mock Work data. View-only: none of it is persisted. */
export const inbox = [
  { id: 'w1', from: 'Team lead', subject: 'Sprint review moved to Thursday', at: '09:12' },
  { id: 'w2', from: 'IT', subject: 'Password policy reminder', at: '08:40' },
  { id: 'w3', from: 'Scheduling', subject: 'Weekend roster published', at: 'Yesterday' },
  { id: 'w4', from: 'Training', subject: 'Course registration closes Friday', at: 'Mon' },
];

export interface FileNode {
  name: string;
  children?: FileNode[];
}

export const projectTree: FileNode[] = [
  {
    name: 'dashboard',
    children: [
      { name: 'src', children: [{ name: 'parser.ts' }, { name: 'chart.ts' }, { name: 'index.ts' }] },
      { name: 'tests', children: [{ name: 'parser.test.ts' }] },
      { name: 'README.md' },
    ],
  },
];

export const sampleCode = `export function parse(line: string) {
  const [date, value] = line.split(',');
  return { date: new Date(date), value: Number(value) };
}`;
