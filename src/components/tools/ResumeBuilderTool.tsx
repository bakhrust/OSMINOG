import React, { useState } from 'react';
import { Download, FileText, User } from 'lucide-react';
import { downloadText } from '../../utils/format';
import { useLang } from '../../utils/langContext';

export const ResumeBuilderTool: React.FC = () => {
  const { tx } = useLang();
  const [name, setName] = useState('Алексей Смирнов');
  const [role, setRole] = useState('Senior Frontend Developer');
  const [email, setEmail] = useState('alex@intab.app');
  const [phone, setPhone] = useState('+7 (999) 123-45-67');
  const [about, setAbout] = useState('Разработчик с 6+ опытом создания быстрых веб-приложений и интерфейсов.');
  const [skills, setSkills] = useState('React, TypeScript, Tailwind CSS, Node.js, Vite, Git');

  const resumeMarkdown = `# ${name}
### ${role}

- **Email:** ${email}
- **Phone:** ${phone}

## О себе
${about}

## Навыки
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
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">{tx('Желаемая должность')}</label>
            <input
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Email</label>
            <input
              type="text"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">{tx('Телефон')}</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">{tx('О себе')}</label>
            <textarea
              value={about}
              onChange={(e) => setAbout(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg resize-none"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">{tx('Навыки')}</label>
            <input
              type="text"
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
