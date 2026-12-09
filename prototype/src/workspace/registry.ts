import type { ComponentType } from 'react';
import type { PaneKind, WorkspaceId } from '../config/schema';
import type { Tab, TabKind } from '../shell/store';

export interface PaneProps {
  workspaceId: WorkspaceId;
  paneId: string;
  label?: string;
}

export interface TabProps {
  workspaceId: WorkspaceId;
  tab: Tab;
}

export const paneRegistry: Partial<Record<PaneKind, ComponentType<PaneProps>>> = {};
export const tabRegistry: Partial<Record<TabKind, ComponentType<TabProps>>> = {};
