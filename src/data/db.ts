import Dexie, { type EntityTable } from 'dexie';

export type Mood = 'rad' | 'good' | 'meh' | 'bad' | 'awful';

export interface Entry {
  id: string;
  /** 'YYYY-MM-DD'; not unique, a day can have many entries */
  date: string;
  title: string;
  content: string;
  mood?: Mood;
  photoIds: string[];
  /** absent on entries saved before tags existed */
  tags?: string[];
  createdAt: number;
  updatedAt: number;
  /** when it was moved to the trash; absent for live entries */
  deletedAt?: number;
}

export interface Photo {
  id: string;
  entryId: string;
  blob: Blob;
  thumb: Blob;
  width: number;
  height: number;
  createdAt: number;
}

export const db = new Dexie('where-is-my-day') as Dexie & {
  entries: EntityTable<Entry, 'id'>;
  photos: EntityTable<Photo, 'id'>;
};

db.version(1).stores({
  entries: 'id, date, [date+createdAt]',
  photos: 'id, entryId',
});
