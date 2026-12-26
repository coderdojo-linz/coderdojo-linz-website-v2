import type { ComponentType } from 'react';

// Every interactive part of the mentor area. Each one is loaded only on pages that use it.
export const islands = {
  Answer: () => import('./Answer'),
  AnswersForOthers: () => import('./AnswersForOthers'),
  EventForm: () => import('./EventForm'),
  Duplicate: () => import('./Duplicate'),
  Workshops: () => import('./Workshops'),
  Team: () => import('./Team'),
  Locations: () => import('./Locations'),
  MyName: () => import('./MyName'),
  SignIn: () => import('./SignIn'),
  Invitation: () => import('./Invitation'),
  SignOut: () => import('./SignOut'),
  OpenAnswers: () => import('./OpenAnswers'),
};

type Module<Name extends keyof typeof islands> = Awaited<ReturnType<(typeof islands)[Name]>>;
export type IslandData = { [Name in keyof typeof islands]: Module<Name> extends { default: (props: infer P) => unknown } ? P : never };
export type AnyIsland = () => Promise<{ default: ComponentType<object> }>;
