export type MfeName =
  | 'welcome'
  | 'compose'
  | 'posts'
  | 'comments'
  | 'people'
  | 'feed';
export type MfePackage = `mfe-${MfeName}`;

export declare const MFES: MfeName[];
export declare const PORTS: {
  composed: number;
  dev: Record<'shell' | MfePackage, number>;
  standalone: Record<MfePackage, number>;
};
