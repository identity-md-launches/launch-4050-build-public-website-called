import type { FocusEvent, ReactNode } from 'react';
import { useRef } from 'react';
import { flushSync } from 'react-dom';
import { hasBadAddress, isContractCount, isSiteLabel } from '../lib/checks';
import type { Field, FieldKey, Question } from '../lib/questions';
import { isBlank } from '../lib/text';
import type { ConstructorArg, Subject } from '../lib/types';

export type Patch = Partial<Record<FieldKey, string>> & {
  args?: ConstructorArg[];
  needsEth?: boolean;
};

/** Required fields the person left empty. The preview on Home has none. */
export interface Warnings {
  shown: ReadonlySet<string>;
  add: (keys: string[]) => void;
}

interface Props {
  question: Question;
  subject: Subject;
  titleId: string;
  exampleId: string;
  warnings?: Warnings;
  onChange: (patch: Patch) => void;
}

const ARG_TYPES = {
  'Supported by IMD': ['address', 'uint256', 'uint128', 'uint64', 'uint32', 'uint8', 'bool', 'bytes32'],
  'Not supported by IMD': ['string', 'bytes', 'int256', 'array', 'struct'],
};
const CUSTOM = 'custom';
const LISTED = new Set(Object.values(ARG_TYPES).flat());

const FORMAT_ERRORS = {
  label: (value: string) =>
    isSiteLabel(value)
      ? null
      : 'Use only lowercase letters, digits and hyphens, up to 32 characters, with no hyphen at either end.',
  count: (value: string) => (isContractCount(value) ? null : 'Enter a whole number from 1 to 8.'),
  addresses: (value: string) =>
    hasBadAddress(value)
      ? 'Write one address per line as 0x followed by 40 hexadecimal characters.'
      : null,
};

const formatError = (format: keyof typeof FORMAT_ERRORS | undefined, value: string) =>
  format && !isBlank(value) ? FORMAT_ERRORS[format](value) : null;

const ids = (...values: (string | false | null | undefined)[]) =>
  values.filter(Boolean).join(' ') || undefined;

/** True when focus really left, and not when the whole window lost it. */
const hasLeft = (event: FocusEvent) => document.activeElement !== event.target;

export function QuestionFields(props: Props) {
  const { question, subject, titleId, exampleId, warnings, onChange } = props;
  const answers = subject.answers as unknown as Record<string, string>;
  const read = (key: FieldKey) => answers[key] ?? '';
  const write = (key: FieldKey, value: string) => onChange({ [key]: value });
  const warningOf = (key: FieldKey, advice = question.advice) =>
    question.required && warnings?.shown.has(key) && isBlank(read(key)) ? advice : null;
  const leave = (key: FieldKey) => {
    if (question.required && isBlank(read(key))) warnings?.add([key]);
  };

  return question.fields.map((field) => {
    switch (field.kind) {
      case 'text':
      case 'area':
        return (
          <TextField
            key={field.key}
            field={field}
            required={question.required}
            value={read(field.key)}
            titleId={titleId}
            exampleId={exampleId}
            warning={warningOf(field.key)}
            onLeave={() => leave(field.key)}
            onChange={(value) => write(field.key, value)}
          />
        );
      case 'choice': {
        const { details } = field;
        return (
          <div key={field.key} className="stack-16">
            <Choices
              field={field}
              value={read(field.key)}
              titleId={titleId}
              exampleId={exampleId}
              warning={warningOf(field.key)}
              onLeave={() => leave(field.key)}
              onChange={(value) => write(field.key, value)}
            />
            {details && read(field.key) === details.when && (
              <div className="enter">
                <TextField
                  field={{ kind: 'area', key: details.key, label: details.label, rows: 4 }}
                  required
                  value={read(details.key)}
                  titleId={titleId}
                  exampleId={exampleId}
                  warning={warningOf(details.key, details.advice)}
                  onLeave={() => leave(details.key)}
                  onChange={(value) => write(details.key, value)}
                />
              </div>
            )}
          </div>
        );
      }
      case 'args':
        return subject.type === 'contract' ? (
          <Arguments
            key="args"
            args={subject.answers.args}
            needsEth={subject.answers.needsEth}
            exampleId={exampleId}
            onChange={onChange}
          />
        ) : null;
    }
  });
}

interface TextFieldProps {
  field: Extract<Field, { kind: 'text' | 'area' }>;
  required: boolean;
  value: string;
  titleId: string;
  exampleId: string;
  /** Advice for a required field that was left empty. */
  warning: string | null;
  onLeave: () => void;
  onChange: (value: string) => void;
}

function TextField(props: TextFieldProps) {
  const { field, required, value, titleId, exampleId, warning, onLeave, onChange } = props;
  const id = `field-${field.key}`;
  const error = formatError(field.format, value);
  const hint = field.kind === 'text' ? field.hint : undefined;
  const shared = {
    id,
    className: 'input',
    value,
    'data-field': true,
    'aria-required': required || undefined,
    'aria-invalid': error || warning ? true : undefined,
    'aria-labelledby': field.label ? undefined : titleId,
    'aria-describedby': ids(exampleId, hint && !error && `${id}-hint`, (error || warning) && `${id}-error`),
    onBlur: (event: FocusEvent) => {
      if (hasLeft(event)) onLeave();
    },
  };
  return (
    <div className="stack-8">
      {field.label && (
        <label htmlFor={id} className="label">
          {field.label}
        </label>
      )}
      {field.kind === 'area' ? (
        <textarea {...shared} rows={field.rows} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input
          {...shared}
          type="text"
          inputMode={field.numeric ? 'numeric' : undefined}
          autoComplete="off"
          autoCapitalize={field.format === 'label' ? 'none' : undefined}
          spellCheck={field.format === 'label' ? false : undefined}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {hint && !error && (
        <p id={`${id}-hint`} className="small muted">
          {hint}
        </p>
      )}
      <FieldError id={`${id}-error`}>{error ?? warning}</FieldError>
    </div>
  );
}

function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <div role="status">
      {children && (
        <p id={id} className="field-error small enter">
          {children}
        </p>
      )}
    </div>
  );
}

