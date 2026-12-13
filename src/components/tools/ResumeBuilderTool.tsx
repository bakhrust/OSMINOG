import React, { useEffect, useState } from 'react';
import { Download, User } from 'lucide-react';
import { downloadText } from '../../utils/format';
import type { Lang } from '../../utils/i18n';
import { useLang } from '../../utils/langContext';

interface ResumeSample {
  name: string;
  role: string;
  email: string;
  phone: string;
  about: string;
  skills: string;
}

const SAMPLE_RESUME_BY_LANG: Record<Lang, ResumeSample> = {
  ru: {
    name: 'Алексей Смирнов',
    role: 'Senior Frontend Developer',
    email: 'alex@intab.app',
    phone: '+7 (999) 123-45-67',
    about: 'Разработчик с 6+ опытом создания быстрых веб-приложений и интерфейсов.',
    skills: 'React, TypeScript, Tailwind CSS, Node.js, Vite, Git',
  },
  en: {
    name: 'Alex Mercer',
    role: 'Senior Frontend Developer',
    email: 'alex@intab.app',
    phone: '+1 (415) 555-0192',
    about: 'Software engineer with 6+ years building fast, local-first web applications and design systems.',
    skills: 'React, TypeScript, Tailwind CSS, Node.js, Vite, Git',
  },
  ja: {
    name: '佐藤 健太',
    role: 'シニアフロントエンドエンジニア',
    email: 'alex@intab.app',
    phone: '+81 90-1234-5678',
    about: '高速なWebアプリケーションとUIシステムの開発に6年以上携わっています。',
    skills: 'React, TypeScript, Tailwind CSS, Node.js, Vite, Git',
  },
  ko: {
    name: '김민수',
    role: '시니어 프론트엔드 개발자',
    email: 'alex@intab.app',
    phone: '+82 10-1234-5678',
    about: '빠른 웹 애플리케이션과 디자인 시스템 구축에 6년 이상의 경험을 보유하고 있습니다.',
    skills: 'React, TypeScript, Tailwind CSS, Node.js, Vite, Git',
  },
  ar: {
    name: 'أليكس ميرسر',
    role: 'مطور واجهات أمامية أول',
    email: 'alex@intab.app',
    phone: '+1 (415) 555-0192',
    about: 'مهندس برمجيات بخبرة تتجاوز 6 سنوات في بناء تطبيقات الويب السريعة وواجهات الاستخدام.',
    skills: 'React, TypeScript, Tailwind CSS, Node.js, Vite, Git',
  },
  zh: {
    name: '陈明轩',
    role: '高级前端开发工程师',
    email: 'alex@intab.app',
    phone: '+86 138 0013 8000',
    about: '拥有 6 年以上高性能 Web 应用与设计系统研发经验。',
    skills: 'React, TypeScript, Tailwind CSS, Node.js, Vite, Git',
  },
  fr: {
    name: 'Alexandre Mercier',
    role: 'Développeur Frontend Senior',
    email: 'alex@intab.app',
    phone: '+33 6 12 34 56 78',
    about: 'Ingénieur avec plus de 6 ans d’expérience dans la création d’applications web rapides et locales.',
    skills: 'React, TypeScript, Tailwind CSS, Node.js, Vite, Git',
  },
};

export const ResumeBuilderTool: React.FC = () => {
  const { lang, tx } = useLang();
  const [name, setName] = useState(() => SAMPLE_RESUME_BY_LANG[lang].name);
  const [role, setRole] = useState(() => SAMPLE_RESUME_BY_LANG[lang].role);
  const [email, setEmail] = useState(() => SAMPLE_RESUME_BY_LANG[lang].email);
  const [phone, setPhone] = useState(() => SAMPLE_RESUME_BY_LANG[lang].phone);
  const [about, setAbout] = useState(() => SAMPLE_RESUME_BY_LANG[lang].about);
  const [skills, setSkills] = useState(() => SAMPLE_RESUME_BY_LANG[lang].skills);
  const [edited, setEdited] = useState(false);

  useEffect(() => {
    if (!edited) {
      const sample = SAMPLE_RESUME_BY_LANG[lang];
      setName(sample.name);
      setRole(sample.role);
      setEmail(sample.email);
      setPhone(sample.phone);
      setAbout(sample.about);
      setSkills(sample.skills);
    }
  }, [lang, edited]);

  const resumeMarkdown = `# ${name}
### ${role}

- **Email:** ${email}
- **${tx('Телефон')}:** ${phone}

## ${tx('О себе')}
${about}

## ${tx('Навыки')}
${skills}
`;

  return (
    <div className="space-y-6">
      <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-4">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-[10px] bg-white dark:bg-[#1F211F] border border-[#131316]/10 dark:border-white/10 text-[#4A6E16] dark:text-[#B8F25C] flex items-center justify-center">
              <User className="w-4 h-4" />
            </span>
            <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">{tx('Конструктор резюме (CV)')}</h3>
          </div>
          <button
            type="button"
            onClick={() => downloadText(resumeMarkdown, 'resume.md')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] rounded-[10px] transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>{tx('Экспорт Markdown (.md)')}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">{tx('ФИО')}</label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setEdited(true);
                setName(e.target.value);
              }}
              className="w-full px-3 py-2 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">{tx('Желаемая должность')}</label>
            <input
              type="text"
              value={role}
              onChange={(e) => {
                setEdited(true);
                setRole(e.target.value);
              }}
              className="w-full px-3 py-2 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Email</label>
            <input
              type="text"
              value={email}
              onChange={(e) => {
                setEdited(true);
                setEmail(e.target.value);
              }}
              className="w-full px-3 py-2 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">{tx('Телефон')}</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => {
                setEdited(true);
                setPhone(e.target.value);
              }}
              className="w-full px-3 py-2 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">{tx('О себе')}</label>
            <textarea
              value={about}
              onChange={(e) => {
                setEdited(true);
                setAbout(e.target.value);
              }}
              rows={3}
              className="w-full px-3 py-2 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg resize-none"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">{tx('Навыки')}</label>
            <input
              type="text"
              value={skills}
              onChange={(e) => {
                setEdited(true);
                setSkills(e.target.value);
              }}
              className="w-full px-3 py-2 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
