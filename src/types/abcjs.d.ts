declare module 'abcjs' {
  export interface AbcjsPitch {
    pitch: number;
    accidental?: 'dblflat' | 'flat' | 'natural' | 'sharp' | 'dblsharp' | string;
    endTie?: boolean;
  }

  export interface AbcjsKeyAccidental {
    note?: string;
    acc?: string;
  }

  export interface AbcjsKey {
    accidentals?: AbcjsKeyAccidental[];
  }

  export interface AbcjsElement {
    el_type: string;
    duration?: number;
    rest?: unknown;
    pitches?: AbcjsPitch[];
    abselem?: {
      elemset?: Element[];
    };
    accidentals?: AbcjsKeyAccidental[];
  }

  export interface AbcjsStaff {
    key?: AbcjsKey;
    voices?: AbcjsElement[][];
  }

  export interface AbcjsLine {
    staff?: AbcjsStaff[];
  }

  export interface AbcjsVisualObject {
    lines?: AbcjsLine[];
  }

  export interface AbcjsRenderOptions {
    responsive?: 'resize' | string;
    add_classes?: boolean;
    staffwidth?: number;
    paddingtop?: number;
    paddingbottom?: number;
    paddingleft?: number;
    paddingright?: number;
    visualTranspose?: number;
    format?: {
      staffsep?: number;
      sysstaffsep?: number;
      vocalfont?: string;
      gchordfont?: string;
    };
  }

  export function renderAbc(
    target: string | HTMLElement,
    abcString: string,
    options?: AbcjsRenderOptions,
  ): AbcjsVisualObject[];

  const abcjsDefault: {
    renderAbc: typeof renderAbc;
  };
  export default abcjsDefault;
}
