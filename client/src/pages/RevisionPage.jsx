import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import {
  archiveRevision,
  createRevision,
  getRevisionErrorMessage,
  listRevisions,
  reviewRevision,
  updateRevision,
} from '../api/revision.api';
import { RecallGateModal } from '../components/revision/RecallGateModal';
import { RevisionTopicModal } from '../components/revision/RevisionTopicModal';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { Pagination } from '../components/ui/Pagination';
import { Panel } from '../components/ui/Panel';
import { cn } from '../lib/utils';
import { getLocalDateString } from '../utils/localDate';

const PAGE_LIMIT = 12;

const PRESET_SUBJECTS = [
  'All',
  'COA',
  'Discrete Math',
  'OS',
  'CN',
  'C',
  'DSA',
  'Applied Math',
];

const QUEUE_FILTERS = [
  { key: 'due', label: 'Due' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'mastered', label: 'Mastered' },
  { key: 'all', label: 'All' },
];

const VALID_FILTERS = new Set(QUEUE_FILTERS.map((f) => f.key));

function parsePageParam(raw) {
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : 1;
}

function RevisionSkeleton() {
  return (
    <div
      className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-start"
      aria-busy="true"
    >
      {[0, 1, 2].map((idx) => (
        <Panel key={idx} className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="h-4 w-16 rounded-[3px] bg-[var(--bg-hover)] animate-pulse" />
            <div className="h-4 w-12 rounded-[3px] bg-[var(--bg-hover)] animate-pulse" />
          </div>
          <div className="h-4 w-3/4 rounded-[3px] bg-[var(--bg-hover)] animate-pulse" />
          <div className="h-8 w-full rounded-[3px] bg-[var(--bg-hover)] animate-pulse" />
          <div className="h-7 w-full rounded-[3px] bg-[var(--bg-hover)] animate-pulse" />
        </Panel>
      ))}
    </div>
  );
}

