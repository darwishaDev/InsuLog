'use client';

import { useId } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useApp } from '@/lib/app-context';
import { toDatetimeLocal } from '@/lib/format';

export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="text-xs text-destructive">
      {message}
    </p>
  );
}

export function TextField({
  label,
  value,
  onChange,
  placeholder,
  error,
  optional,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  error?: string;
  optional?: boolean;
}) {
  const { t } = useApp();
  const id = useId();
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>
        {label}
        {optional && <span className="text-muted-foreground"> ({t.common.optional})</span>}
      </Label>
      <Input
        id={id}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-err` : undefined}
      />
      <FieldError id={`${id}-err`} message={error} />
    </div>
  );
}

export function NumberField({
  label,
  value,
  onChange,
  error,
  optional,
  step = 'any',
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  optional?: boolean;
  step?: string;
}) {
  const { t } = useApp();
  const id = useId();
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>
        {label}
        {optional && <span className="text-muted-foreground"> ({t.common.optional})</span>}
      </Label>
      <Input
        id={id}
        type="number"
        inputMode="decimal"
        step={step}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-err` : undefined}
      />
      <FieldError id={`${id}-err`} message={error} />
    </div>
  );
}

export function DateTimeField({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (v: string) => void;
  error?: string;
}) {
  const { t } = useApp();
  const id = useId();
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>
        {t.common.date} / {t.common.time}
      </Label>
      <Input
        id={id}
        type="datetime-local"
        value={value}
        max={toDatetimeLocal(new Date(Date.now() + 5 * 60 * 1000))}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-err` : undefined}
      />
      <FieldError id={`${id}-err`} message={error} />
    </div>
  );
}

export function SelectField({
  label,
  value,
  onChange,
  options,
  optional,
  noneLabel,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: Array<{ value: string; label: string }>;
  optional?: boolean;
  noneLabel?: string;
}) {
  const { t } = useApp();
  return (
    <div className="space-y-1.5">
      <Label>
        {label}
        {optional && <span className="text-muted-foreground"> ({t.common.optional})</span>}
      </Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {noneLabel && <SelectItem value="none">{noneLabel}</SelectItem>}
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function NotesField({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const { t } = useApp();
  const id = useId();
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>
        {t.common.notes}
        <span className="text-muted-foreground"> ({t.common.optional})</span>
      </Label>
      <Textarea id={id} value={value} rows={2} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

export function optionsFrom(dict: Record<string, string>): Array<{ value: string; label: string }> {
  return Object.entries(dict).map(([value, label]) => ({ value, label }));
}
