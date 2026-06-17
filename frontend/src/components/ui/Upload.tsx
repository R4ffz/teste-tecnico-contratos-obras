import { ChangeEvent, useId } from 'react';
import { IconX } from './icons';

export type UploadFile = { id?: string; name: string; size?: number };

export function Upload({
  label = 'Anexar arquivo',
  accept = 'JPEG, PNG, WEBP, GIF, PDF',
  files,
  onFiles,
  onRemove,
}: {
  label?: string;
  accept?: string;
  files?: UploadFile[];
  onFiles?: (files: FileList) => void;
  onRemove?: (file: UploadFile, index: number) => void;
}) {
  const id = useId();
  return (
    <div className="space-y-2">
      <label
        htmlFor={id}
        className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-ink-300 bg-surface px-6 py-8 text-center hover:border-signature-400"
      >
        <span className="font-display text-sm font-medium text-ink-700">{label}</span>
        <span className="text-xs text-ink-400">{accept}</span>
        <input
          id={id}
          type="file"
          className="sr-only"
          onChange={(event: ChangeEvent<HTMLInputElement>) => {
            if (event.target.files) onFiles?.(event.target.files);
          }}
        />
      </label>
      {files && files.length > 0 ? (
        <ul className="space-y-1">
          {files.map((file, index) => (
            <li
              key={file.id ?? index}
              className="flex items-center justify-between gap-2 rounded-md border border-ink-200 bg-paper px-3 py-1.5 text-sm"
            >
              <span className="truncate text-ink-800">{file.name}</span>
              <span className="flex items-center gap-2">
                {file.size != null ? (
                  <span className="ui-num text-xs text-ink-400">{Math.round(file.size / 1024)} KB</span>
                ) : null}
                {onRemove ? (
                  <button
                    type="button"
                    onClick={() => onRemove(file, index)}
                    aria-label={`Remover ${file.name}`}
                    className="rounded p-0.5 text-ink-400 hover:bg-ink-100 hover:text-vencido"
                  >
                    <IconX className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
