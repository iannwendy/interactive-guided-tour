export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type StepType = 'explain' | 'chapter' | 'click' | 'fill';

export interface TourStep {
  type: StepType;
  image: string;
  text: string;
  rect?: Rect;
  zoom?: boolean;
  value?: string;
}

export interface TourIntro {
  text: string;
  button: string;
  image: string;
}

export interface TourOutro {
  text: string;
  image: string;
}

export interface TourDefinition {
  id: string;
  title: string;
  width: number;
  height: number;
  bytes?: {
    light: number;
    dark: number;
  };
  intro: TourIntro;
  steps: TourStep[];
  outro: TourOutro;
}
