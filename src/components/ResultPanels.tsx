'use client';

import { useState } from 'react';
import { buildShareLinks } from '@/lib/links';
import type { AnalysisResult, AnalysisQuestion, ChecklistItem, DecisionResult } from '@/lib/types';

export interface ChecklistViewItem extends ChecklistItem {
  key: string;
  edited: boolean;
  complete: boolean;
  custom: boolean;
}

const BRIEF_ORDER = [
  'work_type',
  'deliverable_type',
  'visual_style',
  'timeline',
  'pages_structure',
  'functionality',
  'content_provider',
  'budget',
  'audience_purpose',
  'definition_of_done',
  'hosting_domain',
];

const BRIEF_LABELS: Record<string, string> = {
  deliverable_type: 'Deliverable',
  content_provider: 'Content provider',
  hosting_domain: 'Hosting/domain/ownership',
};

interface BriefPanelProps {
  analysis: AnalysisResult;
  edits: Record<string, string>;
  hiddenIds: string[];
  customFields: Array<{ id: string; label: string; value: string }>;
  onEdit: (id: string, value: string) => void;
  onReset: (id: string) => void;
  onDeleteField: (id: string) => void;
  onCustomAdd: (label: string) => void;
  onCustomEdit: (id: string, value: string) => void;
  onCustomDelete: (id: string) => void;
  checklist: ChecklistViewItem[];
  onChecklistEdit: (key: string, value: string) => void;
  onChecklistComplete: (key: string, complete: boolean) => void;
  onChecklistDelete: (key: string) => void;
  onChecklistAdd: (label: string) => void;
  onCopy: () => void;
}

