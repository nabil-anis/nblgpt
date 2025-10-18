
export enum Role {
  USER = 'user',
  MODEL = 'model',
}

export interface Message {
  role: Role;
  content: string;
}

export enum Theme {
  LIGHT = 'light',
  DARK = 'dark',
}
