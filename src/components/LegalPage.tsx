import React from 'react';
import { ArrowLeft, FileCheck2, Mail, ShieldCheck } from 'lucide-react';
import { Lang } from '../utils/i18n';
import { useLang } from '../utils/langContext';
import { LegalPageKind } from '../utils/seoMeta';
import {
  FOUNDER_EMAIL,
  FOUNDER_TG_HANDLE,
  FOUNDER_TG_URL,
  FOUNDER_X_HANDLE,
  FOUNDER_X_URL,
  TelegramIcon,
  XLogoIcon,
} from './FounderFeedback';

interface LegalSection {
  title: string;
  body: string[];
}

interface LegalDocContent {
  updated: string;
  intro: string;
  sections: LegalSection[];
}

const LEGAL_COPY: Record<
  Lang,
  {
    backLabel: string;
    privacyTab: string;
    termsTab: string;
    contactLabel: string;
    privacy: LegalDocContent;
    terms: LegalDocContent;
  }
> = {
  ru: {
    backLabel: 'На главную',
    privacyTab: 'Политика конфиденциальности',
    termsTab: 'Условия использования',
    contactLabel: 'Контакты разработчика',
    privacy: {
      updated: 'Обновлено: декабрь 2026',
      intro:
        'InTab создан по принципу «сначала приватность». Все 100 инструментов работают непосредственно в памяти вашего браузера без передачи обрабатываемых файлов на наши или сторонние серверы.',
      sections: [
        {
          title: '1. Обработка файлов — 0 байт на сервер',
          body: [
            'Документы PDF, Word, Excel, фотографии, видео, аудио, тексты и ключи шифрования обрабатываются локально на вашем устройстве средствами вашего браузера (HTML5 Canvas, Web Audio, WebAssembly, Web Crypto API).',
            'Мы не загружаем, не сохраняем и не просматриваем содержимое ваших файлов.',
          ],
        },
        {
          title: '2. Локальное хранилище браузера (localStorage)',
          body: [
            'Для удобства работы ваш браузер локально сохраняет выбранную тему оформления, язык интерфейса, список избранных и недавно открытых инструментов, состояние окна поддержки и случайный анонимный идентификатор посетителя.',
            'Вы можете в любой момент очистить эти данные в настройках браузера или в разделе настроек InTab.',
          ],
        },
        {
          title: '3. Анонимная статистика посещений',
          body: [
            'Чтобы понимать востребованность инструментов, сайт фиксирует только обезличенные счётчики: просмотр страниц, факт запуска конкретного инструмента, тип устройства (десктоп/планшет/смартфон) и язык интерфейса.',
            'Мы не собираем имена, email-адреса, платёжные реквизиты, имена файлов или содержимое документов, а также не используем сторонние рекламные трекеры.',
          ],
        },
        {
          title: '4. Внешние ссылки и обратная связь',
          body: [
            'Если вы добровольно пишете разработчику на электронную почту, в X или Telegram либо переходите по внешним ссылкам, обработка вашего сообщения регулируется правилами соответствующего почтового или коммуникационного сервиса.',
          ],
        },
      ],
    },
    terms: {
      updated: 'Обновлено: декабрь 2026',
      intro:
        'Используя веб-сервис InTab, вы соглашаетесь с настоящими простыми условиями использования.',
      sections: [
        {
          title: '1. Бесплатный доступ и назначение сервиса',
          body: [
            'InTab предоставляет бесплатные онлайн-утилиты для работы с документами, медиа, текстом и кодом прямо в браузере без обязательной регистрации.',
          ],
        },
        {
          title: '2. Ответственность за файлы и резервные копии',
          body: [
            'Вы самостоятельно несёте ответственность за законность и права на файлы, которые обрабатываете в браузере. Перед преобразованием, сжатием, редактированием или шифрованием важных документов рекомендуем сохранять их резервную копию.',
          ],
        },
        {
          title: '3. Отказ от гарантий («как есть»)',
          body: [
            'Сервис и все расчётные модули (включая конвертеры, OCR, финансовые, налоговые и бизнес-калькуляторы) предоставляются «как есть» без явных или подразумеваемых гарантий точности, бесперебойности или пригодности для конкретной юридической или бухгалтерской цели.',
            'Разработчик не несёт ответственности за возможную потерю данных, искажение форматирования или косвенные убытки, возникшие при использовании инструментов в браузере.',
          ],
        },
        {
          title: '4. Добровольная поддержка проекта',
          body: [
            'Все инструменты бесплатны. Любые криптовалютные переводы в поддержку развития проекта являются сугубо добровольными, невозвратными и не создают платных обязательств или подписок.',
          ],
        },
      ],
    },
  },
  en: {
    backLabel: 'Back to Home',
    privacyTab: 'Privacy Policy',
    termsTab: 'Terms of Use',
    contactLabel: 'Developer Contact',
    privacy: {
      updated: 'Updated: December 2026',
      intro:
        'InTab is built around a local-first privacy architecture. All 100 tools execute inside your browser memory without uploading your files to our servers or third-party processors.',
      sections: [
        {
          title: '1. File Processing — Zero Server Uploads',
          body: [
            'PDFs, Word documents, Excel spreadsheets, images, audio, video, text, and encryption keys are processed directly on your device using browser APIs (HTML5 Canvas, Web Audio, WebAssembly, Web Crypto).',
            'We never upload, inspect, log, or store the contents or filenames of your documents.',
          ],
        },
        {
          title: '2. Browser Local Storage',
          body: [
            'InTab stores your theme preference, interface language, favorite tools, recent tool history, support notice state, and a random anonymous visitor identifier in your browser’s localStorage.',
            'You can clear this data at any time through your browser settings or InTab’s Settings menu.',
          ],
        },
        {
          title: '3. Minimal Anonymous Usage Analytics',
          body: [
            'To improve the catalog, InTab records strictly aggregated counts: page views, tool launch events, coarse device category (desktop, tablet, mobile), and selected interface language.',
            'We do not collect names, emails, payment details, personal profiles, or third-party ad tracking cookies.',
          ],
        },
        {
          title: '4. Direct Contact & External Links',
          body: [
            'If you choose to email the developer or open external links to X or Telegram, those communications are governed by your chosen email provider or platform’s privacy practices.',
          ],
        },
      ],
    },
    terms: {
      updated: 'Updated: December 2026',
      intro:
        'By accessing or using InTab, you agree to the straightforward terms below.',
      sections: [
        {
          title: '1. Free Browser Utilities',
          body: [
            'InTab offers free browser-based utilities for documents, media, text, design, and code without mandatory user accounts.',
          ],
        },
        {
          title: '2. User Content & Backups',
          body: [
            'You retain full responsibility for the legality and rights to any files you process locally. Always keep backup copies of important files before converting, compressing, redacting, or encrypting them.',
          ],
        },
        {
          title: '3. Disclaimer of Warranties (“As Is”)',
          body: [
            'All tools—including file converters, OCR, PDF tools, and financial or unit-economics calculators—are provided “AS IS” without warranties of any kind regarding accuracy, completeness, or uninterrupted availability.',
            'To the maximum extent permitted by law, the developer is not liable for data loss, formatting artifacts, or damages arising from using the tools.',
          ],
        },
        {
          title: '4. Voluntary Donations',
          body: [
            'Every tool on InTab is free. Any cryptocurrency donation made to support upkeep and development is purely voluntary, non-refundable, and does not create a paid service agreement.',
          ],
        },
      ],
    },
  },
  ja: {
    backLabel: 'ホームに戻る',
    privacyTab: 'プライバシーポリシー',
    termsTab: '利用規約',
    contactLabel: '開発者の連絡先',
    privacy: {
      updated: '更新日：2026年12月',
      intro:
        'InTab はローカルファーストのプライバシー設計を採用しています。全100ツールはブラウザ内で動作し、ファイルをサーバーにアップロードすることはありません。',
      sections: [
        {
          title: '1. ファイル処理（サーバー送信 0バイト）',
          body: [
            'PDF、Word、Excel、画像、動画、音声、暗号化データはすべてお使いの端末上のブラウザ内でローカル処理されます。ファイル内容やファイル名をサーバーに送信・保存することはありません。',
          ],
        },
        {
          title: '2. ブラウザのローカル保存（localStorage）',
          body: [
            '外観テーマ、表示言語、お気に入り、最近使ったツール履歴、サポート案内表示フラグ、および匿名訪問IDをブラウザの localStorage に保存します。設定またはブラウザからいつでも削除できます。',
          ],
        },
        {
          title: '3. 最小限の匿名利用統計',
          body: [
            'サービスの品質向上のため、ページ閲覧数、ツール起動回数、端末種別、使用言語などの匿名統計のみを記録します。個人情報や広告トラッカーは使用しません。',
          ],
        },
      ],
    },
    terms: {
      updated: '更新日：2026年12月',
      intro: 'InTab をご利用いただくことで、以下の利用規約に同意したものとみなされます。',
      sections: [
        {
          title: '1. サービスの提供と利用責任',
          body: [
            'InTab は登録不要で無料のブラウザツールを提供します。処理するファイルの権利や適法性についてはユーザーご自身の責任となります。重要なファイルは事前にバックアップを保存してください。',
          ],
        },
        {
          title: '2. 免責事項（現状有姿）',
          body: [
            'すべての変換機能・OCR・各種計算ツールは「現状有姿」で提供され、正確性や完全性を保証するものではありません。利用に伴うデータ損失や損害について開発者は責任を負いません。',
          ],
        },
        {
          title: '3. 任意の支援（寄付）',
          body: [
            '暗号資産による寄付は開発支援のための任意のものであり、返金不可・有料契約を伴わないものとします。',
          ],
        },
      ],
    },
  },
  ko: {
    backLabel: '홈으로',
    privacyTab: '개인정보처리방침',
    termsTab: '이용약관',
    contactLabel: '개발자 연락처',
    privacy: {
      updated: '업데이트: 2026년 12월',
      intro:
        'InTab은 로컬 우선 개인정보 보호 원칙으로 설계되었습니다. 100개의 도구는 모두 브라우저 메모리 내에서 실행되며 파일을 서버로 업로드하지 않습니다.',
      sections: [
        {
          title: '1. 파일 처리 (서버 전송 0바이트)',
          body: [
            'PDF, Word, Excel, 이미지, 오디오, 비디오 및 암호화 데이터는 모두 사용자 기기의 브라우저에서 로컬로 처리됩니다. 당사는 파일 내용이나 파일명을 수집하거나 저장하지 않습니다.',
          ],
        },
        {
          title: '2. 브라우저 로컬 저장소',
          body: [
            '테마, 언어 설정, 즐겨찾기, 최근 도구 기록, 지원 안내 상태 및 익명 방문자 식별자가 브라우저 localStorage에 저장되며 설정에서 언제든 삭제할 수 있습니다.',
          ],
        },
        {
          title: '3. 최소한의 익명 사용 통계',
          body: [
            '서비스 개선을 위해 페이지 조회수, 도구 실행 횟수, 기기 유형, 선택 언어 같은 비식별 통계만 기록하며 광고 추적 쿠키는 사용하지 않습니다.',
          ],
        },
      ],
    },
    terms: {
      updated: '업데이트: 2026년 12월',
      intro: 'InTab을 이용하시면 아래 이용약관에 동의하는 것으로 간주됩니다.',
      sections: [
        {
          title: '1. 서비스 이용 및 백업 권장',
          body: [
            '사용자는 로컬에서 처리하는 파일의 적법성과 권리에 대한 책임을 집니다. 중요한 문서는 변환·압축·암호화 전에 반드시 백업을 보관하시기 바랍니다.',
          ],
        },
        {
          title: '2. 보증의 부인',
          body: [
            '모든 도구와 계산기는 "있는 그대로(AS IS)" 제공되며 결과의 정확성이나 무중단 운영을 보증하지 않습니다. 이용으로 발생한 데이터 손실이나 손해에 대해 개발자는 책임을 지지 않습니다.',
          ],
        },
        {
          title: '3. 자발적 후원',
          body: [
            '암호화폐 후원은 전적으로 자발적이며 환불이 불가능하고 유료 서비스 계약을 구성하지 않습니다.',
          ],
        },
      ],
    },
  },
  ar: {
    backLabel: 'العودة للرئيسية',
    privacyTab: 'سياسة الخصوصية',
    termsTab: 'شروط الاستخدام',
    contactLabel: 'تواصل مع المطوّر',
    privacy: {
      updated: 'التحديث: ديسمبر 2026',
      intro:
        'تم بناء InTab وفق مبدأ المعالجة المحلية والخصوصية أولاً. تعمل جميع الأدوات الـ 100 داخل متصفحك مباشرة دون رفع ملفاتك إلى أي خادم.',
      sections: [
        {
          title: '1. معالجة الملفات محلياً بنسبة 100%',
          body: [
            'تتم معالجة ملفات PDF وWord وExcel والصور والفيديو والصوت والتشفير محلياً على جهازك داخل المتصفح. لا نقوم برفع أو حفظ أو الاطلاع على ملفاتك أبداً.',
          ],
        },
        {
          title: '2. التخزين المحلي في المتصفح',
          body: [
            'يحفظ المتصفح محلياً المظهر المختار، اللغة، المفضلة، سجل الأدوات الأخيرة، ومعرّفاً عشوائياً مجهولاً للإحصائيات. يمكنك مسح هذه البيانات في أي وقت من الإعدادات.',
          ],
        },
        {
          title: '3. إحصائيات استخدام مجهولة الهوية',
          body: [
            'نجمع فقط عدادات إجمالية غير شخصية مثل عدد الزيارات، استخدام الأدوات، نوع الجهاز، واللغة لتحسين الخدمة، دون أي ملفات تعريف تتبع إعلانية.',
          ],
        },
      ],
    },
    terms: {
      updated: 'التحديث: ديسمبر 2026',
      intro: 'باستخدامك لموقع InTab فإنك توافق على شروط الاستخدام الموضحة أدناه.',
      sections: [
        {
          title: '1. مسؤولية المستخدم والنسخ الاحتياطي',
          body: [
            'أنت المسؤول الوحيد عن حقوق وقانونية الملفات التي تعالجها محلياً. يُنصح دائماً بالاحتفاظ بنسخة احتياطية من ملفاتك المهمة قبل التحويل أو التشفير.',
          ],
        },
        {
          title: '2. إخلاء المسؤولية',
          body: [
            'تُقدَّم جميع الأدوات والحاسبات "كما هي" دون أي ضمانات بشأن الدقة أو التوفر المستمر، ولا يتحمل المطوّر أي مسؤولية عن فقدان البيانات أو الأضرار الناتجة عن الاستخدام.',
          ],
        },
        {
          title: '3. التبرعات الطوعية',
          body: [
            'جميع الأدوات مجانية بالكامل، وأي تبرع لدعم المشروع يكون طوعياً وغير قابل للاسترداد.',
          ],
        },
      ],
    },
  },
  zh: {
    backLabel: '返回首页',
    privacyTab: '隐私政策',
    termsTab: '使用条款',
    contactLabel: '开发者联系方式',
    privacy: {
      updated: '更新日期：2026 年 12 月',
      intro:
        'InTab 采用“本地优先”的隐私架构。全部 100 款工具均在您的浏览器内存中运行，不会将您的文件上传到任何服务器。',
      sections: [
        {
          title: '1. 文件处理 — 向服务器发送 0 字节',
          body: [
            'PDF、Word、Excel、图片、音视频与加密数据均通过浏览器本地 API 直接在您的设备上完成处理。我们不会上传、查看或存储您的任何文件与文件名。',
          ],
        },
        {
          title: '2. 浏览器本地存储（localStorage）',
          body: [
            '您的主题模式、界面语言、收藏夹、最近使用记录、支持弹窗状态及匿名随机访客 ID 仅保存在浏览器本地，可随时在设置中清除。',
          ],
        },
        {
          title: '3. 最简匿名访问统计',
          body: [
            '为优化工具目录，网站仅统计聚合后的页面访问次数、工具启动次数、设备类型和界面语言，绝不收集姓名、邮箱或广告追踪 Cookie。',
          ],
        },
      ],
    },
    terms: {
      updated: '更新日期：2026 年 12 月',
      intro: '访问或使用 InTab 即表示您同意以下简明使用条款。',
      sections: [
        {
          title: '1. 免费服务与数据备份',
          body: [
            '您需对本地处理的文件内容与合法权利自行负责。建议在转换、压缩或加密重要文档前保留原始备份。',
          ],
        },
        {
          title: '2. 免责声明（按“现状”提供）',
          body: [
            '所有工具与财务/计算器模块均按“现状”免费提供，不对结果准确性或服务不中断作任何保证。因使用工具造成的数据损失或间接损失，开发者不承担责任。',
          ],
        },
        {
          title: '3. 自愿赞助',
          body: [
            'InTab 全部工具免费开放。任何支持项目维护的加密货币赞助均为纯自愿、不可退款的赠与，不构成付费服务合同。',
          ],
        },
      ],
    },
  },
  fr: {
    backLabel: 'Retour à l’accueil',
    privacyTab: 'Politique de confidentialité',
    termsTab: 'Conditions d’utilisation',
    contactLabel: 'Contact développeur',
    privacy: {
      updated: 'Mise à jour : décembre 2026',
      intro:
        'InTab repose sur une architecture strictement locale. Les 100 outils s’exécutent dans la mémoire de votre navigateur sans jamais envoyer vos fichiers sur nos serveurs.',
      sections: [
        {
          title: '1. Traitement des fichiers — 0 octet envoyé',
          body: [
            'Vos documents PDF, Word, Excel, images, vidéos, audios et clés de chiffrement sont traités localement sur votre appareil via les API du navigateur. Nous ne stockons ni ne consultons aucun fichier.',
          ],
        },
        {
          title: '2. Stockage local (localStorage)',
          body: [
            'Le thème, la langue, les favoris, l’historique récent et un identifiant visiteur anonyme sont conservés localement dans votre navigateur. Vous pouvez les effacer à tout moment dans les paramètres.',
          ],
        },
        {
          title: '3. Statistiques anonymes minimales',
          body: [
            'Seuls des compteurs agrégés (pages vues, outil utilisé, type d’appareil, langue) sont enregistrés pour améliorer le service, sans traceurs publicitaires ni données personnelles.',
          ],
        },
      ],
    },
    terms: {
      updated: 'Mise à jour : décembre 2026',
      intro: 'En utilisant InTab, vous acceptez les présentes conditions d’utilisation.',
      sections: [
        {
          title: '1. Contenu utilisateur et sauvegardes',
          body: [
            'Vous êtes responsable des droits sur les fichiers traités localement. Conservez toujours une copie de sauvegarde avant toute conversion, compression ou chiffrement.',
          ],
        },
        {
          title: '2. Exclusion de garantie (« en l’état »)',
          body: [
            'Tous les outils et calculateurs sont fournis gratuitement « en l’état » sans garantie d’exactitude ou de disponibilité continue. Le développeur décline toute responsabilité en cas de perte de données.',
          ],
        },
        {
          title: '3. Dons volontaires',
          body: [
            'Tout don en cryptomonnaie pour soutenir le projet est strictement volontaire, non remboursable et n’ouvre aucun engagement contractuel.',
          ],
        },
      ],
    },
  },
};