export function BriefPanel({
  analysis,
  edits,
  hiddenIds,
  customFields,
  onEdit,
  onReset,
  onDeleteField,
  onCustomAdd,
  onCustomEdit,
  onCustomDelete,
  checklist,
  onChecklistEdit,
  onChecklistComplete,
  onChecklistDelete,
  onChecklistAdd,
  onCopy,
}: BriefPanelProps) {
  const [newItem, setNewItem] = useState('');
  const [newFieldLabel, setNewFieldLabel] = useState('');
  return (
    <div className="editor-panel">
      <div className="panel-intro">
        <div>
          <p className="eyebrow">Built from verified details</p>
          <h3>Project brief</h3>
        </div>
        <button type="button" className="button button-secondary" onClick={onCopy}>
          Copy brief
        </button>
      </div>
      <p className="panel-note">
        Only Confirmed client wording fills generated fields. Your edits are clearly marked and
        never change evidence or score.
      </p>
      <div className="brief-fields">
        {[...analysis.brief]
          .sort(
            (left, right) =>
              BRIEF_ORDER.indexOf(left.decisionId) - BRIEF_ORDER.indexOf(right.decisionId)
          )
          .filter((field) => !hiddenIds.includes(field.decisionId))
          .map((field) => {
            const edited = Object.prototype.hasOwnProperty.call(edits, field.decisionId);
            const sourceQuote = analysis.decisions.find(
              (decision) => decision.id === field.decisionId
            )?.evidence[0]?.quote;
            const label = BRIEF_LABELS[field.decisionId] ?? field.label;
            return (
              <label
                className={`brief-field ${field.confirmed ? '' : 'is-pending'}`}
                key={field.decisionId}
              >
                <span className="brief-field-heading">
                  <span>{label}</span>
                  {!field.confirmed && <span className="badge badge-pending">To be confirmed</span>}
                  {edited && <span className="badge badge-edited">edited by you</span>}
                  <button
                    type="button"
                    className="icon-button brief-delete"
                    onClick={() => onDeleteField(field.decisionId)}
                    aria-label={`Delete ${label} row`}
                  >
                    ×
                  </button>
                </span>
                <textarea
                  rows={Math.min(
                    3,
                    Math.max(1, (edits[field.decisionId] ?? field.value).length / 72 + 1)
                  )}
                  value={edits[field.decisionId] ?? field.value}
                  onChange={(event) => onEdit(field.decisionId, event.target.value)}
                  aria-label={`${label}${edited ? ', edited by you' : ''}`}
                />
                {field.confirmed && sourceQuote && (
                  <span className="quote-chip">Verified quote · “{sourceQuote}”</span>
                )}
                {edited && (
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => onReset(field.decisionId)}
                  >
                    Reset to generated
                  </button>
                )}
              </label>
            );
          })}
        {customFields.map((field) => (
          <label className="brief-field is-pending" key={field.id}>
            <span className="brief-field-heading">
              <span>{field.label}</span>
              <span className="badge badge-edited">edited by you</span>
              <button
                type="button"
                className="icon-button brief-delete"
                onClick={() => onCustomDelete(field.id)}
                aria-label={`Delete ${field.label} row`}
              >
                ×
              </button>
            </span>
            <textarea
              value={field.value}
              onChange={(event) => onCustomEdit(field.id, event.target.value)}
              aria-label={`Edit ${field.label}`}
            />
          </label>
        ))}
      </div>
      <form
        className="add-checklist-form add-brief-form"
        onSubmit={(event) => {
          event.preventDefault();
          const label = newFieldLabel.trim();
          if (!label) return;
          onCustomAdd(label);
          setNewFieldLabel('');
        }}
      >
        <input
          value={newFieldLabel}
          onChange={(event) => setNewFieldLabel(event.target.value)}
          placeholder="Add a brief field"
          aria-label="New brief field name"
        />
        <button type="submit" className="button button-secondary" disabled={!newFieldLabel.trim()}>
          Add field
        </button>
      </form>
      <div className="checklist-block">
        <div className="panel-intro">
          <div>
            <p className="eyebrow">Editable deliverables</p>
            <h3>Checklist</h3>
          </div>
        </div>
        <ul className="checklist">
          {checklist.map((item) => (
            <li key={item.key} className={item.complete ? 'is-complete' : ''}>
              <input
                type="checkbox"
                checked={item.complete}
                onChange={(event) => onChecklistComplete(item.key, event.target.checked)}
                aria-label={`Mark ${item.label} complete`}
              />
              <input
                className="checklist-input"
                value={item.value}
                onChange={(event) => onChecklistEdit(item.key, event.target.value)}
                aria-label={`Edit checklist item ${item.label}`}
              />
              {(() => {
                const quote = item.custom
                  ? undefined
                  : analysis.decisions.find(
                      (decision) =>
                        decision.id === item.decisionId && decision.status === 'Confirmed'
                    )?.evidence[0]?.quote;
                return quote ? <span className="quote-chip">“{quote}”</span> : null;
              })()}
              {item.edited && <span className="badge badge-edited">edited by you</span>}
              <button
                type="button"
                className="icon-button"
                onClick={() => onChecklistDelete(item.key)}
                aria-label={`Delete ${item.label}`}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
        <form
          className="add-checklist-form"
          onSubmit={(event) => {
            event.preventDefault();
            const value = newItem.trim();
            if (!value) return;
            onChecklistAdd(value);
            setNewItem('');
          }}
        >
          <input
            value={newItem}
            onChange={(event) => setNewItem(event.target.value)}
            placeholder="Add a deliverable"
            aria-label="New deliverable"
          />
          <button type="submit" className="button button-secondary" disabled={!newItem.trim()}>
            Add item
          </button>
        </form>
      </div>
    </div>
  );
}

export const BriefEditor = BriefPanel;

interface QuestionPanelProps {
  questions: AnalysisQuestion[];
  edits: Record<string, string>;
  selectedIds: string[];
  onToggle: (id: string, selected: boolean) => void;
  decisions: DecisionResult[];
  onEdit: (id: string, text: string) => void;
  onDelete: (id: string) => void;
  onCopy: (text: string) => void;
}

export function QuestionPanel({
  questions,
  edits,
  selectedIds,
  onToggle,
  decisions,
  onEdit,
  onDelete,
  onCopy,
}: QuestionPanelProps) {
  const grouped = (['P1', 'P2', 'P3'] as const).map((priority) => ({
    priority,
    questions: questions.filter((question) => question.priority === priority),
  }));
  const resolvedQuestions = questions
    .filter((question) => selectedIds.includes(question.decisionId))
    .map((question) => ({
      ...question,
      text: edits[question.decisionId] ?? question.text,
    }));
  const links = buildShareLinks(resolvedQuestions);

  return (
    <div className="editor-panel">
      <div className="panel-intro">
        <div>
          <p className="eyebrow">Prioritized by project risk</p>
          <h3>Questions for the client</h3>
        </div>
        <button
          type="button"
          className="button button-secondary"
          onClick={() => onCopy(links.fullMessage)}
        >
          Copy all
        </button>
      </div>
      <p className="panel-note">
        These are suggested questions, not statements from the client. Edit or remove them before
        sharing.
      </p>
      {grouped.map(({ priority, questions: group }) => (
        <section
          className="question-group"
          key={priority}
          aria-labelledby={`questions-${priority}`}
        >
          <h4 id={`questions-${priority}`}>
            <span className="priority-pill">{priority}</span>{' '}
            {priority === 'P1'
              ? 'Blocks quoting'
              : priority === 'P2'
                ? 'Blocks design/build'
                : 'Needed before launch'}
          </h4>
          {group.length === 0 ? (
            <p className="empty-lane">No open questions at this priority.</p>
          ) : null}
          {group.map((question) => (
            <div className="question-row" key={question.decisionId}>
              <input
                type="checkbox"
                checked={selectedIds.includes(question.decisionId)}
                onChange={(event) => onToggle(question.decisionId, event.target.checked)}
                aria-label={`Include ${priority} question in message`}
              />
              <label
                className="sr-only"
                htmlFor={`question-${question.decisionId}`}
              >{`Edit ${priority} question`}</label>
              <textarea
                id={`question-${question.decisionId}`}
                value={edits[question.decisionId] ?? question.text}
                onChange={(event) => onEdit(question.decisionId, event.target.value)}
                rows={2}
              />
              {(() => {
                const decision = decisions.find((item) => item.id === question.decisionId);
                const group = decisions.filter((item) => item.status === decision?.status);
                const index = group.findIndex((item) => item.id === question.decisionId);
                const prefix =
                  decision?.status === 'Confirmed'
                    ? 'C'
                    : decision?.status === 'Unclear'
                      ? 'U'
                      : 'M';
                return (
                  <span className="resolves-label">
                    Resolves {prefix}
                    {index + 1}
                  </span>
                );
              })()}
              <button
                type="button"
                className="icon-button"
                onClick={() => onDelete(question.decisionId)}
                aria-label="Delete question"
              >
                ×
              </button>
            </div>
          ))}
        </section>
      ))}
      <section className="chat-preview" aria-label="Live message preview">
        <p className="eyebrow">MESSAGE PREVIEW</p>
        <div className="chat-bubble">
          {resolvedQuestions.length ? (
            <>
              <p>Hello, I have a few questions before we start:</p>
              <ol>
                {resolvedQuestions.map((question) => (
                  <li key={question.decisionId}>{question.text}</li>
                ))}
              </ol>
            </>
          ) : (
            <p>No questions selected. Select a question above to include it.</p>
          )}
        </div>
      </section>
      {links.shortened && (
        <p className="share-note">
          Long share links include P1 and P2 only. Copy the full list for every question.
        </p>
      )}
    </div>
  );
}

export const QuestionList = QuestionPanel;
