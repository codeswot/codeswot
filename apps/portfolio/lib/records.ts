export interface StoredRecord {
  id: string;
  collectionId: string;
  collectionName: string;
}

export type FileUrl = (record: StoredRecord, filename: string) => string;

export const optional = (value: string | null | undefined) => {
  if (!value) return undefined;
  return value;
};

export const fromStoredDate = (value: string) => value.replace(' ', 'T');

export const optionalDate = (value: string | null | undefined) =>
  value ? fromStoredDate(value) : undefined;

export const optionalFile = (record: StoredRecord, filename: string, fileUrl: FileUrl) =>
  filename ? fileUrl(record, filename) : undefined;
