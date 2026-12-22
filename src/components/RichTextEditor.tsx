import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  Bold, Italic, Underline, Strikethrough,
  Heading1, Heading2, Heading3,
  List, ListOrdered, Quote, Minus,
  AlignLeft, AlignCenter, AlignRight, AlignJustify,
  Link as LinkIcon, Unlink, RemoveFormatting,
  Undo2, Redo2, Code, Eye,
  type LucideIcon,
} from 'lucide-react';
import { useTranslation, type TranslationKey } from '../i18n';

export interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minHeight?: string;
  disabled?: boolean;
  className?: string;
}

/* ---------------- toolbar config ---------------- */

interface ToolbarItem {
  titleKey: TranslationKey;
  icon?: LucideIcon;
  labelKey?: TranslationKey;
  command?: string;
  arg?: string;
  action?: 'insertLink';
}

const TOOLBAR_GROUPS: ToolbarItem[][] = [
  [
    { titleKey: 'richText.tools.heading1', command: 'formatBlock', arg: '<h1>', icon: Heading1 },
    { titleKey: 'richText.tools.heading2', command: 'formatBlock', arg: '<h2>', icon: Heading2 },
    { titleKey: 'richText.tools.heading3', command: 'formatBlock', arg: '<h3>', icon: Heading3 },
    { titleKey: 'richText.tools.normalParagraph', command: 'formatBlock', arg: '<p>', labelKey: 'richText.paragraphLabel' },
  ],
  [
    { titleKey: 'richText.tools.bold', command: 'bold', icon: Bold },
    { titleKey: 'richText.tools.italic', command: 'italic', icon: Italic },
    { titleKey: 'richText.tools.underline', command: 'underline', icon: Underline },
    { titleKey: 'richText.tools.strikethrough', command: 'strikeThrough', icon: Strikethrough },
  ],
  [
    { titleKey: 'richText.tools.bulletedList', command: 'insertUnorderedList', icon: List },
    { titleKey: 'richText.tools.numberedList', command: 'insertOrderedList', icon: ListOrdered },
    { titleKey: 'richText.tools.blockquote', command: 'formatBlock', arg: '<blockquote>', icon: Quote },
    { titleKey: 'richText.tools.horizontalDivider', command: 'insertHorizontalRule', icon: Minus },
  ],
  [
    { titleKey: 'richText.tools.alignLeft', command: 'justifyLeft', icon: AlignLeft },
    { titleKey: 'richText.tools.alignCenter', command: 'justifyCenter', icon: AlignCenter },
    { titleKey: 'richText.tools.alignRight', command: 'justifyRight', icon: AlignRight },
    { titleKey: 'richText.tools.justify', command: 'justifyFull', icon: AlignJustify },
  ],
  [
    { titleKey: 'richText.tools.insertLink', action: 'insertLink', icon: LinkIcon },
    { titleKey: 'richText.tools.removeLink', command: 'unlink', icon: Unlink },
    { titleKey: 'richText.tools.clearFormatting', command: 'removeFormat', icon: RemoveFormatting },
  ],
  [
    { titleKey: 'richText.tools.undo', command: 'undo', icon: Undo2 },
    { titleKey: 'richText.tools.redo', command: 'redo', icon: Redo2 },
  ],
];

const GROUP_CLASSES =
  'flex items-center space-x-0.5 px-1 border-r border-slate-200 dark:border-slate-700';
const BUTTON_BASE =
  'p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 transition-colors cursor-pointer text-slate-700 dark:text-slate-300';
const BUTTON_LABEL =
  'px-2 py-1 text-[11px] font-semibold rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 transition-colors cursor-pointer';

/** Typography styles applied inside the contentEditable area. */
const EDITOR_PROSE_CLASSES = `
  p-5 text-xs text-slate-800 dark:text-slate-200 font-sans focus:outline-none overflow-y-auto leading-relaxed
  [&_h1]:text-xl [&_h1]:font-bold [&_h1]:text-slate-900 [&_h1]:dark:text-white [&_h1]:mt-4 [&_h1]:mb-2
  [&_h2]:text-base [&_h2]:font-bold [&_h2]:text-slate-900 [&_h2]:dark:text-white [&_h2]:mt-3 [&_h2]:mb-2
  [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-slate-800 [&_h3]:dark:text-slate-200 [&_h3]:mt-2 [&_h3]:mb-1
  [&_p]:mb-2.5
  [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-2 [&_ul]:space-y-1
  [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:my-2 [&_ol]:space-y-1
  [&_li]:text-slate-700 [&_li]:dark:text-slate-300
  [&_blockquote]:border-l-3 [&_blockquote]:border-[#38B449] [&_blockquote]:pl-3 [&_blockquote]:italic
    [&_blockquote]:text-slate-500 [&_blockquote]:dark:text-slate-400 [&_blockquote]:my-3
  [&_a]:text-[#38B449] [&_a]:underline [&_a]:font-medium hover:[&_a]:text-[#2e963c]
  [&_hr]:my-4 [&_hr]:border-slate-200 [&_hr]:dark:border-slate-700
  [&_strong]:font-bold [&_strong]:text-slate-900 [&_strong]:dark:text-white
`.trim().replace(/\s+/g, ' ');

/* ---------------- component ---------------- */

/**
 * Lightweight WYSIWYG HTML editor built on `contentEditable` + `document.execCommand`,
 * paired with a raw HTML source toggle and inline link insertion bar.
 * `lastEmittedValue` prevents cursor resets by skipping DOM re-assignment on internal edits.
 */
