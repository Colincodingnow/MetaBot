/* ---- ResponseText History Timeline ---- */

import { useState, useCallback, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import type { ResponseTextSnapshot } from '../../types';
import { IconChevronDown, IconHistory } from './icons';
import styles from '../ChatView.module.css';

interface ResponseHistoryProps {
  snapshots: ResponseTextSnapshot[];
  currentText: string;
  isStreaming?: boolean;
}

function formatSnapshotTime(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function formatSnapshotLabel(snapshot: ResponseTextSnapshot, index: number): string {
  if (snapshot.reason === 'complete') return 'Final';
  if (index === 0) return 'Start';
  return `v${index}`;
}

export function ResponseHistory({ snapshots, currentText, isStreaming }: ResponseHistoryProps) {
  const [expanded, setExpanded] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  // Reset selection when snapshots array changes (new versions added during streaming)
  useEffect(() => {
    setSelectedIndex(null);
  }, [snapshots.length]);

  // Only show when there's at least 1 snapshot with content
  if (snapshots.length < 1) return null;

  const selectedSnapshot = selectedIndex !== null ? snapshots[selectedIndex] : null;

  const handleSelectSnapshot = useCallback((index: number) => {
    setSelectedIndex((prev) => (prev === index ? null : index));
  }, []);

  return (
    <div className={styles.responseHistory}>
      <div
        className={styles.responseHistoryHeader}
        onClick={() => setExpanded(!expanded)}
      >
        <span className={styles.responseHistoryIcon}>
          <IconHistory />
        </span>
        <span className={styles.responseHistoryLabel}>
          {isStreaming ? `${snapshots.length}+ versions` : `${snapshots.length} versions`}
        </span>
        <span
          className={`${styles.toolCallsChevron} ${expanded ? styles.toolCallsChevronOpen : ''}`}
        >
          <IconChevronDown />
        </span>
      </div>

      {expanded && (
        <div className={styles.responseHistoryBody}>
          <div className={styles.snapshotTimeline}>
            {snapshots.map((snapshot, idx) => (
              <button
                key={idx}
                className={`${styles.snapshotItem} ${selectedIndex === idx ? styles.snapshotItemSelected : ''}`}
                onClick={(e) => {
                  e.stopPropagation();
                  handleSelectSnapshot(idx);
                }}
              >
                <span className={styles.snapshotDot} />
                <span className={styles.snapshotLabel}>
                  {formatSnapshotLabel(snapshot, idx)}
                </span>
                <span className={styles.snapshotTime}>
                  {formatSnapshotTime(snapshot.timestamp)}
                </span>
                {snapshot.deltaChars != null && idx > 0 && (
                  <span className={styles.snapshotDelta}>+{snapshot.deltaChars}c</span>
                )}
              </button>
            ))}
          </div>

          {selectedSnapshot && (
            <div className={styles.snapshotPreview}>
              <div className={styles.snapshotPreviewHeader}>
                <span>
                  Version {selectedIndex! + 1} of {snapshots.length}
                </span>
                <button
                  className={styles.snapshotPreviewClose}
                  onClick={() => setSelectedIndex(null)}
                >
                  Back to latest
                </button>
              </div>
              <div className={styles.snapshotPreviewContent}>
                <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}>
                  {selectedSnapshot.text}
                </ReactMarkdown>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
