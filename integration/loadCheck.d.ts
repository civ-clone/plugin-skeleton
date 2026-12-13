// The types of `loadCheck.js`, for its test.
export interface LoadReport {
  loreAtLoad: { [player: string]: number };
  loreLater: { [player: string]: number };
  storesLater: number;
  withCitiesLater: string[];
}

export declare const loadProblems: (report: LoadReport) => string[];

export declare const joinedAfterLoad: (
  report: Pick<LoadReport, 'loreAtLoad' | 'loreLater'>
) => string[];