interface LegalPageProps {
  kind: LegalPageKind;
  onNavigateLegal: (kind: LegalPageKind) => void;
  onBackHome: () => void;
}

export const LegalPage: React.FC<LegalPageProps> = ({
  kind,
  onNavigateLegal,
  onBackHome,
}) => {
  const { lang } = useLang();
  const copy = LEGAL_COPY[lang] || LEGAL_COPY.en;
  const doc = kind === 'privacy' ? copy.privacy : copy.terms;

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-panel-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <a
          href="/"
          onClick={(e) => {
            if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
              e.preventDefault();
              onBackHome();
            }
          }}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5F5F6A] dark:text-[#9A9AA4] hover:text-[#131316] dark:hover:text-[#F5F5F7] transition-colors duration-150"
        >
          <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
          <span>{copy.backLabel}</span>
        </a>

        <div className="inline-flex items-center gap-1 p-1 bg-[#F5F5F7] dark:bg-[#161718] border border-[#131316]/8 dark:border-white/8 rounded-[12px]">
          <a
            href="/privacy"
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                onNavigateLegal('privacy');
              }
            }}
            className={`px-3 h-7.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-[9px] transition-colors duration-150 whitespace-nowrap ${
              kind === 'privacy'
                ? 'bg-white dark:bg-[#1F211F] text-[#131316] dark:text-[#B8F25C] shadow-[0_1px_2px_rgba(0,0,0,0.06)] font-semibold'
                : 'text-[#5F5F6A] dark:text-[#9A9AA4] hover:text-[#131316] dark:hover:text-[#F5F5F7]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{copy.privacyTab}</span>
          </a>
          <a
            href="/terms"
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                onNavigateLegal('terms');
              }
            }}
            className={`px-3 h-7.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-[9px] transition-colors duration-150 whitespace-nowrap ${
              kind === 'terms'
                ? 'bg-white dark:bg-[#1F211F] text-[#131316] dark:text-[#B8F25C] shadow-[0_1px_2px_rgba(0,0,0,0.06)] font-semibold'
                : 'text-[#5F5F6A] dark:text-[#9A9AA4] hover:text-[#131316] dark:hover:text-[#F5F5F7]'
            }`}
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>{copy.termsTab}</span>
          </a>
        </div>
      </div>

      <article className="rounded-[24px] border border-[#131316]/8 dark:border-white/8 bg-[#F5F5F7] dark:bg-[#161718] p-6 sm:p-8 space-y-6">
        <header className="space-y-2 border-b border-[#131316]/8 dark:border-white/8 pb-5">
          <div className="flex items-center gap-2 font-mono text-[11px] text-[#4A6E16] dark:text-[#B8F25C]">
            <span>InTab</span>
            <span aria-hidden="true">·</span>
            <span>{doc.updated}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-[#131316] dark:text-[#F5F5F7]">
            {kind === 'privacy' ? copy.privacyTab : copy.termsTab}
          </h1>
          <p className="text-sm text-[#5F5F6A] dark:text-[#9A9AA4] leading-relaxed">
            {doc.intro}
          </p>
        </header>

        <div className="space-y-5">
          {doc.sections.map((section) => (
            <section
              key={section.title}
              className="rounded-[18px] bg-white dark:bg-[#121312] border border-[#131316]/8 dark:border-white/8 p-5 space-y-2"
            >
              <h2 className="font-display text-sm sm:text-base font-bold text-[#131316] dark:text-[#F5F5F7]">
                {section.title}
              </h2>
              {section.body.map((paragraph, index) => (
                <p
                  key={index}
                  className="text-xs sm:text-[13px] text-[#5F5F6A] dark:text-[#9A9AA4] leading-relaxed"
                >
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </div>

        <footer className="pt-4 border-t border-[#131316]/8 dark:border-white/8 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-[#5F5F6A] dark:text-[#9A9AA4] font-medium">
            {copy.contactLabel}:
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href={`mailto:${FOUNDER_EMAIL}`}
              className="inline-flex items-center gap-1.5 font-mono text-[#131316] dark:text-[#F5F5F7] hover:text-[#4A6E16] dark:hover:text-[#B8F25C] transition-colors"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>{FOUNDER_EMAIL}</span>
            </a>
            <a
              href={FOUNDER_TG_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-mono text-[#131316] dark:text-[#F5F5F7] hover:text-[#4A6E16] dark:hover:text-[#B8F25C] transition-colors"
            >
              <TelegramIcon className="w-3.5 h-3.5" />
              <span>{FOUNDER_TG_HANDLE}</span>
            </a>
            <a
              href={FOUNDER_X_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-mono text-[#131316] dark:text-[#F5F5F7] hover:text-[#4A6E16] dark:hover:text-[#B8F25C] transition-colors"
            >
              <XLogoIcon className="w-3.5 h-3.5" />
              <span>{FOUNDER_X_HANDLE}</span>
            </a>
          </div>
        </footer>
      </article>
    </div>
  );
};
