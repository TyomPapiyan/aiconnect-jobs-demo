// Sample catalog for the demo: invented companies, not real vacancies.
export interface Job {
  id: string;
  title: string;
  company: string;
  city: string;
  remote: boolean;
  level: 'intern' | 'junior' | 'middle';
  skills: string[];
}

export const JOBS: Job[] = [
  { id: 'j1', title: 'Junior ML Engineer', company: 'Ararat Vision', city: 'Yerevan', remote: false, level: 'junior', skills: ['python', 'pytorch', 'computer vision'] },
  { id: 'j2', title: 'AI Engineer Intern', company: 'Sevan Labs', city: 'Yerevan', remote: true, level: 'intern', skills: ['python', 'llm', 'rag'] },
  { id: 'j3', title: 'Data Science Intern', company: 'Dilijan Data', city: 'Dilijan', remote: false, level: 'intern', skills: ['python', 'sql', 'statistics'] },
  { id: 'j4', title: 'Junior Python Developer', company: 'Gyumri Soft', city: 'Gyumri', remote: true, level: 'junior', skills: ['python', 'fastapi', 'docker'] },
  { id: 'j5', title: 'ML Engineer', company: 'Ararat Vision', city: 'Yerevan', remote: true, level: 'middle', skills: ['python', 'pytorch', 'mlops'] },
];

export interface JobQuery {
  query?: string;
  level?: Job['level'];
  remote?: boolean;
  limit?: number;
}

/** Case-insensitive match on title, company and skills, then exact filters; catalog order is kept. */
export function searchJobs(q: JobQuery, jobs: Job[] = JOBS): Job[] {
  const words = (q.query ?? '').toLowerCase().split(/\s+/).filter(Boolean);
  return jobs
    .filter((j) => (q.level ? j.level === q.level : true))
    .filter((j) => (q.remote === undefined ? true : j.remote === q.remote))
    .filter((j) => {
      const text = `${j.title} ${j.company} ${j.skills.join(' ')}`.toLowerCase();
      return words.every((w) => text.includes(w));
    })
    .slice(0, Math.min(Math.max(q.limit ?? 5, 1), 10));
}