export function RevisionPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const listTopRef = useRef(null);

  const rawFilter = searchParams.get('filter');
  const filter = VALID_FILTERS.has(rawFilter) ? rawFilter : 'due';
  const selectedSubject = searchParams.get('subject') || 'All';
  const page = parsePageParam(searchParams.get('page'));

  const [queueData, setQueueData] = useState({
    date: getLocalDateString(),
    counts: { due: 0, upcoming: 0, mastered: 0, total: 0 },
    topics: [],
    pagination: {
      page: 1,
      limit: PAGE_LIMIT,
      total: 0,
      totalPages: 0,
      hasNext: false,
      hasPrev: false,
    },
  });
  const [loadedKey, setLoadedKey] = useState(null);
  const [error, setError] = useState(null);

  const [topicModalOpen, setTopicModalOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState(null);
  const [topicFormKey, setTopicFormKey] = useState(0);

  const [recallTopic, setRecallTopic] = useState(null);
  const [recallModalKey, setRecallModalKey] = useState(0);

  const [archiveTarget, setArchiveTarget] = useState(null);
  const [archiveError, setArchiveError] = useState(null);
  const [archiving, setArchiving] = useState(false);

  const currentQueryKey = `${filter}::${selectedSubject}::${page}`;
  const isLoading = loadedKey !== currentQueryKey && !error;

  const updateParams = useCallback(
    (next) => {
      const nextParams = new URLSearchParams();
      const nextFilter = next.filter ?? filter;
      const nextSubject = next.subject ?? selectedSubject;
      const nextPage = next.page ?? page;

      if (nextFilter !== 'due') nextParams.set('filter', nextFilter);
      if (nextSubject !== 'All') nextParams.set('subject', nextSubject);
      if (nextPage > 1) nextParams.set('page', String(nextPage));

      setSearchParams(nextParams);
    },
    [filter, selectedSubject, page, setSearchParams]
  );

  const fetchQueue = useCallback(async (targetFilter, targetSubject, targetPage) => {
    const queryKey = `${targetFilter}::${targetSubject}::${targetPage}`;
    setError(null);
    try {
      const result = await listRevisions({
        filter: targetFilter,
        subject: targetSubject,
        page: targetPage,
        limit: PAGE_LIMIT,
        date: getLocalDateString(),
      });
      setQueueData(result);
      setLoadedKey(queryKey);
    } catch (err) {
      setError(getRevisionErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    let active = true;
    const queryKey = `${filter}::${selectedSubject}::${page}`;

    listRevisions({
      filter,
      subject: selectedSubject,
      page,
      limit: PAGE_LIMIT,
      date: getLocalDateString(),
    })
      .then((result) => {
        if (!active) return;
        setQueueData(result);
        setLoadedKey(queryKey);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(getRevisionErrorMessage(err));
      });

    return () => {
      active = false;
    };
  }, [filter, selectedSubject, page]);

  const subjectTabs = useMemo(() => {
    const set = new Set(PRESET_SUBJECTS);
    for (const topic of queueData.topics) {
      if (topic.subject) set.add(topic.subject);
    }
    if (selectedSubject) set.add(selectedSubject);
    return [...set];
  }, [queueData.topics, selectedSubject]);

  function handlePageChange(nextPage) {
    updateParams({ page: nextPage });
    listTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function openCreateModal() {
    setEditingTopic(null);
    setTopicFormKey((k) => k + 1);
    setTopicModalOpen(true);
  }

  function openEditModal(topic) {
    setEditingTopic(topic);
    setTopicFormKey((k) => k + 1);
    setTopicModalOpen(true);
  }

  function openRecallModal(topic) {
    setRecallTopic(topic);
    setRecallModalKey((k) => k + 1);
  }

  async function handleSaveTopic(payload) {
    if (editingTopic) {
      await updateRevision(editingTopic.id, payload);
      setTopicModalOpen(false);
      setEditingTopic(null);
      await fetchQueue(filter, selectedSubject, page);
    } else {
      await createRevision({ ...payload, date: getLocalDateString() });
      setTopicModalOpen(false);
      setEditingTopic(null);
      if (page !== 1) {
        updateParams({ page: 1 });
      } else {
        await fetchQueue(filter, selectedSubject, 1);
      }
    }
  }

  async function handleSubmitRecall(topicId, payload) {
    await reviewRevision(topicId, {
      ...payload,
      date: getLocalDateString(),
    });
    setRecallTopic(null);
    if (queueData.topics.length === 1 && page > 1) {
      updateParams({ page: page - 1 });
    } else {
      await fetchQueue(filter, selectedSubject, page);
    }
  }

  async function handleConfirmArchive() {
    if (!archiveTarget) return;
    setArchiving(true);
    setArchiveError(null);
    try {
      await archiveRevision(archiveTarget.id);
      setArchiveTarget(null);
      if (queueData.topics.length === 1 && page > 1) {
        updateParams({ page: page - 1 });
      } else {
        await fetchQueue(filter, selectedSubject, page);
      }
    } catch (err) {
      setArchiveError(getRevisionErrorMessage(err));
    } finally {
      setArchiving(false);
    }
  }

  const { counts, topics, pagination } = queueData;
  const isOutOfRangePage =
    !isLoading &&
    topics.length === 0 &&
    pagination.totalPages > 0 &&
    page > pagination.totalPages;

  return (
    <div ref={listTopRef} className="space-y-5 scroll-mt-16">
      {/* Header / Controls Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Revision queue filter"
            className="inline-flex items-center rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] p-0.5"
          >
            {QUEUE_FILTERS.map((tab) => {
              const active = filter === tab.key;
              const countValue =
                tab.key === 'all' ? counts.total : counts[tab.key];
              return (
                <button
                  key={tab.key}
                  type="button"
                  data-perch="recall"
                  onClick={() => updateParams({ filter: tab.key, page: 1 })}
                  aria-pressed={active}
                  className={cn(
                    'mono-num h-7 rounded-[4px] px-2.5 text-[11px] font-medium transition-colors cursor-pointer',
                    active
                      ? 'bg-[var(--color-recall-wash)] text-[var(--color-recall)] border border-[var(--color-recall)]'
                      : 'text-[var(--text-secondary)] border border-transparent hover:text-[var(--text-primary)]'
                  )}
                >
                  {tab.label} ({countValue})
                </button>
              );
            })}
          </div>
        </div>

        <Button
          variant="recall"
          size="sm"
          data-perch="recall"
          onClick={openCreateModal}
        >
          <Plus size={14} strokeWidth={1.8} />
          <span>New Topic</span>
        </Button>
      </div>

      {/* Subject Filter Bar */}
      <div className="flex items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filter revision topics by subject"
          className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full"
        >
          {subjectTabs.map((subject) => {
            const active = subject === selectedSubject;
            return (
              <button
                key={subject}
                type="button"
                data-perch="recall"
                onClick={() => updateParams({ subject, page: 1 })}
                aria-pressed={active}
                className={cn(
                  'h-8 shrink-0 rounded-[4px] border px-2.5 text-xs font-medium whitespace-nowrap transition-colors duration-[120ms] cursor-pointer',
                  active
                    ? 'border-[var(--color-recall)] bg-[var(--color-recall-wash)] text-[var(--color-recall)]'
                    : 'border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                )}
              >
                {subject}
              </button>
            );
          })}
        </div>
      </div>

      {/* Error State */}
      {error && (
        <Panel accent="alert" className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <p className="text-xs text-[var(--color-alert)]">{error}</p>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => fetchQueue(filter, selectedSubject, page)}
          >
            <RefreshCw size={13} strokeWidth={1.5} />
            <span>Retry</span>
          </Button>
        </Panel>
      )}

      {/* Loading / Out-of-Range / Empty / Card Grid */}
      {isLoading ? (
        <RevisionSkeleton />
      ) : isOutOfRangePage ? (
        <EmptyState
          title={`Page ${page} has no topics`}
          description={`There are ${pagination.total} topics across ${pagination.totalPages} ${pagination.totalPages === 1 ? 'page' : 'pages'}.`}
          action={
            <Button
              variant="recall"
              size="sm"
              data-perch="recall"
              onClick={() => handlePageChange(1)}
            >
              Go to page 1
            </Button>
          }
        />
      ) : topics.length === 0 ? (
        <EmptyState
          title={`No ${filter === 'all' ? '' : `${filter} `}revision topics${selectedSubject !== 'All' ? ` in ${selectedSubject}` : ''}`}
          description="Add a topic with a recall prompt and reference answer. Priority scores and stage intervals (1d → 3d → 7d → 14d → mastered) compute automatically."
          action={
            <Button
              variant="recall"
              size="sm"
              data-perch="recall"
              onClick={openCreateModal}
            >
              <Plus size={14} strokeWidth={1.8} />
              <span>Create first topic</span>
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-start">
            {topics.map((topic) => (
              <Panel
                key={topic.id}
                accent="recall"
                interactive
                data-perch="recall"
                className="flex flex-col justify-between p-4 space-y-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Badge variant="recall">{topic.subject}</Badge>
                      <Badge
                        variant={
                          topic.stage === 'mastered' ? 'success' : 'neutral'
                        }
                      >
                        {topic.stage}
                      </Badge>
                    </div>
                    <span
                      title="Live priorityScore = daysSinceLastReview + effortWeight * 5"
                      className="mono-num text-[11px] font-medium text-[var(--color-recall)]"
                    >
                      P{topic.priorityScore}
                    </span>
                  </div>

                  <div>
                    <h2 className="text-sm font-semibold text-[var(--text-primary)] leading-snug">
                      {topic.title}
                    </h2>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {topic.prompt}
                    </p>
                  </div>

                  <div className="mono-num grid grid-cols-2 gap-1.5 border-t border-[var(--border)] pt-2.5 text-[10px] text-[var(--text-muted)]">
                    <span>
                      {topic.stage === 'mastered'
                        ? 'Mastered'
                        : `Next: ${topic.nextReviewDate || '—'}`}
                    </span>
                    <span className="text-right">
                      {topic.lastReviewedDate
                        ? `Last: ${topic.lastReviewedDate}`
                        : 'Unreviewed'}
                    </span>
                    <span>Effort: {topic.effortWeight}/3</span>
                    <span className="text-right">
                      {topic.reviewCount} {topic.reviewCount === 1 ? 'review' : 'reviews'}
                    </span>
                  </div>

                  {topic.lastReviewNote && (
                    <p className="truncate rounded-[4px] border border-[var(--border)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] text-[var(--text-secondary)]">
                      {topic.lastReviewNote}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
                  <Button
                    variant="recall"
                    size="sm"
                    data-perch="recall"
                    onClick={() => openRecallModal(topic)}
                  >
                    Recall
                  </Button>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => openEditModal(topic)}
                    >
                      <Pencil size={12} strokeWidth={1.5} />
                      <span>Edit</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      data-perch="alert"
                      aria-label={`Archive ${topic.title}`}
                      onClick={() => {
                        setArchiveError(null);
                        setArchiveTarget(topic);
                      }}
                    >
                      <Trash2 size={13} strokeWidth={1.5} />
                    </Button>
                  </div>
                </div>
              </Panel>
            ))}
          </div>

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            limit={pagination.limit}
            loading={isLoading}
            accent="recall"
            onPageChange={handlePageChange}
          />
        </div>
      )}

      {/* Create / Edit Topic Modal */}
      <RevisionTopicModal
        key={topicFormKey}
        open={topicModalOpen}
        topic={editingTopic}
        onClose={() => {
          setTopicModalOpen(false);
          setEditingTopic(null);
        }}
        onSubmit={handleSaveTopic}
      />

      {/* Active Recall Gate Modal */}
      <RecallGateModal
        key={recallModalKey}
        open={Boolean(recallTopic)}
        topic={recallTopic}
        onClose={() => setRecallTopic(null)}
        onSubmit={handleSubmitRecall}
      />

      {/* Archive Confirmation Modal */}
      <Modal
        open={Boolean(archiveTarget)}
        onClose={() => {
          if (!archiving) setArchiveTarget(null);
        }}
        title="Archive Revision Topic"
        description="Archived topics are hidden from the active queue while preserving export history."
        footer={
          <>
            <Button
              variant="ghost"
              size="sm"
              disabled={archiving}
              onClick={() => setArchiveTarget(null)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              disabled={archiving}
              onClick={handleConfirmArchive}
            >
              {archiving ? 'Archiving...' : 'Archive'}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {archiveError && (
            <div
              role="alert"
              className="rounded-md border border-[var(--color-alert)] bg-[var(--color-alert-wash)] px-3 py-2 text-xs text-[var(--color-alert)]"
            >
              {archiveError}
            </div>
          )}
          <p className="text-sm text-[var(--text-secondary)]">
            Archive{' '}
            <span className="font-medium text-[var(--text-primary)]">
              {archiveTarget?.title}
            </span>
            ?
          </p>
        </div>
      </Modal>
    </div>
  );
}