export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value,
  onChange,
  placeholder,
  minHeight = '360px',
  disabled = false,
  className = '',
}) => {
  const { t } = useTranslation();
  const resolvedPlaceholder = placeholder ?? t('richText.defaultPlaceholder');
  const editorRef = useRef<HTMLDivElement>(null);
  const lastEmittedValue = useRef(value);

  const [isSourceMode, setIsSourceMode] = useState(false);
  const [sourceCode, setSourceCode] = useState(value);
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');

  const toolbarDisabled = disabled || isSourceMode;

  // Sync externally changed value (e.g. policy switch/reset) into the editor
  useEffect(() => {
    if (editorRef.current && value !== lastEmittedValue.current) {
      editorRef.current.innerHTML = value;
      lastEmittedValue.current = value;
    }
    setSourceCode(value);
  }, [value]);

  // Emit edits from contentEditable without re-rendering the editor itself
  const handleInput = useCallback(() => {
    if (!editorRef.current) return;
    const html = editorRef.current.innerHTML;
    lastEmittedValue.current = html;
    onChange(html);
  }, [onChange]);

  const executeCommand = (command: string, arg?: string) => {
    if (toolbarDisabled) return;
    editorRef.current?.focus();
    document.execCommand(command, false, arg);
    handleInput();
  };

  const handleInsertLink = () => {
    const input = linkUrl.trim();
    if (!input) return;
    const url = /^https?:\/\//i.test(input) ? input : `https://${input}`;
    executeCommand('createLink', url);
    setLinkUrl('');
    setLinkModalOpen(false);
  };

  const handleLinkKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleInsertLink();
    } else if (e.key === 'Escape') {
      setLinkModalOpen(false);
    }
  };

  const handleToggleSourceMode = () => {
    if (isSourceMode) {
      if (editorRef.current) editorRef.current.innerHTML = sourceCode;
      lastEmittedValue.current = sourceCode;
      onChange(sourceCode);
      setIsSourceMode(false);
    } else {
      setSourceCode(editorRef.current?.innerHTML || '');
      setIsSourceMode(true);
    }
  };

  const handleSourceChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setSourceCode(e.target.value);
    lastEmittedValue.current = e.target.value;
    onChange(e.target.value);
  };

  return (
    <div
      className={`border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-white dark:bg-slate-900 transition-all focus-within:ring-2 focus-within:ring-[#38B449]/20 focus-within:border-[#38B449] ${className}`}
    >
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1 p-2 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-300 select-none">
        {TOOLBAR_GROUPS.map((group, i) => (
          <div key={i} className={GROUP_CLASSES}>
            {group.map((item) => {
              const title = t(item.titleKey);
              return (
                <button
                  key={item.titleKey}
                  type="button"
                  title={title}
                  disabled={toolbarDisabled}
                  onClick={() =>
                    item.action === 'insertLink'
                      ? setLinkModalOpen(true)
                      : executeCommand(item.command!, item.arg)
                  }
                  className={item.labelKey ? BUTTON_LABEL : BUTTON_BASE}
                >
                  {item.icon ? <item.icon className="w-4 h-4" /> : item.labelKey ? t(item.labelKey) : null}
                </button>
              );
            })}
          </div>
        ))}

        <button
          type="button"
          title={isSourceMode ? t('richText.switchToVisual') : t('richText.viewHtmlSource')}
          onClick={handleToggleSourceMode}
          className={`ml-auto flex items-center space-x-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
            isSourceMode
              ? 'bg-[#38B449] text-white shadow-2xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
          }`}
        >
          {isSourceMode ? (
            <>
              <Eye className="w-3.5 h-3.5" />
              <span>{t('richText.visualEditor')}</span>
            </>
          ) : (
            <>
              <Code className="w-3.5 h-3.5" />
              <span>{t('richText.htmlSource')}</span>
            </>
          )}
        </button>
      </div>

      {/* Insert Link bar */}
      {linkModalOpen && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 border-b border-emerald-200 dark:border-emerald-800/40 flex flex-wrap sm:flex-nowrap items-center gap-2">
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={handleLinkKeyDown}
            placeholder={t('richText.linkPlaceholder')}
            autoFocus
            className="flex-1 min-w-0 w-full sm:w-auto px-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-[#38B449]"
          />
          <button
            type="button"
            onClick={handleInsertLink}
            className="px-3 py-1.5 text-xs font-semibold bg-[#38B449] text-white rounded-lg hover:bg-[#2e963c] transition-colors cursor-pointer"
          >
            {t('richText.insert')}
          </button>
          <button
            type="button"
            onClick={() => setLinkModalOpen(false)}
            className="px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
          >
            {t('common.cancel')}
          </button>
        </div>
      )}

      {/* Editing area */}
      {isSourceMode ? (
        <textarea
          value={sourceCode}
          onChange={handleSourceChange}
          placeholder={t('richText.rawHtmlPlaceholder')}
          style={{ minHeight }}
          className="w-full p-4 font-mono text-xs leading-relaxed text-slate-100 bg-slate-900 dark:bg-slate-950 focus:outline-none resize-y"
        />
      ) : (
        <div
          ref={editorRef}
          contentEditable={!disabled}
          onInput={handleInput}
          data-placeholder={resolvedPlaceholder}
          style={{ minHeight }}
          className={EDITOR_PROSE_CLASSES}
        />
      )}
    </div>
  );
};