interface ChoicesProps {
  field: Extract<Field, { kind: 'choice' }>;
  value: string;
  titleId: string;
  exampleId: string;
  warning: string | null;
  onLeave: () => void;
  onChange: (value: string) => void;
}

function Choices(props: ChoicesProps) {
  const { field, value, titleId, exampleId, warning, onLeave, onChange } = props;
  const errorId = `field-${field.key}-error`;
  // Pressing an option takes focus from the group for a moment before it is chosen.
  const pressing = useRef(false);
  const press = () => {
    pressing.current = true;
    const release = () => {
      pressing.current = false;
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
    };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
  };
  const choices = (
    <div
      role="radiogroup"
      aria-labelledby={titleId}
      aria-describedby={ids(exampleId, warning && errorId)}
      aria-required="true"
      aria-invalid={warning ? true : undefined}
      className="choices"
      onPointerDown={press}
      onBlur={(event) => {
        const inside = event.currentTarget.contains(event.relatedTarget);
        if (!inside && !pressing.current && hasLeft(event)) onLeave();
      }}
    >
      {field.options.map((option) => (
        <label key={option.value} className="choice">
          <input
            type="radio"
            name={field.key}
            value={option.value}
            checked={value === option.value}
            data-field
            onChange={() => onChange(option.value)}
          />
          {option.label}
        </label>
      ))}
    </div>
  );
  return (
    <div className="stack-8">
      {choices}
      <FieldError id={errorId}>{warning}</FieldError>
    </div>
  );
}

interface ArgumentsProps {
  args: ConstructorArg[];
  needsEth: boolean;
  exampleId: string;
  onChange: (patch: Patch) => void;
}

function Arguments({ args, needsEth, exampleId, onChange }: ArgumentsProps) {
  const update = (index: number, patch: Partial<ConstructorArg>) =>
    onChange({ args: args.map((arg, i) => (i === index ? { ...arg, ...patch } : arg)) });

  const add = () => {
    // Focus moves at once. A frame later it could leave a field the person is already typing in.
    flushSync(() => onChange({ args: [...args, { type: '', value: '' }] }));
    document.getElementById(`arg-type-${args.length}`)?.focus();
  };

  const remove = (index: number) => {
    onChange({ args: args.filter((_, i) => i !== index) });
    requestAnimationFrame(() => document.getElementById('arg-add')?.focus());
  };

  const isCustom = ({ type, custom }: ConstructorArg) => custom || (type !== '' && !LISTED.has(type));
  const pick = (index: number, choice: string) =>
    update(index, choice === CUSTOM ? { type: '', custom: true } : { type: choice, custom: false });

  return (
    <div className="stack-16">
      {args.map((arg, index) => (
        <div key={index} role="group" aria-label={`Constructor value ${index + 1}`} className="arg enter">
          <div className="stack-8">
            <label htmlFor={`arg-type-${index}`} className="label">
              Type {index + 1}
            </label>
            <select
              id={`arg-type-${index}`}
              className="input"
              value={isCustom(arg) ? CUSTOM : arg.type}
              onChange={(e) => pick(index, e.target.value)}
            >
              <option value="">Choose a type</option>
              {Object.entries(ARG_TYPES).map(([group, types]) => (
                <optgroup key={group} label={group}>
                  {types.map((type) => (
                    <option key={type}>{type}</option>
                  ))}
                </optgroup>
              ))}
              <option value={CUSTOM}>Custom type</option>
            </select>
            {isCustom(arg) && (
              <div className="stack-8 enter">
                <label htmlFor={`arg-custom-${index}`} className="label">
                  Custom type {index + 1}
                </label>
                <input
                  id={`arg-custom-${index}`}
                  className="input"
                  type="text"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={arg.type}
                  aria-describedby={exampleId}
                  onChange={(e) => update(index, { type: e.target.value, custom: true })}
                />
              </div>
            )}
          </div>
          <div className="stack-8">
            <label htmlFor={`arg-value-${index}`} className="label">
              Value {index + 1}
            </label>
            <input
              id={`arg-value-${index}`}
              className="input"
              type="text"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              value={arg.value}
              aria-describedby={exampleId}
              onChange={(e) => update(index, { value: e.target.value })}
            />
          </div>
          <button
            type="button"
            className="button button-quiet"
            aria-label={`Remove value ${index + 1}`}
            onClick={() => remove(index)}
          >
            Remove
          </button>
        </div>
      ))}
      <button id="arg-add" type="button" className="button button-secondary" data-field onClick={add}>
        {args.length === 0 ? 'Add a value' : 'Add another value'}
      </button>
      <label className="choice">
        <input
          type="checkbox"
          checked={needsEth}
          onChange={(e) => onChange({ needsEth: e.target.checked })}
        />
        The constructor needs ETH
      </label>
    </div>
  );
}
