/* ---- Assistant Message View ---- */

import { useState, useCallback, useRef, type ReactNode, type ReactElement } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import type { BackgroundEvent, CardState, ChatMessage, FileAttachment, ToolCall } from '../../types';
import { IconCheck, IconChevronDown, IconXCircle, IconTool, IconCopy, IconSpinner, IconStopFilled, IconBroadcast } from './icons';
import { FileAttachmentCard } from './FileAttachmentCard';
import { ResponseHistory } from './ResponseHistory';
import styles from '../ChatView.module.css';

/* ---- Code Block with syntax highlighting and copy ---- */

function HighlightedCodeBlock({
  language,
  children,
}: {
  language: string;
  children: ReactNode;
}) {
  const [copied, setCopied] = useState(false);
  const codeRef = useRef<HTMLElement>(null);

  const handleCopy = useCallback(() => {
    // Extract text content from the highlighted code element
    const textContent = codeRef.current?.textContent || '';
    navigator.clipboard.writeText(textContent).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, []);

  return (
    <div className={styles.codeBlock}>
      <div className={styles.codeBlockHeader}>
        <span className={styles.codeBlockLang}>{language || 'code'}</span>
        <button
          className={`${styles.codeBlockCopy} ${copied ? styles.codeBlockCopied : ''}`}
          onClick={handleCopy}
        >
          {copied ? <><IconCheck /> Copied</> : <><IconCopy /> Copy</>}
        </button>
      </div>
      <div className={styles.codeBlockBody}>
        <pre>
          <code ref={codeRef} className={language ? `language-${language}` : ''}>
            {children}
          </code>
        </pre>
      </div>
    </div>
  );
}

/* ---- Tool Calls display ---- */

function ToolCallsSection({ toolCalls }: { toolCalls: ToolCall[] }) {
  const [expanded, setExpanded] = useState(false);
  const running = toolCalls.filter((t) => t.status === 'running').length;
  const done = toolCalls.filter((t) => t.status === 'done').length;

  if (toolCalls.length === 0) return null;

  return (
    <div className={styles.toolCalls}>
      <div className={styles.toolCallsHeader} onClick={() => setExpanded(!expanded)}>
        <span className={styles.toolCallIcon}><IconTool /></span>
        <span>
          {running > 0
            ? `Running ${toolCalls[toolCalls.length - 1]?.name}...`
            : `${done} tool${done !== 1 ? 's' : ''} used`}
        </span>
        <span className={`${styles.toolCallsChevron} ${expanded ? styles.toolCallsChevronOpen : ''}`}>
          <IconChevronDown />
        </span>
      </div>
      {expanded && (
        <div className={styles.toolCallsList}>
          {toolCalls.map((tool) => (
            <div key={`${tool.name}-${tool.detail}`} className={styles.toolCallItem}>
              <span className={styles.toolCallIcon}>
                {tool.status === 'running' ? (
                  <span className={styles.toolCallSpinner} />
                ) : (
                  <span className={styles.toolCallCheck}><IconCheck /></span>
                )}
              </span>
              <span className={styles.toolCallName}>{tool.name}</span>
              <span className={styles.toolCallDetail}>{tool.detail}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---- Background Tasks display ---- */

function BackgroundTasksSection({ tasks }: { tasks: BackgroundEvent[] }) {
  const [expanded, setExpanded] = useState(false);
  const running = tasks.filter((t) => t.status === 'running').length;

  if (tasks.length === 0) return null;

  function getStatusIcon(status: BackgroundEvent['status']) {
    switch (status) {
      case 'running':
        return <span className={styles.toolCallSpinner} />;
      case 'completed':
        return <span className={styles.toolCallCheck}><IconCheck /></span>;
      case 'failed':
        return <span className={styles.bgTaskFailed}><IconXCircle /></span>;
      case 'stopped':
        return <span className={styles.bgTaskStopped}><IconStopFilled /></span>;
    }
  }

  return (
    <div className={styles.toolCalls}>
      <div className={styles.toolCallsHeader} onClick={() => setExpanded(!expanded)}>
        <span className={styles.toolCallIcon}><IconBroadcast /></span>
        <span>
          {running > 0
            ? `${running} background task${running !== 1 ? 's' : ''} running`
            : `${tasks.length} background task${tasks.length !== 1 ? 's' : ''}`}
        </span>
        <span className={`${styles.toolCallsChevron} ${expanded ? styles.toolCallsChevronOpen : ''}`}>
          <IconChevronDown />
        </span>
      </div>
      {expanded && (
        <div className={styles.toolCallsList}>
          {tasks.map((task) => (
            <div key={task.taskId} className={styles.toolCallItem}>
              <span className={styles.toolCallIcon}>
                {getStatusIcon(task.status)}
              </span>
              <span className={styles.toolCallName}>{task.description}</span>
              <span className={styles.toolCallDetail}>
                <code className={styles.bgTaskId}>{task.taskId}</code>
                {task.lastEvent && (
                  <span className={styles.bgTaskLastEvent}> — {task.lastEvent}</span>
                )}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---- Status bar ---- */

function StatusIndicator({ status }: { status: CardState['status'] }) {
  if (status === 'thinking' || status === 'running') {
    return (
      <div className={styles.statusAnim}>
        <div className={styles.statusDots}>
          <span className={styles.statusDot} />
          <span className={styles.statusDot} />
          <span className={styles.statusDot} />
        </div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className={styles.statusBar}>
        <span className={`${styles.statusIcon} ${styles.statusError}`}><IconXCircle /></span>
        <span className={`${styles.statusLabel} ${styles.statusError}`}>ERROR</span>
      </div>
    );
  }

  return null;
}

/* ---- Pending Question ---- */

function PendingQuestionUI({
  question,
  onAnswer,
}: {
  question: NonNullable<CardState['pendingQuestion']>;
  onAnswer: (toolUseId: string, answer: string) => void;
}) {
  return (
    <div className={styles.pendingQuestion}>
      {question.questions.map((q, qi) => (
        <div key={qi}>
          <div className={styles.pendingQuestionHeader}>{q.header}</div>
          <div className={styles.pendingQuestionText}>{q.question}</div>
          <div className={styles.pendingOptions}>
            {q.options.map((opt, oi) => (
              <button
                key={oi}
                className={styles.optionBtn}
                onClick={() => onAnswer(question.toolUseId, opt.label)}
              >
                {opt.label}
                {opt.description && <span className={styles.optionBtnDesc}>{opt.description}</span>}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---- Main assistant message component ---- */

interface AssistantMessageProps {
  msg: ChatMessage;
  onAnswer: (toolUseId: string, answer: string) => void;
  onPreview?: (f: FileAttachment) => void;
}

export function AssistantMessageView({ msg, onAnswer, onPreview }: AssistantMessageProps) {
  const state = msg.state;
  if (!state) return <div className={styles.assistantMessage}>{msg.text}</div>;

  const markdownComponents = {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    code(props: any) {
      const { children, className, node: _node, ...rest } = props;
      const match = /language-(\w+)/.exec(className || '');
      // Check if this is a code block (has language or multiline content)
      // rehypeHighlight transforms code blocks into React elements, so children
      // may be an array of span elements rather than a string
      const isBlock = match || (Array.isArray(children) && children.length > 0) ||
        (typeof children === 'string' && children.includes('\n'));

      if (isBlock) {
        const language = match?.[1] || '';
        return <HighlightedCodeBlock language={language}>{children}</HighlightedCodeBlock>;
      }
      // Inline code
      return (
        <code className={className} {...rest}>
          {children}
        </code>
      );
    },
  };

  return (
    <div className={styles.assistantMessage}>
      {msg.botName && (
        <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--accent-text)', marginBottom: 6, letterSpacing: '0.3px' }}>
          @{msg.botName}
        </div>
      )}
      <StatusIndicator status={state.status} />
      {state.goalCondition && (
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 8,
            padding: '8px 12px',
            marginBottom: 8,
            borderRadius: 8,
            background: 'var(--accent-soft, rgba(99, 102, 241, 0.1))',
            border: '1px solid var(--accent-border, rgba(99, 102, 241, 0.3))',
            fontSize: 13,
            lineHeight: 1.5,
          }}
        >
          <span style={{ flexShrink: 0 }}>🎯</span>
          <span>
            <strong>Goal:</strong> {state.goalCondition}
          </span>
        </div>
      )}
      {state.teamState && (state.teamState.teammates.length > 0 || state.teamState.tasks.length > 0) && (
        <div
          style={{
            padding: '10px 12px',
            marginBottom: 8,
            borderRadius: 8,
            background: 'var(--surface-2, rgba(255, 255, 255, 0.04))',
            border: '1px solid var(--border, rgba(255, 255, 255, 0.08))',
            fontSize: 13,
            lineHeight: 1.55,
          }}
        >
          <div style={{ marginBottom: 6 }}>
            <strong>🧑‍🤝‍🧑 Team</strong>
            {state.teamState.name && (
              <code style={{ marginLeft: 6, opacity: 0.75 }}>{state.teamState.name}</code>
            )}
          </div>
          {state.teamState.teammates.length > 0 && (
            <div style={{ marginBottom: 6 }}>
              {state.teamState.teammates.map((m) => (
                <div key={m.name} style={{ display: 'flex', gap: 6, alignItems: 'baseline' }}>
                  <span>{m.status === 'working' ? '⏳' : '💤'}</span>
                  <code>{m.name}</code>
                  <span style={{ opacity: 0.6 }}>({m.status})</span>
                  {m.lastSubject && <span style={{ opacity: 0.7 }}>— {m.lastSubject}</span>}
                </div>
              ))}
            </div>
          )}
          {state.teamState.tasks.length > 0 && (
            <div>
              {state.teamState.tasks
                .filter((t) => t.status === 'in_progress')
                .map((t) => (
                  <div key={t.taskId}>
                    ⏳ {t.subject}
                    {t.teammate && <span style={{ opacity: 0.6 }}> → {t.teammate}</span>}
                  </div>
                ))}
              {state.teamState.tasks
                .filter((t) => t.status === 'completed')
                .slice(-5)
                .map((t) => (
                  <div key={t.taskId} style={{ opacity: 0.7 }}>
                    ✅ {t.subject}
                    {t.teammate && <span style={{ opacity: 0.6 }}> ({t.teammate})</span>}
                  </div>
                ))}
            </div>
          )}
        </div>
      )}
      <ToolCallsSection toolCalls={state.toolCalls} />
      <BackgroundTasksSection tasks={state.backgroundEvents || []} />
      {state.responseText && (
        <div className={styles.responseContent}>
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            rehypePlugins={[rehypeHighlight]}
            components={markdownComponents as unknown as Record<string, () => ReactNode>}
          >
            {state.responseText}
          </ReactMarkdown>
        </div>
      )}
      {state.errorMessage && (
        <div className={styles.errorBlock}>{state.errorMessage}</div>
      )}
      {state.pendingQuestion && (
        <PendingQuestionUI question={state.pendingQuestion} onAnswer={onAnswer} />
      )}
      {state.status === 'complete' && state.durationMs && (
        <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 10, fontFamily: 'var(--font-mono)' }}>
          {`${(state.durationMs / 1000).toFixed(1)}s`}
        </div>
      )}
      {/* Response history timeline - show during streaming and when complete */}
      {msg.meta?.responseSnapshots && msg.meta.responseSnapshots.length >= 1 && (
        <ResponseHistory
          snapshots={msg.meta.responseSnapshots}
          currentText={state.responseText}
          isStreaming={state.status !== 'complete' && state.status !== 'error'}
        />
      )}
      {/* Output file attachments */}
      {msg.attachments && msg.attachments.length > 0 && (
        <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {msg.attachments.map((file, fi) => (
            <FileAttachmentCard key={fi} file={file} compact onPreview={onPreview} />
          ))}
        </div>
      )}
    </div>
  );
}
